import uuid
from datetime import datetime
from enum import StrEnum

from pydantic import Field, field_validator

from app.shared.schemas import Schema

MAX_FILE_BYTES = 50 * 1024 * 1024


class FileType(StrEnum):
    """What a client may upload. HTML, SVG and scripts could run in a browser, so they stay out."""

    PDF = "application/pdf"
    JPEG = "image/jpeg"
    PNG = "image/png"
    WEBP = "image/webp"
    TEXT = "text/plain"
    CSV = "text/csv"


class FileCreate(Schema):
    name: str = Field(min_length=1, max_length=255)
    content_type: FileType
    size: int = Field(ge=1, le=MAX_FILE_BYTES, strict=True)

    @field_validator("size", mode="before")
    @classmethod
    def _whole_number(cls, value: object) -> object:
        """JSON has one number type, so `5.0` is the integer 5; `"5"` and `true` are not."""
        return int(value) if isinstance(value, float) and value.is_integer() else value


class FileUpload(Schema):
    """PUT the bytes to `upload_url` with exactly these `headers`, then confirm the file."""

    id: uuid.UUID
    upload_url: str
    headers: dict[str, str]


class FileRead(Schema):
    id: uuid.UUID
    name: str
    content_type: FileType
    size: int
    created_at: datetime


class FileDownload(Schema):
    url: str
