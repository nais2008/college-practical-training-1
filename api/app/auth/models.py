import datetime
from enum import StrEnum

from sqlalchemy import BigInteger, DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column, Boolean

from app.base.base_model import BaseImageModel

__all__ = [
    "AccountRole",
    "User",
]


class AccountRole(StrEnum):
    APPLICANT = "applicant"
    EXECUTOR = "executor"
    ADMIN = "admin"


class User(BaseImageModel):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)

    email: Mapped[str] = mapped_column(
        String(320),
        nullable=False,
        unique=True,
        index=True,
    )

    password_hash: Mapped[str] = mapped_column(Text, nullable=False)

    role: Mapped[AccountRole] = mapped_column(
        String(20),
        nullable=False,
        default=AccountRole.APPLICANT,
    )

    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.datetime.now(datetime.UTC),
    )

    avatar: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    verification_token_hash: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True,
    )

    verification_expires_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
