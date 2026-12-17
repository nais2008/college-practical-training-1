import datetime
import hmac

from aiohttp.web_exceptions import HTTPConflict
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.base.base_accessor import BaseAccessor
from app.auth.models import User, UserSession
from app.auth.security import generate_verification_code, hash_password, hash_session_token, hash_verification_code

__all__ = ["AuthAccessor"]


class AuthAccessor(BaseAccessor):
    async def get_user_by_email(self, email: str) -> User | None:
        async with self.app.database.session() as session:
            res = await session.execute(
                select(User).where(User.email == email),
            )
            return res.scalar_one_or_none()

    async def get_by_session_token(self, token: str) -> User | None:
        now = datetime.datetime.now(datetime.UTC)

        async with self.app.database.session() as session:
            res = await session.execute(
                select(User)
                .join(UserSession)
                .where(
                    UserSession.token_hash == hash_session_token(token),
                    UserSession.revoked_at.is_(None),
                    UserSession.expires_at > now,
                    UserSession.is_active.is_(True),
                )
            )

            return res.scalar_one_or_none()

    async def create_session(
        self,
        account_id: int,
        token: str,
        lifetime: datetime.timedelta,
    ) -> UserSession:
        now = datetime.datetime.now(datetime.UTC)
        async with self.app.database.session() as session:
            provider_session = UserSession(
                account_id=account_id,
                token_hash=hash_session_token(token),
                expires_at=now + lifetime,
                created_at=now,
            )
            session.add(provider_session)
            await session.commit()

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

    async def create_account(
        self,
        verification_code_hash: str,
        verification_expires_at: datetime.datetime,
        **values,
    ) -> User:
        async with self.app.database.session() as session:
            user = User(
                **values,
                is_verified=False,
                verification_code_hash=verification_code_hash,
                verification_expires_at=verification_expires_at,
            )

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

    async def register(self, email: str, password: str) -> User:
        code = generate_verification_code()

        expires_at = (
            datetime.datetime.now(datetime.UTC)
            + datetime.timedelta(minutes=10)
        )

        user = await self.accessor.create_account(
            email=email,
            password_hash=hash_password(password),
            verification_code_hash=hash_verification_code(
                code,
                self.app.config.secret_key,
            ),
            verification_expires_at=expires_at,
        )

        await self.email_service.send_verification_code(email, code)

        return user

    async def verify_email(self, email: str, code: str) -> User:
        now = datetime.datetime.now(datetime.UTC)

        async with self.app.database.session() as session:
            result = await self.get_user_by_email(email)

            user = result.scalar_one_or_none()

            if user is None:
                raise HTTPConflict(text="Invalid verification code")

            if user.is_verified:
                raise HTTPConflict(text="Email already verified")

            if (
                user.verification_expires_at is None
                or user.verification_expires_at <= now
            ):
                raise HTTPConflict(text="Verification code expired")

            expected_hash = hash_verification_code(
                code,
                self.app.config.secret_key,
            )

            if not hmac.compare_digest(
                user.verification_code_hash or "",
                expected_hash,
            ):
                raise HTTPConflict(text="Invalid verification code")

            user.is_verified = True
            user.verification_code_hash = None
            user.verification_expires_at = None

            await session.commit()

            return user
