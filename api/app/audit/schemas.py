from marshmallow import Schema, fields

__all__ = [
    "AuditLogResponseSchema",
    "AuditListResponseSchema",
]


class AuditLogResponseSchema(Schema):
    id = fields.Integer(required=True)
    user_id = fields.Integer(allow_none=True)
    action = fields.String(required=True)
    entity_type = fields.String(allow_none=True)
    entity_id = fields.Integer(allow_none=True)
    description = fields.String(required=True)
    details = fields.Dict(allow_none=True)
    ip_address = fields.String(allow_none=True)
    user_agent = fields.String(allow_none=True)
    created_at = fields.DateTime(required=True)


class AuditListResponseSchema(Schema):
    status = fields.String(required=True)
    data = fields.List(
        fields.Nested(AuditLogResponseSchema),
        required=True,
    )
    meta = fields.Dict(required=True)
