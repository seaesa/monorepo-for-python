"""Background tasks. Tasks stay thin: dependencies come from the worker container."""

import uuid
from typing import Any

import httpx
import stamina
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
        async for attempt in stamina.retry_context(on=httpx.HTTPError, attempts=5):
            with attempt:
                await service.deliver(uuid.UUID(user_id), copy, data)
