"""UserService and the users table: verification state, deletion and email uniqueness."""

from collections.abc import AsyncIterator

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app.core.config import Settings
from app.core.database import create_session_factory
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import UserCreate
from app.modules.users.service import UserService
from tests.support.data import JANE


@pytest.fixture
async def session(settings: Settings) -> AsyncIterator[AsyncSession]:
    engine = create_async_engine(str(settings.database_url))
    factory = create_session_factory(engine)
    async with factory() as session:
        yield session
    await engine.dispose()


@pytest.fixture
def users(session: AsyncSession) -> UserService:
    return UserService(session, UserRepository(session))


def _create(user_email: str = JANE.email) -> UserCreate:
    return UserCreate(email=user_email, full_name=JANE.full_name, password=JANE.password)


async def _insert_raw(session: AsyncSession, email: str) -> None:
    await session.execute(
        text(
            "insert into users (id, email, full_name, hashed_password, is_active, token_version)"
            " values (gen_random_uuid(), :email, 'Raw', 'hash', true, 0)"
        ),
        {"email": email},
    )
    await session.commit()


class TestUserService:
    async def test_mark_verified_records_a_timestamp(
        self, users: UserService, session: AsyncSession
    ) -> None:
        user = await users.create(_create())
        assert user.email_verified_at is None

        await users.mark_verified(user)
        await session.refresh(user)

        assert user.email_verified_at is not None

    async def test_delete_removes_the_user(self, users: UserService) -> None:
        user = await users.create(_create())

        await users.delete(user)

        assert await users.get(user.id) is None


class TestUsersTable:
    async def test_email_uniqueness_ignores_case(self, session: AsyncSession) -> None:
        await _insert_raw(session, "Case@Example.com")

        with pytest.raises(IntegrityError):
            await _insert_raw(session, "case@example.com")
