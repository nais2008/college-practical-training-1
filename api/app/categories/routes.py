import typing

from app.categories.views import CategoriesView, CategoryView

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["setup_routes"]


def setup_routes(app: "Application") -> None:
    app.router.add_view("/categories", CategoriesView)
    app.router.add_view(
        "/categories/{category_id:\\d+}",
        CategoryView,
    )
