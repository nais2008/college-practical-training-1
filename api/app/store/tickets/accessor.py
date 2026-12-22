from aiohttp.web_exceptions import (
    HTTPConflict,
    HTTPForbidden,
    HTTPNotFound,
)
from sqlalchemy import or_, select
from sqlalchemy.orm import selectinload

from app.auth.models import AccountRole, User
from app.base.base_accessor import BaseAccessor
from app.categories.models import Category
from app.tags.models import Tag
from app.tickets.models import (
    Ticket,
    TicketAttachment,
    TicketHistory,
    TicketPriority,
    TicketStatus,
)

__all__ = ["TicketAccessor"]


ALLOWED_TRANSITIONS = {
    TicketStatus.NEW: {
        TicketStatus.IN_WORK,
        TicketStatus.REJECTED,
    },
    TicketStatus.IN_WORK: {
        TicketStatus.CHECKING,
        TicketStatus.REJECTED,
    },
    TicketStatus.CHECKING: {
        TicketStatus.IN_WORK,
        TicketStatus.CLOSED,
        TicketStatus.REJECTED,
    },
    TicketStatus.REJECTED: set(),
    TicketStatus.CLOSED: set(),
}


class TicketAccessor(BaseAccessor):
    @staticmethod
    def _add_history(
        session,
        ticket_id: int,
        account_id: int,
        action: str,
        old_value: str | None = None,
        new_value: str | None = None,
    ) -> None:
        session.add(
            TicketHistory(
                ticket_id=ticket_id,
                account_id=account_id,
                action=action,
                old_value=old_value,
                new_value=new_value,
            )
        )

    @staticmethod
    def _check_role(
        account: User,
        role: AccountRole,
    ) -> None:
        if account.role != role:
            raise HTTPForbidden(text="Insufficient permissions")

    @staticmethod
    def _check_ticket_access(
        ticket: Ticket,
        account: User,
    ) -> None:
        if account.role == AccountRole.ADMIN:
            return

        if account.id == ticket.author_id:
            return

        if account.id == ticket.executor_id:
            return

        if (
            account.role == AccountRole.EXECUTOR
            and ticket.status == TicketStatus.NEW
            and ticket.executor_id is None
        ):
            return

        raise HTTPForbidden(text="You do not have access to this ticket")

    @staticmethod
    async def _get_ticket(
        session,
        ticket_id: int,
    ) -> Ticket:
        result = await session.execute(
            select(Ticket)
            .where(Ticket.id == ticket_id)
            .options(
                selectinload(Ticket.tags),
            )
            .with_for_update()
        )

        ticket = result.scalar_one_or_none()

        if ticket is None:
            raise HTTPNotFound(text="Ticket not found")

        return ticket

    @staticmethod
    async def _load_ticket(
        session,
        ticket_id: int,
    ) -> Ticket:
        result = await session.execute(
            select(Ticket)
            .where(Ticket.id == ticket_id)
            .options(
                selectinload(Ticket.category),
                selectinload(Ticket.author),
                selectinload(Ticket.executor),
                selectinload(Ticket.tags),
                selectinload(Ticket.attachments),
                selectinload(Ticket.history).selectinload(
                    TicketHistory.account
                ),
            )
        )

        ticket = result.scalar_one_or_none()

        if ticket is None:
            raise HTTPNotFound(text="Ticket not found")

        return ticket

    async def create_ticket(
        self,
        author: User,
        **values,
    ) -> Ticket:
        async with self.app.database.session() as session:
            category = await session.get(
                Category,
                values["category_id"],
            )

            if category is None:
                raise HTTPNotFound(text="Category not found")

            values.pop("tags", None)
            tag_ids = set(values.pop("tag_ids", []))

            if tag_ids:
                result = await session.execute(
                    select(Tag).where(Tag.id.in_(tag_ids))
                )

                tags = list(result.scalars().all())

                if len(tags) != len(tag_ids):
                    raise HTTPNotFound(text="Tag not found")
            else:
                tags = []

            ticket = Ticket(
                **values,
                author_id=author.id,
                status=TicketStatus.NEW,
                tags=tags,
            )

            session.add(ticket)
            await session.flush()

            self._add_history(
                session,
                ticket.id,
                author.id,
                action="created",
                new_value=TicketStatus.NEW.value,
            )

            await session.commit()

            return await self._load_ticket(
                session,
                ticket.id,
            )

    async def get_ticket(
        self,
        ticket_id: int,
        account: User,
    ) -> Ticket:
        async with self.app.database.session() as session:
            ticket = await self._load_ticket(
                session,
                ticket_id,
            )

            self._check_ticket_access(ticket, account)

            return ticket

    async def get_tickets(
        self,
        account: User,
        *,
        status: TicketStatus | None = None,
        category_id: int | None = None,
        priority: TicketPriority | None = None,
        tag_ids: list[int] | None = None,
        executor_id: int | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> list[Ticket]:
        async with self.app.database.session() as session:
            query = select(Ticket).options(
                selectinload(Ticket.category),
                selectinload(Ticket.author),
                selectinload(Ticket.executor),
                selectinload(Ticket.tags),
                selectinload(Ticket.attachments),
                selectinload(Ticket.history).selectinload(
                    TicketHistory.account
                ),
            )

            if account.role == AccountRole.APPLICANT:
                query = query.where(Ticket.author_id == account.id)

            elif account.role == AccountRole.EXECUTOR:
                query = query.where(
                    or_(
                        Ticket.executor_id == account.id,
                        (
                            Ticket.executor_id.is_(None)
                            & (Ticket.status == TicketStatus.NEW)
                        ),
                    )
                )

            elif account.role != AccountRole.ADMIN:
                raise HTTPForbidden(text="Insufficient permissions")

            if status is not None:
                query = query.where(Ticket.status == status)

            if category_id is not None:
                query = query.where(Ticket.category_id == category_id)

            if priority is not None:
                query = query.where(Ticket.priority == priority)

            if executor_id is not None:
                query = query.where(Ticket.executor_id == executor_id)

            if tag_ids:
                query = query.where(Ticket.tags.any(Tag.id.in_(tag_ids)))

            query = (
                query.order_by(Ticket.created_at.desc())
                .limit(limit)
                .offset(offset)
            )

            result = await session.execute(query)

            return list(result.scalars().all())

    async def edit_ticket(
        self,
        ticket_id: int,
        account: User,
        **values,
    ) -> Ticket:
        async with self.app.database.session() as session:
            ticket = await self._get_ticket(session, ticket_id)
            self._check_ticket_access(ticket, account)

            if account.role == AccountRole.EXECUTOR:
                raise HTTPForbidden(text="Executors cannot edit tickets")

            if not values:
                raise ValueError("At least one field is required")

            if any(key in values for key in ("category_id", "tag_ids")):
                self._check_role(account, AccountRole.ADMIN)

            if "name" in values and values["name"] != ticket.name:
                self._add_history(
                    session,
                    ticket.id,
                    account.id,
                    action="name_changed",
                    old_value=ticket.name,
                    new_value=values["name"],
                )
                ticket.name = values["name"]

            if "text" in values and values["text"] != ticket.text:
                self._add_history(
                    session,
                    ticket.id,
                    account.id,
                    action="text_changed",
                    old_value=ticket.text,
                    new_value=values["text"],
                )
                ticket.text = values["text"]

            if "category_id" in values:
                category = await session.get(Category, values["category_id"])
                if category is None:
                    raise HTTPNotFound(text="Category not found")
                if category.id != ticket.category_id:
                    self._add_history(
                        session,
                        ticket.id,
                        account.id,
                        action="category_changed",
                        old_value=str(ticket.category_id),
                        new_value=str(category.id),
                    )
                    ticket.category_id = category.id

            if "tag_ids" in values:
                unique_ids = set(values["tag_ids"])
                result = await session.execute(
                    select(Tag).where(Tag.id.in_(unique_ids))
                )
                tags = list(result.scalars().all())
                if len(tags) != len(unique_ids):
                    raise HTTPNotFound(text="Tag not found")

                old_ids = sorted(tag.id for tag in ticket.tags)
                new_ids = sorted(tag.id for tag in tags)
                if old_ids != new_ids:
                    ticket.tags = tags
                    self._add_history(
                        session,
                        ticket.id,
                        account.id,
                        action="tags_changed",
                        old_value=",".join(map(str, old_ids)),
                        new_value=",".join(map(str, new_ids)),
                    )

            await session.commit()
            return await self._load_ticket(session, ticket.id)

    async def take_ticket(
        self,
        ticket_id: int,
        executor: User,
    ) -> Ticket:
        self._check_role(
            executor,
            AccountRole.EXECUTOR,
        )

        async with self.app.database.session() as session:
            ticket = await self._get_ticket(
                session,
                ticket_id,
            )

            if (
                ticket.status != TicketStatus.NEW
                or ticket.executor_id is not None
            ):
                raise HTTPConflict(text="Ticket is not available")

            ticket.executor_id = executor.id
            ticket.status = TicketStatus.IN_WORK

            self._add_history(
                session,
                ticket.id,
                executor.id,
                action="executor_assigned",
                new_value=str(executor.id),
            )

            self._add_history(
                session,
                ticket.id,
                executor.id,
                action="status_changed",
                old_value=TicketStatus.NEW.value,
                new_value=TicketStatus.IN_WORK.value,
            )

            await session.commit()

            loaded_ticket = await self._load_ticket(
                session,
                ticket.id,
            )

            await self.app.store.notifications.publish_ticket_status_change(
                loaded_ticket,
                TicketStatus.NEW,
                TicketStatus.IN_WORK,
            )

            return loaded_ticket

    async def assign_executor(
        self,
        ticket_id: int,
        executor_id: int,
        admin: User,
    ) -> Ticket:
        self._check_role(
            admin,
            AccountRole.ADMIN,
        )

        async with self.app.database.session() as session:
            ticket = await self._get_ticket(
                session,
                ticket_id,
            )

            if (
                ticket.status != TicketStatus.NEW
                or ticket.executor_id is not None
            ):
                raise HTTPConflict(text="Ticket is not available")

            executor = await session.get(
                User,
                executor_id,
            )

            if executor is None:
                raise HTTPNotFound(text="Executor not found")

            self._check_role(
                executor,
                AccountRole.EXECUTOR,
            )

            ticket.executor_id = executor.id
            ticket.status = TicketStatus.IN_WORK

            self._add_history(
                session,
                ticket.id,
                admin.id,
                action="executor_assigned",
                new_value=str(executor.id),
            )

            self._add_history(
                session,
                ticket.id,
                admin.id,
                action="status_changed",
                old_value=TicketStatus.NEW.value,
                new_value=TicketStatus.IN_WORK.value,
            )

            await session.commit()

            loaded_ticket = await self._load_ticket(
                session,
                ticket.id,
            )

            await self.app.store.notifications.publish_ticket_status_change(
                loaded_ticket,
                TicketStatus.NEW,
                TicketStatus.IN_WORK,
            )

            return loaded_ticket

    async def change_status(
        self,
        ticket_id: int,
        status: TicketStatus,
        account: User,
    ) -> Ticket:
        async with self.app.database.session() as session:
            ticket = await self._get_ticket(
                session,
                ticket_id,
            )

            if account.role == AccountRole.EXECUTOR:
                if ticket.executor_id != account.id:
                    raise HTTPForbidden(
                        text="You are not assigned to this ticket"
                    )

            elif account.role != AccountRole.ADMIN:
                raise HTTPForbidden(text="Insufficient permissions")

            if status not in ALLOWED_TRANSITIONS[ticket.status]:
                raise HTTPConflict(
                    text=(
                        f"Cannot change status from "
                        f"{ticket.status.value} to {status.value}"
                    )
                )

            old_status = ticket.status
            ticket.status = status

            self._add_history(
                session,
                ticket.id,
                account.id,
                action="status_changed",
                old_value=old_status.value,
                new_value=status.value,
            )

            await session.commit()

            loaded_ticket = await self._load_ticket(
                session,
                ticket.id,
            )

            await self.app.store.notifications.publish_ticket_status_change(
                loaded_ticket,
                old_status,
                status,
            )

            return loaded_ticket

    async def change_priority(
        self,
        ticket_id: int,
        priority: TicketPriority,
        admin: User,
    ) -> Ticket:
        self._check_role(
            admin,
            AccountRole.ADMIN,
        )

        async with self.app.database.session() as session:
            ticket = await self._get_ticket(
                session,
                ticket_id,
            )

            old_priority = ticket.priority
            ticket.priority = priority

            self._add_history(
                session,
                ticket.id,
                admin.id,
                action="priority_changed",
                old_value=old_priority.value,
                new_value=priority.value,
            )

            await session.commit()

            return await self._load_ticket(
                session,
                ticket.id,
            )

    async def set_tags(
        self,
        ticket_id: int,
        tag_ids: list[int],
        account: User,
    ) -> Ticket:
        self._check_role(account, AccountRole.ADMIN)

        async with self.app.database.session() as session:
            ticket = await self._get_ticket(
                session,
                ticket_id,
            )

            self._check_ticket_access(
                ticket,
                account,
            )

            unique_ids = set(tag_ids)

            result = await session.execute(
                select(Tag).where(Tag.id.in_(unique_ids))
            )

            tags = list(result.scalars().all())

            if len(tags) != len(unique_ids):
                raise HTTPNotFound(text="Tag not found")

            old_ids = sorted(tag.id for tag in ticket.tags)

            new_ids = sorted(tag.id for tag in tags)

            ticket.tags = tags

            self._add_history(
                session,
                ticket.id,
                account.id,
                action="tags_changed",
                old_value=",".join(map(str, old_ids)),
                new_value=",".join(map(str, new_ids)),
            )

            await session.commit()

            return await self._load_ticket(
                session,
                ticket.id,
            )

    async def add_attachment(
        self,
        ticket_id: int,
        account: User,
        **values,
    ) -> TicketAttachment:
        async with self.app.database.session() as session:
            ticket = await self._get_ticket(
                session,
                ticket_id,
            )

            self._check_ticket_access(
                ticket,
                account,
            )

            attachment = TicketAttachment(
                ticket_id=ticket.id,
                **values,
            )

            session.add(attachment)
            await session.flush()

            self._add_history(
                session,
                ticket.id,
                account.id,
                action="attachment_added",
                new_value=str(attachment.id),
            )

            await session.commit()

            return attachment

    async def delete_attachment(
        self,
        attachment_id: int,
        account: User,
    ) -> str:
        async with self.app.database.session() as session:
            result = await session.execute(
                select(TicketAttachment)
                .where(TicketAttachment.id == attachment_id)
                .with_for_update()
            )

            attachment = result.scalar_one_or_none()

            if attachment is None:
                raise HTTPNotFound(text="Attachment not found")

            ticket = await session.get(
                Ticket,
                attachment.ticket_id,
            )

            if ticket is None:
                raise HTTPNotFound(text="Ticket not found")

            self._check_ticket_access(
                ticket,
                account,
            )

            file_path = attachment.file_path

            self._add_history(
                session,
                ticket.id,
                account.id,
                action="attachment_deleted",
                old_value=str(attachment.id),
            )

            await session.delete(attachment)
            await session.commit()

            return file_path

    async def get_attachment(
        self,
        attachment_id: int,
        account: User,
    ) -> TicketAttachment:
        async with self.app.database.session() as session:
            result = await session.execute(
                select(TicketAttachment).where(
                    TicketAttachment.id == attachment_id
                )
            )
            attachment = result.scalar_one_or_none()
            if attachment is None:
                raise HTTPNotFound(text="Attachment not found")

            ticket = await session.get(Ticket, attachment.ticket_id)
            if ticket is None:
                raise HTTPNotFound(text="Ticket not found")

            self._check_ticket_access(ticket, account)
            return attachment
