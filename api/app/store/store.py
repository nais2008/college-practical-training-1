import typing

from app.store.db.db import Database

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["Store", "setup_store"]


class Store:
    def __init__(self, app: "Application"):
        self.app = app

        # from app.account.accessor import AccountAccessor
        # from app.store.department.accessor import DepartmentAccessor
        # from app.store.feedback.accessor import FeedbackAccessor

        # self.account = AccountAccessor(self.app)
        # self.feedback = FeedbackAccessor(self.app)
        # self.department = DepartmentAccessor(self.app)


def setup_store(app: "Application"):
    app.database = Database(app)
    app.store = Store(app)

    app.on_startup.append(app.database.connect)
    app.on_cleanup.append(app.database.disconnect)
