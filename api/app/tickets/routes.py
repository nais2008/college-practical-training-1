import typing

from app.tickets.views import (
    TicketAssignView,
    TicketAttachmentsView,
    TicketAttachmentView,
    TicketImageView,
    TicketPriorityView,
    TicketStatusView,
    TicketsView,
    TicketTakeView,
    TicketView,
)

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["setup_routes"]


def setup_routes(app: "Application") -> None:
    app.router.add_view("/tickets", TicketsView)
    app.router.add_view(
        "/tickets/{ticket_id:\\d+}",
        TicketView,
    )
    app.router.add_view(
        "/tickets/{ticket_id:\\d+}/status",
        TicketStatusView,
    )
    app.router.add_view(
        "/tickets/{ticket_id:\\d+}/priority",
        TicketPriorityView,
    )
    app.router.add_view(
        "/tickets/{ticket_id:\\d+}/take",
        TicketTakeView,
    )
    app.router.add_view(
        "/tickets/{ticket_id:\\d+}/assign",
        TicketAssignView,
    )
    app.router.add_view(
        "/tickets/{ticket_id:\\d+}/image",
        TicketImageView,
    )
    app.router.add_view(
        "/tickets/{ticket_id:\\d+}/attachments",
        TicketAttachmentsView,
    )
    app.router.add_view(
        "/tickets/attachments/{attachment_id:\\d+}",
        TicketAttachmentView,
    )
