import typing

from app.store.db.db import Database

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["Store", "setup_store"]


class Store:
    def __init__(self, app: "Application"):
        self.app = app

        from app.store.audit.accessor import AuditAccessor
        from app.store.auth.accessor import AuthAccessor
        from app.store.categories.accessor import CategoryAccessor
        from app.store.notifications.accessor import NotificationAccessor
        from app.store.rabbitmq.accessor import RabbitMQAccessor
        from app.store.tags.accessor import TagAccessor
        from app.store.tickets.accessor import TicketAccessor

        self.auth = AuthAccessor(self.app)
        self.audit = AuditAccessor(self.app)
        self.rabbitmq = RabbitMQAccessor(self.app)
        self.notifications = NotificationAccessor(self.app)
        self.tickets = TicketAccessor(self.app)
        self.categories = CategoryAccessor(self.app)
        self.tags = TagAccessor(self.app)


def setup_store(app: "Application"):
    app.database = Database(app)
    app.store = Store(app)

    app.on_startup.append(app.database.connect)
    app.on_cleanup.append(app.database.disconnect)
