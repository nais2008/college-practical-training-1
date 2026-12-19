import typing

from app.tags.views import TagsView, TagView

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["setup_routes"]


def setup_routes(app: "Application") -> None:
    app.router.add_view("/tags", TagsView)
    app.router.add_view(
        "/tags/{tag_id:\\d+}",
        TagView,
    )
