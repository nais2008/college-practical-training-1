"""Shared infrastructure used by the API and background services."""

from shared.events import (
    EMAIL_QUEUE,
    EMAIL_RETRY_QUEUE,
    EMAIL_DLQ,
    NotificationEvent,
    NotificationEventType,
)
from shared.rabbitmq import RabbitMQAccessor

__all__ = [
    "EMAIL_DLQ",
    "EMAIL_QUEUE",
    "EMAIL_RETRY_QUEUE",
    "NotificationEvent",
    "NotificationEventType",
    "RabbitMQAccessor",
]
