
from aiohttp.web_exceptions import HTTPForbidden, HTTPUnauthorized

from app.auth.models import AccountRole
from app.web.app import View

SESSION_COOKIE_NAME = "session"

__all__ = [
    "SESSION_COOKIE_NAME",
    "AuthRequiredMixin",
    "ExecutorRequiredMixin",
    "AdminRequiredMixin",
    "AuthRequiredView",
    "ExecutorRequiredView",
    "AdminRequiredView",
]


class AuthRequiredMixin:
    async def _iter(self):
        token = self.request.cookies.get(SESSION_COOKIE_NAME)

        if not token:
            raise HTTPUnauthorized(text="Missing auth token")

        account = await self.store.auth.get_by_session_token(token)

        if account is None:
            raise HTTPUnauthorized(text="Invalid or expired auth token")

        self.request["account"] = account

        return await super()._iter()


class ExecutorRequiredMixin(AuthRequiredMixin):
    async def _iter(self):
        await super()._iter()

        account = self.request["account"]

        if account.role != AccountRole.EXECUTOR:
            raise HTTPForbidden(text="Executor access required")


class AdminRequiredMixin(AuthRequiredMixin):
    async def _iter(self):
        await super()._iter()

        account = self.request["account"]

        if account.role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")


class AuthRequiredView(AuthRequiredMixin, View):
    pass


class ExecutorRequiredView(ExecutorRequiredMixin, View):
    pass


class AdminRequiredView(AdminRequiredMixin, View):
    pass
