from marshmallow import Schema, fields as ma_fields, validate

from app.categories.schemas import CategoryResponseSchema
from app.tags.schemas import TagResponseSchema
from app.web.schemas import OkResponseSchema

__all__ = [
    "TicketAssignSchema",
    "TicketAttachmentResponseSchema",
    "TicketCreateSchema",
    "TicketEditSchema",
    "TicketFilterSchema",
    "TicketHistoryResponseSchema",
    "TicketOkResponseSchema",
    "TicketPrioritySchema",
    "TicketResponseSchema",
    "TicketStatusSchema",
    "TicketsResponseSchema",
]


class TicketCreateSchema(Schema):
    name = ma_fields.String(
        required=True,
        validate=validate.Length(min=1, max=200),
    )
    text = ma_fields.String(required=True)
    category_id = ma_fields.Integer(required=True)
    priority = ma_fields.String(load_default="medium")
    tag_ids = ma_fields.List(
        ma_fields.Integer(),
        load_default=list,
    )
    tags = ma_fields.List(
        ma_fields.String(),
        load_default=list,
    )


class TicketEditSchema(Schema):
    name = ma_fields.String(
        validate=validate.Length(min=1, max=200),
    )
    text = ma_fields.String()
    category_id = ma_fields.Integer()
    tag_ids = ma_fields.List(ma_fields.Integer())


class TicketFilterSchema(Schema):
    status = ma_fields.String(allow_none=True)
    category_id = ma_fields.Integer(allow_none=True)
    priority = ma_fields.String(allow_none=True)
    tag_ids = ma_fields.List(
        ma_fields.Integer(),
        load_default=list,
    )
    executor_id = ma_fields.Integer(allow_none=True)
    limit = ma_fields.Integer(
        load_default=20,
        validate=validate.Range(min=1, max=100),
    )
    offset = ma_fields.Integer(
        load_default=0,
        validate=validate.Range(min=0),
    )


class TicketStatusSchema(Schema):
    status = ma_fields.String(required=True)


class TicketPrioritySchema(Schema):
    priority = ma_fields.String(required=True)


class TicketAssignSchema(Schema):
    executor_id = ma_fields.Integer(required=True)


class TicketAttachmentResponseSchema(Schema):
    id = ma_fields.Integer(required=True)
    filename = ma_fields.String(required=True)
    content_type = ma_fields.String(allow_none=True)
    size = ma_fields.Integer(required=True)
    created_at = ma_fields.DateTime(required=True)


class TicketHistoryResponseSchema(Schema):
    id = ma_fields.Integer(required=True)
    action = ma_fields.String(required=True)
    old_value = ma_fields.String(allow_none=True)
    new_value = ma_fields.String(allow_none=True)
    created_at = ma_fields.DateTime(required=True)
    account_id = ma_fields.Integer(required=True)
    email = ma_fields.Function(
        lambda history: history.account.email,
        required=True,
    )


class TicketResponseSchema(Schema):
    id = ma_fields.Integer(required=True)
    name = ma_fields.String(required=True)
    text = ma_fields.String(required=True)
    status = ma_fields.String(required=True)
    priority = ma_fields.String(required=True)
    image_path = ma_fields.String(allow_none=True)

    category = ma_fields.Nested(
        CategoryResponseSchema,
        required=True,
    )
    tags = ma_fields.List(
        ma_fields.Nested(TagResponseSchema),
        required=True,
    )

    author_id = ma_fields.Integer(required=True)
    executor_id = ma_fields.Integer(allow_none=True)
    author_email = ma_fields.Function(
        lambda ticket: ticket.author.email,
        required=True,
    )
    executor_email = ma_fields.Function(
        lambda ticket: ticket.executor.email if ticket.executor else None,
        allow_none=True,
    )

    attachments = ma_fields.List(
        ma_fields.Nested(TicketAttachmentResponseSchema),
        required=True,
    )
    history = ma_fields.List(
        ma_fields.Nested(TicketHistoryResponseSchema),
        required=True,
    )

    created_at = ma_fields.DateTime(required=True)
    updated_at = ma_fields.DateTime(required=True)


class TicketOkResponseSchema(OkResponseSchema):
    data = ma_fields.Nested(TicketResponseSchema, required=True)


class TicketsResponseSchema(OkResponseSchema):
    data = ma_fields.List(
        ma_fields.Nested(TicketResponseSchema),
        required=True,
    )
