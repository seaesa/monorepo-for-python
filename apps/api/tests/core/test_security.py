"""Password hashing must not block the event loop."""

import threading

import pytest

from app.core import security
from tests.support.actors import Accounts
from tests.support.api import AuthApi
from tests.support.data import make_user

USER = make_user("thread")


class TestPasswordHashing:
    async def test_login_verifies_the_password_off_the_event_loop_thread(
        self, accounts: Accounts, auth_api: AuthApi, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        """argon2 takes ~100 ms of CPU: on the loop it would serialise every request."""
        await accounts.sign_up(USER)
        threads: list[str] = []
        original = security._password_hash.verify

        def record(password: str, hashed: str) -> bool:
            threads.append(threading.current_thread().name)
            return original(password, hashed)

        monkeypatch.setattr(security._password_hash, "verify", record)

        response = await auth_api.login(USER.credentials())

        assert response.status_code == 200
        assert threads, "the password was never verified"
        assert threads[0] != threading.main_thread().name
