import typing

from app.audit.views import AuditListView

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["setup_routes"]


def setup_routes(app: "Application") -> None:
    app.router.add_view("/audit", AuditListView)
