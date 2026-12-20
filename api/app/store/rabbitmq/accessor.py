from app.base.base_accessor import BaseAccessor
from shared.rabbitmq import RabbitMQAccessor as SharedRabbitMQAccessor

__all__ = ["RabbitMQAccessor"]


class RabbitMQAccessor(BaseAccessor):
    def __init__(self, app) -> None:
        super().__init__(app)
        self.client = SharedRabbitMQAccessor(app.config.rabbitmq_url)

    async def connect(self, app) -> None:
        await self.client.connect()

    async def disconnect(self, app) -> None:
        await self.client.disconnect()

    async def declare_queue(self, name: str, **kwargs):
        return await self.client.declare_queue(name, **kwargs)

    async def publish(self, queue_name: str, message: bytes, **kwargs) -> None:
        await self.client.publish(queue_name, message, **kwargs)

    async def consume(self, queue_name: str, callback, **kwargs) -> None:
        await self.client.consume(queue_name, callback, **kwargs)
