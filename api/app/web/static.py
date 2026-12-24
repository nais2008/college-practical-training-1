import typing
from pathlib import Path

if typing.TYPE_CHECKING:
    from app.web.app import Application


def setup_static_routes(app: "Application"):
    uploads_path = Path("uploads").resolve()
    uploads_path.mkdir(parents=True, exist_ok=True)

    app.router.add_static(
        "/uploads/",
        path=uploads_path,
    )
