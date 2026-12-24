from aiohttp.web_exceptions import HTTPBadRequest
from aiohttp_apispec import (
    docs,
    querystring_schema,
    request_schema,
    response_schema,
)

from app.auth.models import AccountRole
from app.auth.schemas import OkUserResponseSchema, UserResponseSchema
from app.users.schemas import (
    UpdateRoleSchema,
    UserFilterSchema,
    UsersResponseSchema,
)
from app.web.mixins import AdminRequiredView, AuthRequiredView
from app.web.schemas import ErrorResponseSchema
from app.web.utils import error_json_response, json_response

__all__ = ["UpdateRoleView", "UsersView"]


class UsersView(AuthRequiredView):
    @docs(tags=["Users"], summary="Get users")
    @querystring_schema(UserFilterSchema)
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


class UpdateRoleView(AdminRequiredView):
    @docs(tags=["Auth"], summary="Update user role")
    @request_schema(UpdateRoleSchema)
    @response_schema(OkUserResponseSchema, code=200)
    @response_schema(ErrorResponseSchema, code=404)
    async def patch(self):
        data = self.request["data"]
        user_id = int(self.request.match_info["user_id"])

        try:
            user = await self.store.auth.update_role(
                user_id,
                data["role"],
            )
        except LookupError:
            return error_json_response(
                404,
                message="User not found",
            )

        await self.store.audit.create(
            request=self.request,
            action="auth.role_updated",
            description="Admin updated user role",
            entity_type="user",
            entity_id=user.id,
            details={
                "new_role": user.role,
            },
            user_id=self.request["account"].id,
        )

        return json_response(
            data=OkUserResponseSchema().dump(user),
        )
