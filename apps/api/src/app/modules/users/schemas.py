import uuid
from datetime import datetime
from typing import Annotated

from pydantic import EmailStr, Field

from app.shared.permissions import Permission, Role
from app.shared.schemas import NotNull, Schema


class UserRead(Schema):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    is_active: bool
    email_verified: bool
    role: Role
    permissions: list[Permission]
    created_at: datetime


class UserCreate(Schema):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class UserUpdate(Schema):
    full_name: Annotated[str | None, NotNull] = Field(default=None, min_length=1, max_length=255)
