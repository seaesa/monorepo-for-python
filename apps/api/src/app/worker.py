"""Background tasks on taskiq: Redis Streams in dev and production, in-process in tests.

Run with `pnpm --filter api worker`; a new `tasks.py` is added to that command. The worker
acks a message only after the task ran (`--ack-type when_executed`), so a crashed worker's
messages go to another one after the stream's idle timeout.

`pnpm --filter api scheduler` queues the tasks that carry a `schedule`: run exactly one.
"""

from dishka import AsyncContainer
from taskiq import (
    AsyncBroker,
    InMemoryBroker,
    TaskiqDepends,
    TaskiqEvents,
    TaskiqScheduler,
    TaskiqState,
)
from taskiq.schedule_sources import LabelScheduleSource
from taskiq_redis import RedisStreamBroker

from app.core.config import get_settings
from app.core.worker_container import create_worker_container

# Redis keeps acknowledged messages until the stream is trimmed. Far above any normal backlog,
# because trimming would also drop messages still waiting.
STREAM_MAX_LENGTH = 50_000

settings = get_settings()

# Tests run each task inline, inside the request that queued it; tests/conftest.py starts it.
broker: AsyncBroker = (
    InMemoryBroker(await_inplace=True)
    if settings.environment == "test"
    else RedisStreamBroker(
        settings.task_broker_url,
        maxlen=STREAM_MAX_LENGTH,
        # Without a timeout, a worker killed while taking over a crashed one's messages would
        # keep the others from ever doing it.
        unacknowledged_lock_timeout=60,
    )
)

scheduler = TaskiqScheduler(broker, sources=[LabelScheduleSource(broker)])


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
