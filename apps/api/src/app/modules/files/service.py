import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError
from app.core.storage import ObjectStorage
from app.modules.files.models import StoredFile
from app.modules.files.repository import FileRepository
from app.modules.files.schemas import FileCreate, FileUpload
from app.shared.schemas import ErrorCode

# Long past the life of an upload link, so no upload can arrive after its row is gone.
UNUSED_AFTER = timedelta(days=1)
REMOVE_BATCH = 100


def _not_uploaded() -> ConflictError:
    return ConflictError("The file has not been uploaded", code=ErrorCode.FILE_NOT_UPLOADED)


class FileService:
    def __init__(
        self, session: AsyncSession, files: FileRepository, storage: ObjectStorage
    ) -> None:
        self.session = session
        self.files = files
        self.storage = storage

    async def _get_owned(self, owner_id: uuid.UUID, file_id: uuid.UUID) -> StoredFile:
        file = await self.files.get(file_id)
        if file is None or file.owner_id != owner_id:
            raise NotFoundError("File not found")
        return file

    async def create(self, owner_id: uuid.UUID, data: FileCreate) -> FileUpload:
        file = await self.files.create(owner_id=owner_id, **data.model_dump())
        await self.session.commit()
        url, headers = await self.storage.upload_url(file.storage_key, file.content_type, file.size)
        return FileUpload(id=file.id, upload_url=url, headers=headers)

    async def confirm(self, owner_id: uuid.UUID, file_id: uuid.UUID) -> StoredFile:
        file = await self._get_owned(owner_id, file_id)
        if file.uploaded_at is None:
            if await self.storage.size_of(file.storage_key) != file.size:
                raise _not_uploaded()
            file = await self.files.update(file, uploaded_at=datetime.now(UTC))
            await self.session.commit()
        return file

    async def download_url(self, owner_id: uuid.UUID, file_id: uuid.UUID) -> str:
        file = await self._get_owned(owner_id, file_id)
        if file.uploaded_at is None:
            raise _not_uploaded()
        return await self.storage.download_url(file.storage_key, file.name)

    async def delete(self, owner_id: uuid.UUID, file_id: uuid.UUID) -> None:
        """Out of reach at once; `remove_unused` removes the bytes later."""
        await self.files.update(await self._get_owned(owner_id, file_id), owner_id=None)
        await self.session.commit()

    async def remove_unused(self, now: datetime | None = None) -> int:
        """Objects first, then rows: a failure half-way leaves rows for the next run to retry."""
        before = (now or datetime.now(UTC)) - UNUSED_AFTER
        removed = 0
        while files := await self.files.list_unused(before, REMOVE_BATCH):
            for file in files:
                await self.storage.remove(file.storage_key)
            await self.files.delete_all([file.id for file in files])
            await self.session.commit()
            removed += len(files)
        return removed
