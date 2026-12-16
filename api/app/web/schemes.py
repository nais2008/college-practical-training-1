from typing import Generic, TypeVar

from pydantic import BaseModel

__all__ = ["OkResponseSchema"]

T = TypeVar("T")


class OkResponseSchema(BaseModel, Generic[T]):
    status: str
    data: T
