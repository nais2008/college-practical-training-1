from marshmallow import Schema, fields as ma_fields

__all__ = [
    "ErrorResponseSchema",
    "OkResponseSchema",
]


class OkResponseSchema(Schema):
    status = ma_fields.String(required=True)
    data = ma_fields.Raw(required=True)


class ErrorResponseSchema(Schema):
    status = ma_fields.String(required=True)
    message = ma_fields.String(required=True)
    data = ma_fields.Dict()
