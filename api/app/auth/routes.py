from aiohttp.web import Application

from app.auth.views import (
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
)

__all__ = ["setup_routes"]


def setup_routes(app: Application) -> None:
    app.router.add_view("/auth/register", RegisterView)
    app.router.add_view("/auth/login", LoginView)
    app.router.add_view("/auth/logout", LogoutView)
    app.router.add_view("/auth/me", MeView)
