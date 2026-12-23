import uuid
from typing import Annotated

from dishka.integrations.fastapi import DishkaRoute, FromDishka
from fastapi import APIRouter, Path, Query, status

from app.modules.auth.dependencies import CurrentVerifiedUser
from app.modules.tasks.schemas import (
    TaskCreate,
    TaskFilter,
    TaskRead,
    TaskStats,
    TaskStatsParams,
    TaskUpdate,
)
from app.modules.tasks.service import TaskService
from app.shared.schemas import CursorPage

# Path params are camelCase on the wire, like every other field.
TaskId = Annotated[uuid.UUID, Path(alias="taskId")]

router = APIRouter(prefix="/tasks", tags=["tasks"], route_class=DishkaRoute)


@router.get("")
async def list_tasks(
    params: Annotated[TaskFilter, Query()],
    user: CurrentVerifiedUser,
    service: FromDishka[TaskService],
) -> CursorPage[TaskRead]:
    return await service.list(user.id, params)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_task(
    data: TaskCreate, user: CurrentVerifiedUser, service: FromDishka[TaskService]
) -> TaskRead:
    return TaskRead.model_validate(await service.create(user.id, data))


# Before `get_task`: `/{taskId}` would match it otherwise.
@router.get("/stats")
async def get_task_stats(
    params: Annotated[TaskStatsParams, Query()],
    user: CurrentVerifiedUser,
    service: FromDishka[TaskService],
) -> TaskStats:
    return await service.stats(user.id, params.utc_offset)


@router.get("/{taskId}")
async def get_task(
    task_id: TaskId, user: CurrentVerifiedUser, service: FromDishka[TaskService]
) -> TaskRead:
    return TaskRead.model_validate(await service.get(user.id, task_id))


@router.patch("/{taskId}")
async def update_task(
    task_id: TaskId, data: TaskUpdate, user: CurrentVerifiedUser, service: FromDishka[TaskService]
) -> TaskRead:
    return TaskRead.model_validate(await service.update(user.id, task_id, data))


@router.delete("/{taskId}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: TaskId, user: CurrentVerifiedUser, service: FromDishka[TaskService]
) -> None:
    await service.delete(user.id, task_id)
