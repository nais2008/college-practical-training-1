import pytest
from shared.events import (
    EMAIL_DLQ,
    EMAIL_RETRY_QUEUE,
    NotificationEvent,
    NotificationEventType,
)

from notification.mailer import TemporaryMailError
from notification.worker import process_message


class FakeMessage:
    def __init__(self, body: bytes, headers=None):
        self.body = body
        self.headers = headers or {}
        self.acked = False

    async def ack(self):
        self.acked = True


class FakeRabbit:
    def __init__(self):
        self.published = []

    async def publish(self, queue_name, body, **kwargs):
        self.published.append((queue_name, body, kwargs))


class FakeMailer:
    def __init__(self, error=None):
        self.error = error
        self.sent = []

    async def send(self, **kwargs):
        if self.error:
            raise self.error

        self.sent.append(kwargs)


def make_event_body():
    return NotificationEvent.create(
        event_type=NotificationEventType.LOGIN_SUCCEEDED,
        recipient="user@example.com",
        payload={"user_id": 42},
    ).to_bytes()


@pytest.mark.asyncio
async def test_successful_message_is_acked_after_send():
    message = FakeMessage(make_event_body())
    rabbit = FakeRabbit()
    mailer = FakeMailer()

    await process_message(message, rabbit=rabbit, mailer=mailer)

    assert message.acked
    assert len(mailer.sent) == 1
    assert rabbit.published == []


@pytest.mark.asyncio
async def test_temporary_error_is_sent_to_retry_queue():
    message = FakeMessage(make_event_body())
    rabbit = FakeRabbit()
    mailer = FakeMailer(TemporaryMailError("SMTP unavailable"))

    await process_message(message, rabbit=rabbit, mailer=mailer)

    assert message.acked
    assert rabbit.published[0][0] == EMAIL_RETRY_QUEUE
    assert rabbit.published[0][2]["headers"]["retry_count"] == 1


@pytest.mark.asyncio
async def test_exhausted_retries_are_sent_to_dlq():
    message = FakeMessage(make_event_body(), headers={"retry_count": 3})
    rabbit = FakeRabbit()
    mailer = FakeMailer(TemporaryMailError("SMTP unavailable"))

    await process_message(message, rabbit=rabbit, mailer=mailer)

    assert message.acked
    assert rabbit.published[0][0] == EMAIL_DLQ
