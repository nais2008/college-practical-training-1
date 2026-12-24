import typing

from app.users.views import UpdateRoleView, UsersView

if typing.TYPE_CHECKING:
    from app.web.app import Application


def setup_routes(app: "Application") -> None:
    app.router.add_view("/users", UsersView)
    app.router.add_view("/users/{user_id}/role", UpdateRoleView)
