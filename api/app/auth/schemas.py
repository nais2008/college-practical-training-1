from marshmallow import Schema, fields, validate

from app.auth.models import AccountRole

__all__ = [
    "ErrorResponseSchema",
    "LoginSchema",
    "LogoutResponseSchema",
    "OkUserResponseSchema",
    "RegisterSchema",
    "UpdateAccountSchema",
    "UserResponseSchema",
]


class RegisterSchema(Schema):
    email = fields.Email(required=True)
    password = fields.String(
        required=True,
        validate=validate.Length(min=8, max=128),
        load_only=True,
    )
    role = fields.String(
        required=True,
        validate=validate.OneOf(
            [
                AccountRole.APPLICANT.value,
                AccountRole.EXECUTOR.value,
            ]
        ),
    )


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.String(
        required=True,
        validate=validate.Length(min=8, max=128),
        load_only=True,
    )


class UpdateAccountSchema(Schema):
    email = fields.Email()
    password = fields.String(
        load_only=True,
        validate=validate.Length(min=8, max=128),
    )


class UserResponseSchema(Schema):
    id = fields.Integer(required=True)
    email = fields.Email(required=True)
    role = fields.String(required=True)
    avatar = fields.String(
        attribute="image_path",
        allow_none=True,
    )


class OkUserResponseSchema(Schema):
    status = fields.String(required=True)
    data = fields.Nested(UserResponseSchema, required=True)


class LogoutDataSchema(Schema):
    message = fields.String(required=True)


class LogoutResponseSchema(Schema):
    status = fields.String(required=True)
    data = fields.Nested(LogoutDataSchema, required=True)


class ErrorResponseSchema(Schema):
    status = fields.String(required=True)
    message = fields.String(required=True)
    data = fields.Dict()
