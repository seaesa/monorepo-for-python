import uuid
from datetime import date, datetime
from enum import StrEnum
from typing import Annotated

from pydantic import Field

from app.shared.pagination import CursorParams
from app.shared.schemas import Instant, NotNull, Schema

# Days counted by `GET /tasks/stats`: this week and the one before it.
STATS_DAYS = 14


class TaskStatus(StrEnum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    DONE = "DONE"


class TaskRead(Schema):
    id: uuid.UUID
    title: str
    description: str | None
    status: TaskStatus
    due_at: datetime | None
    created_at: datetime
    updated_at: datetime


class TaskCreate(Schema):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    status: TaskStatus = TaskStatus.TODO
    due_at: Instant | None = None


class TaskUpdate(Schema):
    """`title` and `status` cannot be nulled; `description` and `due_at` can (it clears them)."""

    title: Annotated[str | None, NotNull] = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    status: Annotated[TaskStatus | None, NotNull] = None
    due_at: Instant | None = None


class TaskFilter(CursorParams):
    status: TaskStatus | None = None
    q: str | None = Field(
        default=None,
        max_length=100,
        description="Words to find in the title or description, in any order, ignoring accents.",
    )


class TaskStatsParams(Schema):
    utc_offset: int = Field(
        default=0,
        ge=-720,
        le=840,
        description="Minutes east of UTC, so that a day is the caller's day.",
    )


class TaskStatusCounts(Schema):
    """Keys are the `TaskStatus` values themselves."""

    todo: int = Field(alias="TODO")
    in_progress: int = Field(alias="IN_PROGRESS")
    done: int = Field(alias="DONE")


class DayCount(Schema):
    date: date
    count: int


class TaskStats(Schema):
    by_status: TaskStatusCounts
    overdue: int = Field(description="Past their due time and not done.")
    created_by_day: list[DayCount] = Field(
        description=f"The last {STATS_DAYS} days, oldest first, today last."
    )
