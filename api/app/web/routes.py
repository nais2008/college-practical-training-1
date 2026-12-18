import typing

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["setup_routes"]


def setup_routes(app: "Application"):
    from app.auth.routes import setup_routes as setup_auth_routes

    setup_auth_routes(app)
