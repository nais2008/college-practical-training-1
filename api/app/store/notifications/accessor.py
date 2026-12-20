from shared.events import (
    EMAIL_QUEUE,
    NotificationEvent,
    NotificationEventType,
    queue_arguments,
)

from app.auth.models import User
from app.base.base_accessor import BaseAccessor
from app.tickets.models import Ticket, TicketStatus

__all__ = ["NotificationAccessor"]


class NotificationAccessor(BaseAccessor):
    async def connect(self, app) -> None:
        await self.app.store.rabbitmq.declare_queue(
            EMAIL_QUEUE,
            arguments=queue_arguments(),
        )

    async def publish_login(self, user: User) -> None:
        event = NotificationEvent.create(
            event_type=NotificationEventType.LOGIN_SUCCEEDED,
            recipient=user.email,
            payload={"user_id": user.id},
        )
        await self._publish(event)

    async def publish_ticket_status_change(
        self,
        ticket: Ticket,
        old_status: TicketStatus,
        new_status: TicketStatus,
    ) -> None:
        event = NotificationEvent.create(
            event_type=NotificationEventType.TICKET_STATUS_CHANGED,
            recipient=ticket.author.email,
            payload={
                "ticket_id": ticket.id,
                "ticket_name": ticket.name,
                "old_status": old_status.value,
                "new_status": new_status.value,
            },
        )
        await self._publish(event)

    async def _publish(self, event: NotificationEvent) -> None:
        try:
            await self.app.store.rabbitmq.publish(
                EMAIL_QUEUE,
                event.to_bytes(),
                message_id=event.event_id,
                headers={"event_type": event.event_type.value},
            )
        except Exception:
            self.app.logger.exception(
                "Could not publish notification event %s",
                event.event_id,
            )
