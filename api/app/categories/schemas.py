from marshmallow import Schema, fields as ma_fields, validate

from app.web.schemas import OkResponseSchema

__all__ = [
    "CategoriesResponseSchema",
    "CategoryCreateSchema",
    "CategoryOkResponseSchema",
    "CategoryResponseSchema",
    "CategoryUpdateSchema",
]


class CategoryCreateSchema(Schema):
    name = ma_fields.String(
        required=True,
        validate=validate.Length(min=1, max=100),
    )
    description = ma_fields.String(allow_none=True)


class CategoryUpdateSchema(Schema):
    name = ma_fields.String(
        validate=validate.Length(min=1, max=100),
    )
    description = ma_fields.String(allow_none=True)


class CategoryResponseSchema(Schema):
    id = ma_fields.Integer(required=True)
    name = ma_fields.String(required=True)
    description = ma_fields.String(allow_none=True)


class CategoryOkResponseSchema(OkResponseSchema):
    data = ma_fields.Nested(CategoryResponseSchema, required=True)


class CategoriesResponseSchema(OkResponseSchema):
    data = ma_fields.List(
        ma_fields.Nested(CategoryResponseSchema),
        required=True,
    )
