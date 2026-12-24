from aiohttp.web_exceptions import HTTPBadRequest
from aiohttp_apispec import docs, response_schema

from app.audit.schemas import AuditListResponseSchema
from app.web.mixins import AdminRequiredView
from app.web.utils import json_response

__all__ = ["AuditListView"]


class AuditListView(AdminRequiredView):
    @docs(tags=["Audit"], summary="Get audit logs")
    @response_schema(AuditListResponseSchema)
    async def get(self):
        try:
            user_id = self.request.query.get("user_id")
            entity_id = self.request.query.get("entity_id")
            limit = int(self.request.query.get("limit", 20))
            offset = int(self.request.query.get("offset", 0))
        except ValueError as exc:
            raise HTTPBadRequest(
                text="Invalid query parameters"
            ) from exc

        if limit < 1 or limit > 100 or offset < 0:
            raise HTTPBadRequest(
                text="Invalid pagination parameters"
            )

        if user_id is not None:
            try:
                user_id = int(user_id)
            except ValueError as exc:
                raise HTTPBadRequest(
                    text="Invalid user_id"
                ) from exc

        if entity_id is not None:
            try:
                entity_id = int(entity_id)
            except ValueError as exc:
                raise HTTPBadRequest(
                    text="Invalid entity_id"
                ) from exc

        logs, total = await self.store.audit.get_all(
            user_id=user_id,
            action=self.request.query.get("action"),
            entity_type=self.request.query.get("entity_type"),
            entity_id=entity_id,
            limit=limit,
            offset=offset,
        )

        return json_response(
            data=[
                {
                    "id": log.id,
                    "user_id": log.user_id,
                    "action": log.action,
                    "entity_type": log.entity_type,
                    "entity_id": log.entity_id,
                    "description": log.description,
                    "details": log.details,
                    "ip_address": log.ip_address,
                    "user_agent": log.user_agent,
                    "created_at": log.created_at.isoformat(),
                }
                for log in logs
            ],
            meta={
                "total": total,
                "limit": limit,
                "offset": offset,
            },
        )
