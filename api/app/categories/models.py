import typing

from sqlalchemy import BigInteger, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.store.db.sqlalchemy_base import BaseModel

if typing.TYPE_CHECKING:
    from app.tickets.models import Ticket

__all__ = ["Category"]


class Category(BaseModel):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        unique=True,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    tickets: Mapped[list["Ticket"]] = relationship(
        "Ticket",
        back_populates="category",
    )
