from sqlalchemy import select

from app.auth.models import User
from app.base.base_accessor import BaseAccessor

__all__ = ["AuthAccessor"]


class AuthAccessor(BaseAccessor):
    async def get_user_by_email(self, email: str) -> User | None:
        async with self.app.database.session() as session:
            res = await session.execute(
                select(User).where(User.email == email),
            )
            return res.scalar_one_or_none()
