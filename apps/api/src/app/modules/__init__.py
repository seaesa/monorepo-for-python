"""Module registry.

Adding a module = create `app/modules/<name>/` (models, schemas, repository,
service, provider, router, tasks, events) and register it below. A `tasks.py` is
also added to the worker command in `apps/api/package.json` (and to
`scheduler` when it holds a scheduled task).
"""

from fastapi import APIRouter

from app.core.realtime import Event
from app.modules.auth.provider import AuthProvider
from app.modules.auth.router import accounts_router
from app.modules.auth.router import router as auth_router
from app.modules.files.provider import FilesProvider
from app.modules.files.router import router as files_router
from app.modules.health.router import router as health_router
from app.modules.notifications.provider import NotificationsProvider
from app.modules.notifications.router import router as notifications_router
from app.modules.tasks.events import TaskChanged
from app.modules.tasks.provider import TasksProvider
from app.modules.tasks.router import router as tasks_router
from app.modules.users.provider import UsersProvider
from app.modules.users.router import router as users_router

MODULE_PROVIDERS = [
    UsersProvider,
    AuthProvider,
    NotificationsProvider,
    TasksProvider,
    FilesProvider,
]

MODULE_ROUTERS: list[APIRouter] = [
    health_router,
    auth_router,
    users_router,
    accounts_router,
    notifications_router,
    tasks_router,
    files_router,
]

# Socket.IO payloads, exported to OpenAPI so the frontend gets typed events.
REALTIME_EVENTS: list[type[Event]] = [TaskChanged]
