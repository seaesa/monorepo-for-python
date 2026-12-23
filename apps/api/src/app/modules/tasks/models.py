import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, Text, desc
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.modules.tasks.schemas import TaskStatus


class Task(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "tasks"
    __table_args__ = (
        # Keyset pagination: `where owner_id = :id order by created_at desc, id desc`.
        Index("ix_tasks_owner_created_at_id", "owner_id", desc("created_at"), desc("id")),  # pyright: ignore[reportUnknownArgumentType] -- SQLAlchemy types `desc()` of a name loosely
    )

    # Cross-module reference by id only — no ORM relationship to `users`.
    # Indexed through `ix_tasks_owner_created_at_id`, which starts with this column.
    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[TaskStatus] = mapped_column(
        String(32), default=TaskStatus.TODO, server_default=TaskStatus.TODO.value
    )
    due_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
