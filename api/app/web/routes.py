import typing

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["setup_routes"]


def setup_routes(app: "Application"):
    from app.auth.routes import setup_routes as setup_auth_routes
    from app.audit.routes import setup_routes as setup_audit_routes
    from app.categories.routes import setup_routes as setup_categories_routes
    from app.tags.routes import setup_routes as setup_tags_routes
    from app.tickets.routes import setup_routes as setup_tickets_routes
    from app.users.routes import setup_routes as setup_users_routes

    setup_auth_routes(app)
    setup_audit_routes(app)
    setup_categories_routes(app)
    setup_tags_routes(app)
    setup_tickets_routes(app)
    setup_users_routes(app)
