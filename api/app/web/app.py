from aiohttp.web import (
    Application as AiohttpApplication,
    Request as AiohttpRequest,
    View as AiohttpView,
)
from aiohttp_apispec import setup_aiohttp_apispec

from app.store.db.db import Database
from app.store.store import Store, setup_store
from app.web.config import Config, setup_config
from app.web.middlewares import setup_middlewares
from app.web.routes import setup_routes
from app.web.static import setup_static_routes

__all__ = ["Application", "Request", "View", "setup_app"]


class Application(AiohttpApplication):
    config: Config | None = None
    store: Store | None = None
    database: Database | None = None


class Request(AiohttpRequest):
    @property
    def app(self) -> Application:
        return super().app()


class View(AiohttpView):
    @property
    def request(self) -> Request:
        return super().request

    @property
    def database(self) -> Database:
        return self.request.app.database

    @property
    def store(self) -> Store:
        return self.request.app.store

    @property
    def data(self) -> dict:
        return self.request.get("data", {})


app = Application()


def setup_app() -> Application:
    setup_config(app)
    setup_static_routes(app)
    setup_routes(app)
    setup_aiohttp_apispec(
        app,
        title="Service Desk",
        url="/docs/json",
        swagger_path="/docs",
    )
    setup_middlewares(app)
    setup_store(app)

    return app
