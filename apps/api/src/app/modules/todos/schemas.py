import uuid
from datetime import datetime
from typing import Annotated

from pydantic import Field, StrictBool

from app.shared.pagination import CursorParams
from app.shared.schemas import NotNull, Schema


class TodoRead(Schema):
    id: uuid.UUID
    title: str
    description: str | None
    completed: bool
    created_at: datetime
    updated_at: datetime


class TodoCreate(Schema):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=5000)


class TodoUpdate(Schema):
    """`title` and `completed` cannot be nulled; `description` can (it clears the value)."""

    title: Annotated[str | None, NotNull] = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    completed: Annotated[StrictBool | None, NotNull] = None  # `0` is not `false`


class TodoFilter(CursorParams):
    completed: bool | None = None
    q: str | None = Field(
        default=None,
        max_length=100,
        description="Words to find in the title or description, in any order, ignoring accents.",
    )
