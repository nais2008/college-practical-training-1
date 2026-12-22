from aiohttp.web_exceptions import HTTPBadRequest
from aiohttp_apispec import docs, response_schema

from app.auth.models import AccountRole
from app.auth.schemas import UserResponseSchema
from app.users.schemas import UserFilterSchema, UsersResponseSchema
from app.web.mixins import AuthRequiredView
from app.web.schemas import ErrorResponseSchema
from app.web.utils import json_response

__all__ = ["UsersView"]


class UsersView(AuthRequiredView):
    @docs(tags=["Users"], summary="Get users")
    @response_schema(UsersResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    async def get(self):
        try:
            data = UserFilterSchema().load(
                {"role": self.request.query.get("role")}
            )
            role = AccountRole(data["role"]) if data.get("role") else None
        except (TypeError, ValueError) as error:
            raise HTTPBadRequest(text=str(error))

        users = await self.store.auth.get_users(role=role)
        return json_response(data=UserResponseSchema(many=True).dump(users))
