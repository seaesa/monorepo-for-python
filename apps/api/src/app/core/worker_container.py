"""Dishka container for code that runs outside FastAPI: the taskiq worker and the CLI.

It holds the API's providers without the FastAPI ones (no request scope from HTTP, no
realtime server). Each task runs in its own REQUEST scope, opened by dishka's taskiq middleware.
"""

from collections.abc import Awaitable, Callable

from dishka import AsyncContainer, make_async_container

from app.core.config import Settings, get_settings
from app.core.ioc import InfrastructureProvider
from app.core.security import TokenEncoder
from app.modules import MODULE_PROVIDERS


def create_worker_container() -> AsyncContainer:
    settings = get_settings()
    return make_async_container(
        InfrastructureProvider(),
        *(provider() for provider in MODULE_PROVIDERS),
        context={Settings: settings, TokenEncoder: TokenEncoder(settings)},
    )


async def with_container[T](work: Callable[[AsyncContainer], Awaitable[T]]) -> T:
    """Run one-off work (a CLI command) with a container that is closed afterwards."""
    container = create_worker_container()
    try:
        return await work(container)
    finally:
        await container.close()
