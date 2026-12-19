import re

from marshmallow import Schema, ValidationError, fields as ma_fields, validate

from app.web.schemas import OkResponseSchema

__all__ = [
    "TagCreateSchema",
    "TagOkResponseSchema",
    "TagResponseSchema",
    "TagUpdateSchema",
    "TagsResponseSchema",
]


TAG_PATTERN = re.compile(r"^[a-z][a-z0-9]*$")


def validate_tag_name(value: str) -> None:
    if not TAG_PATTERN.fullmatch(value):
        raise ValidationError(
            "Tag name must contain only lowercase English letters and digits"
        )


class TagCreateSchema(Schema):
    name = ma_fields.String(
        required=True,
        validate=[
            validate.Length(min=1, max=50),
            validate_tag_name,
        ],
    )


class TagUpdateSchema(Schema):
    name = ma_fields.String(
        required=True,
        validate=[
            validate.Length(min=1, max=50),
            validate_tag_name,
        ],
    )


class TagResponseSchema(Schema):
    id = ma_fields.Integer(required=True)
    name = ma_fields.String(required=True)


class TagOkResponseSchema(OkResponseSchema):
    data = ma_fields.Nested(TagResponseSchema, required=True)


class TagsResponseSchema(OkResponseSchema):
    data = ma_fields.List(
        ma_fields.Nested(TagResponseSchema),
        required=True,
    )
