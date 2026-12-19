import typing

from sqlalchemy import BigInteger, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.store.db.sqlalchemy_base import BaseModel

if typing.TYPE_CHECKING:
    from app.tickets.models import Ticket

__all__ = ["Tag"]


class Tag(BaseModel):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
    )

    name: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        unique=True,
    )

    tickets: Mapped[list["Ticket"]] = relationship(
        "Ticket",
        secondary="ticket_tags",
        back_populates="tags",
    )
