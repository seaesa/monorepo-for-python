import uuid
from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import delete, or_

from app.modules.files.models import StoredFile
from app.shared.repository import BaseRepository


class FileRepository(BaseRepository[StoredFile]):
    model = StoredFile

    async def list_unused(self, created_before: datetime, limit: int) -> Sequence[StoredFile]:
        """Files nobody owns any more, and uploads that were never confirmed."""
        return await self.list(
            StoredFile.created_at < created_before,
            or_(StoredFile.owner_id.is_(None), StoredFile.uploaded_at.is_(None)),
            limit=limit,
        )

    async def delete_all(self, ids: Sequence[uuid.UUID]) -> None:
        await self.session.execute(delete(StoredFile).where(StoredFile.id.in_(ids)))
