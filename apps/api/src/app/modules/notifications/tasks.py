"""Background tasks. Tasks stay thin: dependencies come from the worker container."""

import uuid
from typing import Any

from dishka import AsyncContainer

from app.modules.notifications.service import NotificationService
from app.worker import WorkerContainer, broker


@broker.task
async def send_push(
    user_id: str,
    copy: dict[str, dict[str, str]],
    data: dict[str, Any],
    container: AsyncContainer = WorkerContainer,
) -> None:
    """Push to every device of a user. `copy` maps locale → `{title, body}`."""
    async with container() as scope:
        service = await scope.get(NotificationService)
        await service.deliver(uuid.UUID(user_id), copy, data)
