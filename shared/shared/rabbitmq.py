from collections.abc import Awaitable, Callable
from typing import Any

import aio_pika
from aio_pika.abc import (
    AbstractIncomingMessage,
    AbstractRobustChannel,
    AbstractRobustConnection,
)


MessageCallback = Callable[[AbstractIncomingMessage], Awaitable[None]]


class RabbitMQAccessor:
    def __init__(self, url: str, prefetch_count: int = 10) -> None:
        self.url = url
        self.prefetch_count = prefetch_count
        self.connection: AbstractRobustConnection | None = None
        self.channel: AbstractRobustChannel | None = None

    async def connect(self) -> None:
        if self.connection is not None:
            return

        self.connection = await aio_pika.connect_robust(self.url)
        self.channel = await self.connection.channel()
        await self.channel.set_qos(prefetch_count=self.prefetch_count)

    async def disconnect(self) -> None:
        if self.connection is not None:
            await self.connection.close()

        self.connection = None
        self.channel = None

    def _require_channel(self) -> AbstractRobustChannel:
        if self.channel is None:
            raise RuntimeError("RabbitMQ is not connected")

        return self.channel

    async def declare_queue(
        self,
        name: str,
        *,
        durable: bool = True,
        arguments: dict[str, Any] | None = None,
    ):
        channel = self._require_channel()
        return await channel.declare_queue(
            name,
            durable=durable,
            arguments=arguments,
        )

    async def publish(
        self,
        queue_name: str,
        message: bytes,
        *,
        message_id: str | None = None,
        headers: dict[str, Any] | None = None,
    ) -> None:
        channel = self._require_channel()
        await channel.default_exchange.publish(
            aio_pika.Message(
                body=message,
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                content_type="application/json",
                message_id=message_id,
                headers=headers or {},
            ),
            routing_key=queue_name,
        )

    async def consume(
        self,
        queue_name: str,
        callback: MessageCallback,
        *,
        arguments: dict[str, Any] | None = None,
    ) -> None:
        queue = await self.declare_queue(queue_name, arguments=arguments)
        await queue.consume(callback, no_ack=False)
