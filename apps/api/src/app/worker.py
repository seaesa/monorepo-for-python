"""Background tasks on taskiq: Redis Streams in dev and production, in-process in tests.

Run with `pnpm --filter api worker`; a new `tasks.py` is added to that command. The worker
acks a message only after the task ran (`--ack-type when_executed`), so a crashed worker's
messages go to another one after the stream's idle timeout.
"""

from dishka import AsyncContainer
from taskiq import AsyncBroker, InMemoryBroker, TaskiqDepends, TaskiqEvents, TaskiqState
from taskiq_redis import RedisStreamBroker

from app.core.config import get_settings
from app.core.worker_container import create_worker_container

settings = get_settings()

# Tests run each task inline, inside the request that queued it; tests/conftest.py starts it.
broker: AsyncBroker = (
    InMemoryBroker(await_inplace=True)
    if settings.environment == "test"
    else RedisStreamBroker(settings.task_broker_url)
)


@broker.on_event(TaskiqEvents.WORKER_STARTUP)
async def _open_container(state: TaskiqState) -> None:
    """One container per worker process: tasks share its engine and Redis pools."""
    state.container = create_worker_container()


@broker.on_event(TaskiqEvents.WORKER_SHUTDOWN)
async def _close_container(state: TaskiqState) -> None:
    await state.container.close()


def _container(state: TaskiqState = TaskiqDepends()) -> AsyncContainer:  # pyright: ignore[reportCallInDefaultInitializer] -- taskiq injects dependencies through defaults
    container: AsyncContainer = state.container
    return container


# A task takes `container: AsyncContainer = WorkerContainer` and opens a scope per run.
WorkerContainer: AsyncContainer = TaskiqDepends(_container)
