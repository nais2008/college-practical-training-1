from typing import TYPE_CHECKING, Any

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.store.db.sqlalchemy_base import BaseModel

if TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["Database"]


class Database:
    def __init__(self, app: "Application") -> None:
        self.app = app

        self.engine: AsyncEngine | None = None
        self._db: type[DeclarativeBase] = BaseModel
        self.session: async_sessionmaker[AsyncSession] | None = None

    async def connect(self, *args: Any, **kwargs: Any) -> None:
        self.engine = create_async_engine(
            (
                f"postgresql+asyncpg://{self.app.config.db_user}"
                f":{self.app.config.db_password}"
                f"@{self.app.config.db_host}"
                f":{self.app.config.db_port}"
                f"/{self.app.config.db_name}"
            ),
            echo=True,
        )
        self.session = async_sessionmaker(
            self.engine,
            expire_on_commit=False,
            class_=AsyncSession,
        )

    async def disconnect(self, *args: Any, **kwargs: Any) -> None:
        if self.engine is not None:
            await self.engine.dispose()
