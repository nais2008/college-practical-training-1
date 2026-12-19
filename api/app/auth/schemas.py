from marshmallow import Schema, fields as ma_fields, validate

from app.auth.models import AccountRole
from app.web.schemas import OkResponseSchema

__all__ = [
    "LoginSchema",
    "LogoutResponseSchema",
    "OkUserResponseSchema",
    "RegisterSchema",
    "UpdateAccountSchema",
    "UserResponseSchema",
]


class RegisterSchema(Schema):
    email = ma_fields.Email(required=True)
    password = ma_fields.String(
        required=True,
        validate=validate.Length(min=8, max=128),
        load_only=True,
    )
    role = ma_fields.String(
        required=True,
        validate=validate.OneOf(
            [
                AccountRole.APPLICANT.value,
                AccountRole.EXECUTOR.value,
            ]
        ),
    )


class LoginSchema(Schema):
    email = ma_fields.Email(required=True)
    password = ma_fields.String(
        required=True,
        validate=validate.Length(min=8, max=128),
        load_only=True,
    )


class UpdateAccountSchema(Schema):
    email = ma_fields.Email()
    password = ma_fields.String(
        load_only=True,
        validate=validate.Length(min=8, max=128),
    )


class UserResponseSchema(Schema):
    id = ma_fields.Integer(required=True)
    email = ma_fields.Email(required=True)
    role = ma_fields.String(required=True)
    avatar = ma_fields.String(
        attribute="image_path",
        allow_none=True,
    )


class OkUserResponseSchema(OkResponseSchema):
    data = ma_fields.Nested(UserResponseSchema, required=True)


class LogoutDataSchema(Schema):
    message = ma_fields.String(required=True)


class LogoutResponseSchema(OkResponseSchema):
    data = ma_fields.Nested(LogoutDataSchema, required=True)
