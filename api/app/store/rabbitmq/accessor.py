from collections.abc import Awaitable, Callable

import aio_pika
from aio_pika.abc import (
    AbstractIncomingMessage,
    AbstractRobustChannel,
    AbstractRobustConnection,
)

from app.base.base_accessor import BaseAccessor

__all__ = ["RabbitMQAccessor"]


class RabbitMQAccessor(BaseAccessor):
    connection: AbstractRobustConnection | None = None
    channel: AbstractRobustChannel | None = None
    consumer_tags = []

    async def connect(self, app) -> None:
        self.connection = await aio_pika.connect_robust(
            app.config.rabbitmq_url,
        )

        self.channel = await self.connection.channel()
        await self.channel.set_qos(prefetch_count=10)

    async def disconnect(self, app) -> None:
        for queue, consumer_tag in self.consumer_tags:
            await queue.cancel(consumer_tag)

        self.consumer_tags.clear()

        if self.channel is not None:
            await self.channel.close()
            self.channel = None

        if self.connection is not None:
            await self.connection.close()
            self.connection = None

    async def declare_queue(
        self,
        name: str,
        durable: bool = True,
    ):
        if self.channel is None:
            raise RuntimeError("RabbitMQ is not connected")

        return await self.channel.declare_queue(
            name,
            durable=durable,
        )

    async def publish(
        self,
        queue_name: str,
        message: bytes,
    ) -> None:
        if self.channel is None:
            raise RuntimeError("RabbitMQ is not connected")

        await self.channel.default_exchange.publish(
            aio_pika.Message(
                body=message,
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
            ),
            routing_key=queue_name,
        )

    async def consume(
        self,
        queue_name: str,
        callback: Callable[
            [AbstractIncomingMessage],
            Awaitable[None],
        ],
    ) -> None:
        if self.channel is None:
            raise RuntimeError("RabbitMQ is not connected")

        queue = await self.channel.declare_queue(
            queue_name,
            durable=True,
        )

        consumer_tag = await queue.consume(callback)
        self.consumer_tags.append((queue, consumer_tag))

        await queue.consume(callback)
