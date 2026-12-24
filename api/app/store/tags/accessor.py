import re

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError

from app.base.base_accessor import BaseAccessor
from app.tags.models import Tag

__all__ = ["TagAccessor"]


TAG_PATTERN = re.compile(r"^[a-z][a-z0-9]*$")


class TagAccessor(BaseAccessor):
    @staticmethod
    def validate_name(name: str) -> None:
        if not TAG_PATTERN.fullmatch(name):
            raise ValueError(
                "Tag name must contain only lowercase English letters "
                "and digits"
            )

    async def get_all(self) -> list[Tag]:
        async with self.app.database.session() as session:
            result = await session.execute(select(Tag).order_by(Tag.name))

            return list(result.scalars().all())

    async def get_by_id(self, tag_id: int) -> Tag | None:
        async with self.app.database.session() as session:
            return await session.get(Tag, tag_id)

    async def create(self, name: str) -> Tag:
        self.validate_name(name)

        async with self.app.database.session() as session:
            tag = Tag(name=name)
            session.add(tag)

            try:
                await session.commit()
            except IntegrityError as exc:
                await session.rollback()
                raise ValueError("Tag with this name already exists") from exc

            await session.refresh(tag)

            return tag

    async def get_or_create(self, name: str) -> Tag:
        self.validate_name(name)

        async with self.app.database.session() as session:
            statement = (
                insert(Tag)
                .values(name=name)
                .on_conflict_do_nothing(
                    index_elements=[Tag.name],
                )
            )

            await session.execute(statement)
            await session.commit()

            result = await session.execute(select(Tag).where(Tag.name == name))

            return result.scalar_one()

    async def get_or_create_many(self, names: list[str]) -> list[Tag]:
        names = list(dict.fromkeys(names))

        for name in names:
            self.validate_name(name)

        if not names:
            return []

        async with self.app.database.session() as session:
            statement = (
                insert(Tag)
                .values([{"name": name} for name in names])
                .on_conflict_do_nothing(
                    index_elements=[Tag.name],
                )
            )

            await session.execute(statement)
            await session.commit()

            result = await session.execute(
                select(Tag).where(Tag.name.in_(names)).order_by(Tag.name)
            )

            return list(result.scalars().all())

    async def update(
        self,
        tag_id: int,
        name: str,
    ) -> Tag:
        self.validate_name(name)

        async with self.app.database.session() as session:
            tag = await session.get(Tag, tag_id)

            if tag is None:
                raise LookupError("Tag not found")

            tag.name = name

            try:
                await session.commit()
            except IntegrityError as exc:
                await session.rollback()
                raise ValueError("Tag with this name already exists") from exc

            await session.refresh(tag)

            return tag

    async def delete(self, tag_id: int) -> None:
        async with self.app.database.session() as session:
            tag = await session.get(Tag, tag_id)

            if tag is None:
                raise LookupError("Tag not found")

            await session.delete(tag)
            await session.commit()
