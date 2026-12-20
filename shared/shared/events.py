import json
import uuid
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from enum import StrEnum
from typing import Any

EMAIL_QUEUE = "notifications.email"
EMAIL_RETRY_QUEUE = "notifications.email.retry"
EMAIL_DLQ = "notifications.email.dlq"
RETRY_DELAY_MS = 10_000
MAX_RETRIES = 3


class NotificationEventType(StrEnum):
    LOGIN_SUCCEEDED = "login_succeeded"
    TICKET_STATUS_CHANGED = "ticket_status_changed"


@dataclass(frozen=True, slots=True)
class NotificationEvent:
    event_id: str
    event_type: NotificationEventType
    recipient: str
    occurred_at: str
    payload: dict[str, Any]

    @classmethod
    def create(
        cls,
        event_type: NotificationEventType,
        recipient: str,
        payload: dict[str, Any],
    ) -> "NotificationEvent":
        return cls(
            event_id=str(uuid.uuid4()),
            event_type=event_type,
            recipient=recipient,
            occurred_at=datetime.now(timezone.utc).isoformat(),
            payload=payload,
        )

    def to_bytes(self) -> bytes:
        data = asdict(self)
        data["event_type"] = self.event_type.value
        return json.dumps(data, ensure_ascii=False).encode("utf-8")

    @classmethod
    def from_bytes(cls, body: bytes) -> "NotificationEvent":
        data = json.loads(body.decode("utf-8"))
        return cls(
            event_id=str(data["event_id"]),
            event_type=NotificationEventType(data["event_type"]),
            recipient=str(data["recipient"]),
            occurred_at=str(data["occurred_at"]),
            payload=dict(data.get("payload", {})),
        )


def queue_arguments() -> dict[str, str]:
    return {
        "x-dead-letter-exchange": "",
        "x-dead-letter-routing-key": EMAIL_DLQ,
    }


def retry_queue_arguments() -> dict[str, str | int]:
    return {
        "x-message-ttl": RETRY_DELAY_MS,
        "x-dead-letter-exchange": "",
        "x-dead-letter-routing-key": EMAIL_QUEUE,
    }
