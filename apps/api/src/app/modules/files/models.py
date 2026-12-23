import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.modules.files.schemas import FileType


class StoredFile(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "stored_files"

    # Null once the owner deleted the file or their account; the row stays until the job has
    # removed the bytes, so nothing is left in the bucket that no row points at.
    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    name: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[FileType] = mapped_column(String(100))
    size: Mapped[int] = mapped_column()
    # Null until the client confirmed the upload.
    uploaded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    @property
    def storage_key(self) -> str:
        return f"files/{self.id}"
