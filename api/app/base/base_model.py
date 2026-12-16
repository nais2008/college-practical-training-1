from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.store.db.sqlalchemy_base import BaseModel

__all__ = [
    "BaseImageModel",
]


class BaseImageModel(BaseModel):
    __abstract__ = True

    image_path: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )
