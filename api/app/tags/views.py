from aiohttp.web_exceptions import HTTPForbidden, HTTPNotFound
from aiohttp_apispec import docs, request_schema, response_schema

from app.auth.models import AccountRole
from app.tags.schemas import (
    TagCreateSchema,
    TagOkResponseSchema,
    TagResponseSchema,
    TagsResponseSchema,
    TagUpdateSchema,
)
from app.web.mixins import AuthRequiredView
from app.web.schemas import ErrorResponseSchema
from app.web.utils import json_response

__all__ = [
    "TagView",
    "TagsView",
]


class TagsView(AuthRequiredView):
    @docs(tags=["Tags"], summary="Get tags")
    @response_schema(TagsResponseSchema)
    @response_schema(ErrorResponseSchema, code=401)
    async def get(self):
        tags = await self.store.tags.get_all()

        return json_response(data=TagResponseSchema(many=True).dump(tags))

    @docs(tags=["Tags"], summary="Create tag")
    @request_schema(TagCreateSchema)
    @response_schema(TagOkResponseSchema, code=201)
    @response_schema(ErrorResponseSchema, code=400)
    async def post(self):
        if self.request["account"].role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")
        data = self.request["data"]
        tag = await self.store.tags.get_or_create(data["name"])

        return json_response(
            data=TagResponseSchema().dump(tag),
            http_status=201,
        )


class TagView(AuthRequiredView):
    @docs(tags=["Tags"], summary="Get tag")
    @response_schema(TagOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=404)
    async def get(self):
        tag_id = int(self.request.match_info["tag_id"])
        tag = await self.store.tags.get_by_id(tag_id)

        if tag is None:
            raise HTTPNotFound(text="Tag not found")

        return json_response(data=TagResponseSchema().dump(tag))

    @docs(tags=["Tags"], summary="Update tag")
    @request_schema(TagUpdateSchema)
    @response_schema(TagOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=404)
    async def patch(self):
        if self.request["account"].role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")
        tag_id = int(self.request.match_info["tag_id"])
        data = self.request["data"]

        try:
            tag = await self.store.tags.update(
                tag_id=tag_id,
                name=data["name"],
            )
        except LookupError:
            raise HTTPNotFound(text="Tag not found")

        return json_response(data=TagResponseSchema().dump(tag))

    @docs(tags=["Tags"], summary="Delete tag")
    @response_schema(ErrorResponseSchema, code=404)
    async def delete(self):
        if self.request["account"].role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")
        tag_id = int(self.request.match_info["tag_id"])

        try:
            await self.store.tags.delete(tag_id)
        except LookupError:
            raise HTTPNotFound(text="Tag not found")

        return json_response(data=None)
