from aiohttp.web_exceptions import (
    HTTPConflict,
    HTTPForbidden,
    HTTPNotFound,
)
from aiohttp_apispec import docs, request_schema, response_schema

from app.auth.models import AccountRole
from app.categories.schemas import (
    CategoriesResponseSchema,
    CategoryCreateSchema,
    CategoryOkResponseSchema,
    CategoryResponseSchema,
    CategoryUpdateSchema,
)
from app.web.mixins import AuthRequiredView
from app.web.schemas import ErrorResponseSchema
from app.web.utils import json_response

__all__ = [
    "CategoriesView",
    "CategoryView",
]


class CategoriesView(AuthRequiredView):
    @docs(tags=["Categories"], summary="Get categories")
    @response_schema(CategoriesResponseSchema)
    @response_schema(ErrorResponseSchema, code=401)
    async def get(self):
        categories = await self.store.categories.get_all()

        return json_response(
            data=CategoryResponseSchema(many=True).dump(categories)
        )

    @docs(tags=["Categories"], summary="Create category")
    @request_schema(CategoryCreateSchema)
    @response_schema(CategoryOkResponseSchema, code=201)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=409)
    async def post(self):
        if self.request["account"].role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")
        data = self.request["data"]

        try:
            category = await self.store.categories.create(
                name=data["name"],
                description=data.get("description"),
            )
        except ValueError as error:
            raise HTTPConflict(text=str(error)) from error

        await self.store.audit.create(
            request=self.request,
            action="category.created",
            description="Category created",
            entity_type="category",
            entity_id=category.id,
            details={
                "name": category.name,
                "description": category.description,
            },
        )

        return json_response(
            data=CategoryResponseSchema().dump(category),
            http_status=201,
        )


class CategoryView(AuthRequiredView):
    @docs(tags=["Categories"], summary="Get category")
    @response_schema(CategoryOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=404)
    async def get(self):
        category_id = int(self.request.match_info["category_id"])

        category = await self.store.categories.get_by_id(category_id)

        if category is None:
            raise HTTPNotFound(text="Category not found")

        return json_response(data=CategoryResponseSchema().dump(category))

    @docs(tags=["Categories"], summary="Update category")
    @request_schema(CategoryUpdateSchema)
    @response_schema(CategoryOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    @response_schema(ErrorResponseSchema, code=409)
    async def patch(self):
        if self.request["account"].role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")
        category_id = int(self.request.match_info["category_id"])
        data = self.request["data"]

        try:
            old_category = await self.store.categories.get_by_id(category_id)
            if old_category is None:
                raise LookupError

            category = await self.store.categories.update(
                category_id=category_id,
                **data,
            )
        except LookupError:
            raise HTTPNotFound(text="Category not found")
        except ValueError as error:
            raise HTTPConflict(text=str(error)) from error

        changed_fields = [
            field
            for field in ("name", "description")
            if getattr(old_category, field) != getattr(category, field)
        ]

        if changed_fields:
            await self.store.audit.create(
                request=self.request,
                action="category.updated",
                description="Category updated",
                entity_type="category",
                entity_id=category.id,
                details={
                    "changed_fields": changed_fields,
                    "old_values": {
                        field: getattr(old_category, field)
                        for field in changed_fields
                    },
                    "new_values": {
                        field: getattr(category, field)
                        for field in changed_fields
                    },
                },
            )

        return json_response(data=CategoryResponseSchema().dump(category))

    @docs(tags=["Categories"], summary="Delete category")
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    @response_schema(ErrorResponseSchema, code=409)
    async def delete(self):
        if self.request["account"].role != AccountRole.ADMIN:
            raise HTTPForbidden(text="Admin access required")
        category_id = int(self.request.match_info["category_id"])

        try:
            category = await self.store.categories.get_by_id(category_id)
            if category is None:
                raise LookupError

            await self.store.categories.delete(category_id)
        except LookupError:
            raise HTTPNotFound(text="Category not found")
        except ValueError as error:
            raise HTTPConflict(text=str(error))

        await self.store.audit.create(
            request=self.request,
            action="category.deleted",
            description="Category deleted",
            entity_type="category",
            entity_id=category_id,
            details={"name": category.name},
        )

        return json_response(data=None)
