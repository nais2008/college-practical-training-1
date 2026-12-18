
from datetime import timedelta

from aiohttp.web_exceptions import HTTPBadRequest, HTTPConflict
from aiohttp_apispec import docs, request_schema, response_schema

from app.web.app import View
from app.auth.schemas import (
    LoginSchema,
    RegisterSchema,
    OkUserResponseSchema,
    UpdateAccountSchema,
    UserResponseSchema,
    LogoutResponseSchema,
    ErrorResponseSchema,
)
from app.auth.security import (
    create_session_token,
    hash_password,
    verify_password,
)
from app.web.utils import (
    delete_file,
    error_json_response,
    json_response,
    save_image,
)

__all__ = [
    "RegisterView",
    "LoginView",
    "LogoutView",
    "MeView",
]

SESSION_COOKIE = "session"
SESSION_LIFETIME = timedelta(days=30)


class RegisterView(View):
    @docs(tags=["Auth"], summary="Register account")
    @request_schema(RegisterSchema)
    @response_schema(OkUserResponseSchema, code=201)
    @response_schema(ErrorResponseSchema, code=409)
    async def post(self):
        data = self.request["data"]

        try:
            user = await self.request.app.store.auth.create_account(
                email=data["email"],
                password_hash=hash_password(data["password"]),
                role=data["role"],
            )
        except HTTPConflict:
            return error_json_response(
                409,
                message="User with this email already exists",
            )

        return json_response(
            data=UserResponseSchema().dump(user),
            http_status=201,
        )


class LoginView(View):
    @docs(tags=["Auth"], summary="Login account")
    @request_schema(LoginSchema)
    @response_schema(OkUserResponseSchema, code=200)
    @response_schema(ErrorResponseSchema, code=401)
    async def post(self):
        data = self.request["data"]

        accessor = self.request.app.store.auth
        user = await accessor.get_user_by_email(data["email"])

        if user is None or not verify_password(
            data["password"],
            user.password_hash,
        ):
            return error_json_response(
                401,
                message="Invalid email or password",
            )

        token = create_session_token()

        await accessor.create_session(
            account_id=user.id,
            token=token,
            lifetime=SESSION_LIFETIME,
        )

        response = json_response(
            data=UserResponseSchema().dump(user),
        )

        response.set_cookie(
            SESSION_COOKIE,
            token,
            httponly=True,
            secure=False,
            samesite="Lax",
            max_age=int(SESSION_LIFETIME.total_seconds()),
            path="/",
        )

        return response


class LogoutView(View):
    @docs(tags=["Auth"], summary="Logout account")
    @response_schema(LogoutResponseSchema, code=200)
    async def post(self):
        token = self.request.cookies.get(SESSION_COOKIE)

        if token:
            await self.request.app.store.auth.revoke_session(token)

        response = json_response(
            data={"message": "Logged out"},
        )

        response.del_cookie(SESSION_COOKIE, path="/")

        return response


class MeView(View):
    @docs(tags=["Auth"], summary="Get current account")
    @response_schema(OkUserResponseSchema, code=200)
    @response_schema(ErrorResponseSchema, code=401)
    async def get(self):
        token = self.request.cookies.get(SESSION_COOKIE)

        if not token:
            return error_json_response(
                401,
                message="Unauthorized",
            )

        user = await self.request.app.store.auth.get_by_session_token(
            token
        )

        if user is None:
            return error_json_response(
                401,
                message="Unauthorized",
            )

        return json_response(
            data=UserResponseSchema().dump(user),
        )

    @docs(tags=["Auth"], summary="Update current account")
    @response_schema(OkUserResponseSchema, code=200)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=401)
    @response_schema(ErrorResponseSchema, code=409)
    async def patch(self):
        token = self.request.cookies.get(SESSION_COOKIE)

        if not token:
            return error_json_response(
                401,
                message="Unauthorized",
            )

        accessor = self.request.app.store.auth
        user = await accessor.get_by_session_token(token)

        if user is None:
            return error_json_response(
                401,
                message="Unauthorized",
            )

        if not self.request.content_type.startswith(
            "multipart/form-data"
        ):
            return error_json_response(
                400,
                message="Expected multipart/form-data",
            )

        values = {}
        new_image_path = None

        try:
            reader = await self.request.multipart()

            while field := await reader.next():
                if field.name in ("email", "password"):
                    if field.filename:
                        raise ValueError(
                            f"Field {field.name} must be a text value"
                        )

                    if field.name in values:
                        raise ValueError(
                            f"Duplicate field: {field.name}"
                        )

                    values[field.name] = await field.text()

                elif field.name == "avatar":
                    if new_image_path is not None:
                        raise ValueError("Only one avatar is allowed")

                    new_image_path = await save_image(
                        field,
                        directory="avatars",
                    )

                else:
                    raise ValueError(
                        f"Unknown field: {field.name}"
                    )

            data = UpdateAccountSchema().load(
                values,
                partial=True,
            )

            if new_image_path is not None:
                data["image_path"] = new_image_path

            if not data:
                raise ValueError("No fields to update")

            old_image_path = user.image_path

            user = await accessor.update_account(
                user.id,
                **data,
            )

        except ValueError as exc:
            if new_image_path:
                delete_file(new_image_path)

            return error_json_response(
                400,
                message=str(exc),
            )

        except HTTPConflict:
            if new_image_path:
                delete_file(new_image_path)

            return error_json_response(
                409,
                message="User with this email already exists",
            )

        except Exception:
            if new_image_path:
                delete_file(new_image_path)

            raise

        if new_image_path:
            delete_file(old_image_path)

        return json_response(
            data=UserResponseSchema().dump(user),
        )
