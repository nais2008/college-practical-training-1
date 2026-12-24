from aiohttp.web_exceptions import HTTPForbidden, HTTPUnauthorized

from app.auth.models import AccountRole
from app.web.app import View

SESSION_COOKIE_NAME = "session"

__all__ = [
    "SESSION_COOKIE_NAME",
    "AdminRequiredMixin",
    "AdminRequiredView",
    "AuthRequiredMixin",
    "AuthRequiredView",
    "ExecutorRequiredMixin",
    "ExecutorRequiredView",
]


class AuthRequiredMixin:
    async def _authenticate(self):
        token = self.request.cookies.get(SESSION_COOKIE_NAME)

        if not token:
            raise HTTPUnauthorized(text="Missing auth token")

        account = await self.store.auth.get_by_session_token(token)

        if account is None:
            raise HTTPUnauthorized(text="Invalid or expired auth token")

        self.request["account"] = account

    async def _iter(self):
        await self._authenticate()
        return await super()._iter()


class ExecutorRequiredMixin(AuthRequiredMixin):
    async def _iter(self):
        await self._authenticate()

        account = self.request["account"]

        if account.role != AccountRole.EXECUTOR:
            raise HTTPForbidden(text="Executor access required")

        return await View._iter(self)


class AdminRequiredMixin(AuthRequiredMixin):
    async def _iter(self):
        await self._authenticate()

        account = self.request["account"]

        if account.role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")

        return await View._iter(self)


class AuthRequiredView(AuthRequiredMixin, View):
    pass


class ExecutorRequiredView(ExecutorRequiredMixin, View):
    pass


class AdminRequiredView(AdminRequiredMixin, View):
    pass
