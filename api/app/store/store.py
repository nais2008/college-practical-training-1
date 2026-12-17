import typing

from app.store.db.db import Database

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["Store", "setup_store"]


class Store:
    def __init__(self, app: "Application"):
        self.app = app

        from app.store.auth.accessor import AuthAccessor

        self.auth = AuthAccessor(self.app)


def setup_store(app: "Application"):
    app.database = Database(app)
    app.store = Store(app)

    app.on_startup.append(app.database.connect)
    app.on_cleanup.append(app.database.disconnect)
