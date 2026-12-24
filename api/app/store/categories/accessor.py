from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.base.base_accessor import BaseAccessor
from app.categories.models import Category

__all__ = ["CategoryAccessor"]


class CategoryAccessor(BaseAccessor):
    async def get_all(self) -> list[Category]:
        async with self.app.database.session() as session:
            result = await session.execute(
                select(Category).order_by(Category.name)
            )

            return list(result.scalars().all())

    async def get_by_id(self, category_id: int) -> Category | None:
        async with self.app.database.session() as session:
            return await session.get(Category, category_id)

    async def create(
        self,
        name: str,
        description: str | None = None,
    ) -> Category:
        async with self.app.database.session() as session:
            category = Category(
                name=name,
                description=description,
            )

            session.add(category)
            try:
                await session.commit()
            except IntegrityError as exc:
                await session.rollback()
                raise ValueError(
                    "Category with this name already exists"
                ) from exc

            await session.refresh(category)

            return category

    async def update(
        self,
        category_id: int,
        name: str | None = None,
        description: str | None = None,
    ) -> Category:
        async with self.app.database.session() as session:
            category = await session.get(Category, category_id)

            if category is None:
                raise LookupError("Category not found")

            if name is not None:
                category.name = name

            if description is not None:
                category.description = description

            try:
                await session.commit()
            except IntegrityError as exc:
                await session.rollback()
                raise ValueError(
                    "Category with this name already exists"
                ) from exc

            await session.refresh(category)

            return category

    async def delete(self, category_id: int) -> None:
        async with self.app.database.session() as session:
            category = await session.get(Category, category_id)

            if category is None:
                raise LookupError("Category not found")

            await session.delete(category)

            try:
                await session.commit()
            except IntegrityError:
                await session.rollback()
                raise ValueError("Cannot delete category with existing tickets")
