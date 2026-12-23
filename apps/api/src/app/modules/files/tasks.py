"""Background tasks. Tasks stay thin: dependencies come from the worker container."""

import structlog
from dishka import AsyncContainer

from app.modules.files.service import FileService
from app.worker import WorkerContainer, broker

logger = structlog.get_logger(__name__)


@broker.task(schedule=[{"cron": "0 * * * *"}])
async def remove_unused_files(container: AsyncContainer = WorkerContainer) -> None:
    """Hourly: deleted files and uploads never confirmed, once they are a day old."""
    async with container() as scope:
        service = await scope.get(FileService)
        removed = await service.remove_unused()
    logger.info("unused_files_removed", count=removed)
