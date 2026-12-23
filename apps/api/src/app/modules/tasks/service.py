import uuid
from datetime import UTC, datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.core.realtime import RealtimePublisher
from app.modules.tasks.events import TaskChanged
from app.modules.tasks.models import Task
from app.modules.tasks.repository import TaskRepository
from app.modules.tasks.schemas import (
    STATS_DAYS,
    DayCount,
    TaskCreate,
    TaskFilter,
    TaskRead,
    TaskStats,
    TaskStatus,
    TaskStatusCounts,
    TaskUpdate,
)
from app.shared.pagination import encode_cursor
from app.shared.schemas import CursorPage


class TaskService:
    def __init__(
        self, session: AsyncSession, tasks: TaskRepository, realtime: RealtimePublisher
    ) -> None:
        self.session = session
        self.tasks = tasks
        self.realtime = realtime

    async def _get_owned(self, owner_id: uuid.UUID, task_id: uuid.UUID) -> Task:
        task = await self.tasks.get(task_id)
        if task is None or task.owner_id != owner_id:
            raise NotFoundError("Task not found")
        return task

    async def list(self, owner_id: uuid.UUID, params: TaskFilter) -> CursorPage[TaskRead]:
        rows = await self.tasks.list_for_owner(owner_id, params)
        return CursorPage[TaskRead].create(
            [TaskRead.model_validate(task) for task in rows],
            params.limit,
            lambda task: encode_cursor(task.created_at, task.id),
        )

    async def stats(self, owner_id: uuid.UUID, utc_offset: int) -> TaskStats:
        """The figures of the overview, over the owner's tasks."""
        offset = timedelta(minutes=utc_offset)
        now = datetime.now(UTC)
        midnight = now.astimezone(timezone(offset)).replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        first_day = midnight - timedelta(days=STATS_DAYS - 1)
        by_status = await self.tasks.count_by_status(owner_id)
        created = await self.tasks.count_created_by_day(owner_id, first_day, offset)
        days = [first_day.date() + timedelta(days=index) for index in range(STATS_DAYS)]
        return TaskStats(
            by_status=TaskStatusCounts.model_validate(
                {status: by_status.get(status, 0) for status in TaskStatus}
            ),
            overdue=await self.tasks.count_overdue(owner_id, now),
            created_by_day=[DayCount(date=day, count=created.get(day, 0)) for day in days],
        )

    async def get(self, owner_id: uuid.UUID, task_id: uuid.UUID) -> Task:
        return await self._get_owned(owner_id, task_id)

    async def create(self, owner_id: uuid.UUID, data: TaskCreate) -> Task:
        task = await self.tasks.create(owner_id=owner_id, **data.model_dump())
        await self.session.commit()
        await self.realtime.to_user(
            owner_id, TaskChanged(action="created", id=task.id, task=TaskRead.model_validate(task))
        )
        return task

    async def update(self, owner_id: uuid.UUID, task_id: uuid.UUID, data: TaskUpdate) -> Task:
        task = await self._get_owned(owner_id, task_id)
        task = await self.tasks.update(task, **data.model_dump(exclude_unset=True))
        await self.session.commit()
        await self.realtime.to_user(
            owner_id, TaskChanged(action="updated", id=task.id, task=TaskRead.model_validate(task))
        )
        return task

    async def delete(self, owner_id: uuid.UUID, task_id: uuid.UUID) -> None:
        await self.tasks.delete(await self._get_owned(owner_id, task_id))
        await self.session.commit()
        await self.realtime.to_user(owner_id, TaskChanged(action="deleted", id=task_id))
