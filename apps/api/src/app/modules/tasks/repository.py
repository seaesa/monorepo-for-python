import uuid
from collections.abc import Sequence
from datetime import date, datetime, timedelta

from sqlalchemy import ColumnElement, Date, cast, func, select, tuple_

from app.modules.tasks.models import Task
from app.modules.tasks.schemas import TaskFilter, TaskStatus
from app.shared.repository import BaseRepository
from app.shared.search import matches_every_word


class TaskRepository(BaseRepository[Task]):
    model = Task

    async def list_for_owner(self, owner_id: uuid.UUID, params: TaskFilter) -> Sequence[Task]:
        """One page of the owner's tasks, newest first, using the keyset index.

        Fetches `limit + 1` rows so the service can tell whether another page exists.
        """
        filters: list[ColumnElement[bool]] = [Task.owner_id == owner_id]
        if params.status is not None:
            filters.append(Task.status == params.status)
        if params.q and params.q.strip():
            filters.append(matches_every_word(params.q, Task.title, Task.description))
        after = params.after
        if after is not None:
            filters.append(tuple_(Task.created_at, Task.id) < tuple_(after[0], after[1]))
        return await self.list(
            *filters,
            order_by=[Task.created_at.desc(), Task.id.desc()],
            limit=params.limit + 1,
        )

    async def count_by_status(self, owner_id: uuid.UUID) -> dict[TaskStatus, int]:
        rows = await self.session.execute(
            select(Task.status, func.count()).where(Task.owner_id == owner_id).group_by(Task.status)
        )
        return {TaskStatus(status): count for status, count in rows}

    async def count_overdue(self, owner_id: uuid.UUID, now: datetime) -> int:
        count = await self.session.scalar(
            select(func.count()).where(
                Task.owner_id == owner_id, Task.status != TaskStatus.DONE, Task.due_at < now
            )
        )
        return count or 0

    async def count_created_by_day(
        self, owner_id: uuid.UUID, since: datetime, offset: timedelta
    ) -> dict[date, int]:
        """Days with no task are absent. `offset` from UTC decides where a day starts."""
        day = cast(func.timezone("UTC", Task.created_at) + offset, Date)
        rows = await self.session.execute(
            select(day, func.count())
            .where(Task.owner_id == owner_id, Task.created_at >= since)
            .group_by(day)
        )
        return dict(rows.all())
