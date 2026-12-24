import asyncio
import logging
import signal
from contextlib import suppress
from typing import Any

from shared.config import RabbitMQSettings, SMTPSettings
from shared.events import (
    EMAIL_DLQ,
    EMAIL_QUEUE,
    EMAIL_RETRY_QUEUE,
    MAX_RETRIES,
    NotificationEvent,
    queue_arguments,
    retry_queue_arguments,
)
from shared.rabbitmq import RabbitMQAccessor

from notification.mailer import (
    PermanentMailError,
    SMTPMailer,
    TemporaryMailError,
)
from notification.templates import render_event

LOGGER = logging.getLogger("notification-worker")


async def run() -> None:
    rabbit_settings = RabbitMQSettings.from_env()
    smtp_settings = SMTPSettings.from_env()
    rabbit = RabbitMQAccessor(rabbit_settings.url)
    mailer = SMTPMailer(smtp_settings)
    stop_event = asyncio.Event()

    loop = asyncio.get_running_loop()
    for stop_signal in (signal.SIGINT, signal.SIGTERM):
        with suppress(NotImplementedError):
            loop.add_signal_handler(stop_signal, stop_event.set)

    await rabbit.connect()
    await rabbit.declare_queue(EMAIL_DLQ)
    await rabbit.declare_queue(EMAIL_QUEUE, arguments=queue_arguments())
    await rabbit.declare_queue(
        EMAIL_RETRY_QUEUE,
        arguments=retry_queue_arguments(),
    )

    async def handle_message(message) -> None:
        await process_message(message, rabbit=rabbit, mailer=mailer)

    await rabbit.consume(
        EMAIL_QUEUE,
        handle_message,
        arguments=queue_arguments(),
    )
    LOGGER.info("Notification worker is ready")

    try:
        await stop_event.wait()
    finally:
        await rabbit.disconnect()


async def process_message(message, *, rabbit, mailer) -> None:
    retry_count = _retry_count(message.headers)

    try:
        event = NotificationEvent.from_bytes(message.body)
        content = render_event(event)
        await mailer.send(
            recipient=event.recipient,
            subject=content.subject,
            text_body=content.text,
            html_body=content.html,
            event_id=event.event_id,
        )
    except PermanentMailError as exc:
        await _move_to_dlq(rabbit, message.body, message.headers, exc)
        await message.ack()
        return
    except TemporaryMailError as exc:
        if retry_count < MAX_RETRIES:
            await rabbit.publish(
                EMAIL_RETRY_QUEUE,
                message.body,
                headers={
                    **(message.headers or {}),
                    "retry_count": retry_count + 1,
                },
            )
            LOGGER.warning(
                "Temporary SMTP error; retry %s/%s: %s",
                retry_count + 1,
                MAX_RETRIES,
                exc,
            )
        else:
            await _move_to_dlq(
                rabbit,
                message.body,
                message.headers,
                exc,
            )

        await message.ack()
        return
    except Exception as exc:
        await _move_to_dlq(rabbit, message.body, message.headers, exc)
        await message.ack()
        LOGGER.exception("Invalid notification event")
        return

    await message.ack()
    LOGGER.info("Email notification sent")


def _retry_count(headers: dict[str, Any] | None) -> int:
    if not headers:
        return 0

    try:
        return int(headers.get("retry_count", 0))
    except (TypeError, ValueError):
        return 0


async def _move_to_dlq(
    rabbit: RabbitMQAccessor,
    body: bytes,
    headers: dict[str, Any] | None,
    error: Exception,
) -> None:
    await rabbit.publish(
        EMAIL_DLQ,
        body,
        headers={
            **(headers or {}),
            "failure_reason": str(error)[:500],
        },
    )


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    try:
        asyncio.run(run())
    except KeyboardInterrupt:
        LOGGER.info("Notification worker stopped")


if __name__ == "__main__":
    main()
