from marshmallow import Schema, fields as ma_fields, validate

from app.auth.schemas import UserResponseSchema
from app.web.schemas import OkResponseSchema

__all__ = ["UserFilterSchema", "UsersResponseSchema", "UpdateRoleSchema"]


class UserFilterSchema(Schema):
    role = ma_fields.String(
        allow_none=True,
        validate=validate.OneOf(["applicant", "executor", "admin"]),
    )


class UsersResponseSchema(OkResponseSchema):
    data = ma_fields.List(
        ma_fields.Nested(UserResponseSchema),
        required=True,
    )


class UpdateRoleSchema(Schema):
    role = ma_fields.String(
        required=True,
        validate=validate.OneOf(["applicant", "executor", "admin"]),
    )
