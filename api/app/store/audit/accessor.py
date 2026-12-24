from typing import Any

from sqlalchemy import func, select

from app.web.app import Request
from app.audit.models import AuditLog
from app.base.base_accessor import BaseAccessor


class AuditAccessor(BaseAccessor):
    async def create(
        self,
        request: Request,
        action: str,
        description: str,
        entity_type: str | None = None,
        entity_id: int | None = None,
        details: dict[str, Any] | None = None,
        user_id: int | None = None,
    ) -> AuditLog:
        account = request.get("account")

        audit_log = AuditLog(
            user_id=user_id if user_id is not None else (
                account.id if account else None
            ),
            action=action,
            description=description,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
            ip_address=request.remote,
            user_agent=request.headers.get("User-Agent"),
        )

        async with self.app.database.session() as session:
            session.add(audit_log)
            await session.commit()
            await session.refresh(audit_log)

        return audit_log

    async def get_by_id(self, audit_id: int) -> AuditLog | None:
        async with self.app.database.session() as session:
            result = await session.execute(
                select(AuditLog).where(AuditLog.id == audit_id)
            )

            return result.scalar_one_or_none()

    async def get_all(
        self,
        user_id: int | None = None,
        action: str | None = None,
        entity_type: str | None = None,
        entity_id: int | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[AuditLog], int]:
        async with self.app.database.session() as session:
            query = select(AuditLog)
            count_query = select(func.count(AuditLog.id))

            filters = []

            if user_id is not None:
                filters.append(AuditLog.user_id == user_id)

            if action is not None:
                filters.append(AuditLog.action == action)

            if entity_type is not None:
                filters.append(AuditLog.entity_type == entity_type)

            if entity_id is not None:
                filters.append(AuditLog.entity_id == entity_id)

            if filters:
                query = query.where(*filters)
                count_query = count_query.where(*filters)

            total = await session.scalar(count_query)

            result = await session.execute(
                query
                .order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
                .limit(limit)
                .offset(offset)
            )

            return list(result.scalars().all()), total or 0
