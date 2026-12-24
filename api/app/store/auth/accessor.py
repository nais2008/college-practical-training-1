import datetime

from aiohttp.web_exceptions import HTTPConflict, HTTPNotFound
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.auth.models import AccountRole, User, UserSession
from app.auth.security import hash_password, hash_session_token
from app.base.base_accessor import BaseAccessor

__all__ = ["AuthAccessor"]


class AuthAccessor(BaseAccessor):
    async def get_users(self, role: AccountRole | None = None) -> list[User]:
        async with self.app.database.session() as session:
            query = select(User).order_by(User.email)
            if role is not None:
                query = query.where(User.role == role)
            result = await session.execute(query)
            return list(result.scalars().all())

    async def get_user_by_email(self, email: str) -> User | None:
        async with self.app.database.session() as session:
            result = await session.execute(
                select(User).where(User.email == email)
            )

            return result.scalar_one_or_none()

    async def get_by_session_token(self, token: str) -> User | None:
        now = datetime.datetime.now(datetime.UTC)

        async with self.app.database.session() as session:
            result = await session.execute(
                select(User)
                .join(UserSession)
                .where(
                    UserSession.token_hash == hash_session_token(token),
                    UserSession.revoked_at.is_(None),
                    UserSession.expires_at > now,
                )
            )

            return result.scalar_one_or_none()

    async def create_session(
        self,
        account_id: int,
        token: str,
        lifetime: datetime.timedelta,
    ) -> UserSession:
        now = datetime.datetime.now(datetime.UTC)

        async with self.app.database.session() as session:
            provider_session = UserSession(
                user_id=account_id,
                token_hash=hash_session_token(token),
                expires_at=now + lifetime,
                created_at=now,
            )

            session.add(provider_session)
            await session.commit()
            await session.refresh(provider_session)

            return provider_session

    async def revoke_session(self, token: str) -> None:
        async with self.app.database.session() as session:
            result = await session.execute(
                select(UserSession).where(
                    UserSession.token_hash == hash_session_token(token),
                    UserSession.revoked_at.is_(None),
                )
            )

            provider_session = result.scalar_one_or_none()

            if provider_session is None:
                return

            provider_session.revoked_at = datetime.datetime.now(datetime.UTC)

            await session.commit()

    async def create_account(self, **values) -> User:
        async with self.app.database.session() as session:
            user = User(**values)
            session.add(user)

            try:
                await session.commit()
            except IntegrityError as exc:
                await session.rollback()
                raise HTTPConflict(
                    text="User with this email already exists"
                ) from exc

            await session.refresh(user)

            return user

    async def update_account(self, user_id: int, **values) -> User:
        async with self.app.database.session() as session:
            user = await session.get(User, user_id)

            if user is None:
                raise HTTPNotFound(text="User not found")

            if "password" in values:
                values["password_hash"] = hash_password(values.pop("password"))

            for key, value in values.items():
                setattr(user, key, value)

            try:
                await session.commit()
            except IntegrityError as exc:
                await session.rollback()
                raise HTTPConflict(
                    text="User with this email already exists"
                ) from exc

            await session.refresh(user)

            return user

    async def update_role(
        self,
        user_id: int,
        role: AccountRole,
    ) -> User:
        async with self.app.database.session() as session:
            user = await session.get(User, user_id)

            if user is None:
                raise LookupError("User not found")

            if not isinstance(role, AccountRole):
                try:
                    role = AccountRole(role)
                except ValueError:
                    raise ValueError("Invalid user role")

            user.role = role.value

            await session.commit()
            await session.refresh(user)

            return user
