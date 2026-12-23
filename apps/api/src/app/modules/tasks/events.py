import uuid
from typing import ClassVar, Literal

from app.core.realtime import Event
from app.modules.tasks.schemas import TaskRead


class TaskChanged(Event):
    """Sent to the owner (all their devices) after any task write."""

    event_name: ClassVar[str] = "tasks.changed"

    action: Literal["created", "updated", "deleted"]
    id: uuid.UUID
    task: TaskRead | None = None
