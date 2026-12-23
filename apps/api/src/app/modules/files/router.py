import uuid
from typing import Annotated

from dishka.integrations.fastapi import DishkaRoute, FromDishka
from fastapi import APIRouter, Path, status

from app.modules.auth.dependencies import CurrentVerifiedUser
from app.modules.files.schemas import FileCreate, FileDownload, FileRead, FileUpload
from app.modules.files.service import FileService

# Path params are camelCase on the wire, like every other field.
FileId = Annotated[uuid.UUID, Path(alias="fileId")]

router = APIRouter(prefix="/files", tags=["files"], route_class=DishkaRoute)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_file(
    data: FileCreate, user: CurrentVerifiedUser, service: FromDishka[FileService]
) -> FileUpload:
    return await service.create(user.id, data)


@router.post("/{fileId}/confirm")
async def confirm_file(
    file_id: FileId, user: CurrentVerifiedUser, service: FromDishka[FileService]
) -> FileRead:
    return FileRead.model_validate(await service.confirm(user.id, file_id))


@router.get("/{fileId}/download")
async def get_file_download(
    file_id: FileId, user: CurrentVerifiedUser, service: FromDishka[FileService]
) -> FileDownload:
    return FileDownload(url=await service.download_url(user.id, file_id))


@router.delete("/{fileId}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    file_id: FileId, user: CurrentVerifiedUser, service: FromDishka[FileService]
) -> None:
    await service.delete(user.id, file_id)
