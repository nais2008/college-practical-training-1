from datetime import timedelta

from aiohttp.web_exceptions import HTTPConflict
from aiohttp_apispec import docs, request_schema, response_schema

from app.auth.schemas import (
    LoginSchema,
    LogoutResponseSchema,
    OkUserResponseSchema,
    RegisterSchema,
    UpdateAccountSchema,
    UserResponseSchema,
)
from app.auth.security import (
    create_session_token,
    hash_password,
    verify_password,
)
from app.web.app import View
from app.web.mixins import AuthRequiredView
from app.web.schemas import ErrorResponseSchema
from app.web.utils import (
    delete_file,
    error_json_response,
    json_response,
    save_image,
)

__all__ = [
    "LoginView",
    "LogoutView",
    "MeView",
    "RegisterView",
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
            user = await self.store.auth.create_account(
                email=data["email"],
                password_hash=hash_password(data["password"]),
                role=data["role"],
            )
        except HTTPConflict:
            return error_json_response(
                409,
                message="User with this email already exists",
            )

        await self.store.audit.create(
            request=self.request,
            action="auth.register",
            description="User registered",
            entity_type="user",
            entity_id=user.id,
            details={
                "email": user.email,
                "role": user.role.value,
            },
            user_id=user.id,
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

        accessor = self.store.auth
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

        await self.store.audit.create(
            request=self.request,
            action="auth.login",
            description="User logged in",
            entity_type="user",
            entity_id=user.id,
            user_id=user.id,
        )

        await self.store.notifications.publish_login(user)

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
        account = self.request.get("account")

        if token:
            await self.store.auth.revoke_session(token)

        if account:
            await self.store.audit.create(
                request=self.request,
                action="auth.logout",
                description="User logged out",
                entity_type="user",
                entity_id=account.id,
                user_id=account.id,
            )

        response = json_response(
            data={"message": "Logged out"},
        )

        response.del_cookie(SESSION_COOKIE, path="/")

        return response


class MeView(AuthRequiredView):
    @docs(tags=["Auth"], summary="Get current account")
    @response_schema(OkUserResponseSchema, code=200)
    async def get(self):
        user = self.request["account"]

        return json_response(
            data=UserResponseSchema().dump(user),
        )

    @docs(tags=["Auth"], summary="Update current account")
    @response_schema(OkUserResponseSchema, code=200)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=409)
    async def patch(self):
        accessor = self.store.auth
        user = self.request["account"]

        if not self.request.content_type.startswith("multipart/form-data"):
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
                        raise ValueError(f"Duplicate field: {field.name}")

                    values[field.name] = await field.text()

                elif field.name == "avatar":
                    if new_image_path is not None:
                        raise ValueError("Only one avatar is allowed")

                    new_image_path = await save_image(
                        field,
                        directory="avatars",
                    )

                else:
                    raise ValueError(f"Unknown field: {field.name}")

            data = UpdateAccountSchema().load(
                values,
                partial=True,
            )

            if new_image_path is not None:
                data["image_path"] = new_image_path

            if not data:
                raise ValueError("No fields to update")

            old_email = user.email
            email_changed = "email" in data
            password_changed = "password" in data
            avatar_changed = new_image_path is not None

            old_image_path = user.image_path

            user = await accessor.update_account(
                user.id,
                **data,
            )

        except ValueError as exc:
            if new_image_path:
                delete_file(new_image_path)

            return error_json_response(400, message=str(exc))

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

        await self.store.audit.create(
            request=self.request,
            action="auth.account_updated",
            description="User updated account",
            entity_type="user",
            entity_id=user.id,
            details={
                "email_changed": email_changed,
                "password_changed": password_changed,
                "avatar_changed": avatar_changed,
                "old_email": old_email if email_changed else None,
                "new_email": user.email if email_changed else None,
            },
            user_id=user.id,
        )

        return json_response(
            data=UserResponseSchema().dump(user),
        )
