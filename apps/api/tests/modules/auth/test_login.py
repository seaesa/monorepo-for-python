"""Login: credentials are checked, and guessing is rate limited per email."""

from tests.support.actors import Accounts
from tests.support.api import AuthApi
from tests.support.data import BOB, JANE

LOGIN_ATTEMPTS_PER_WINDOW = 5


class TestLogin:
    async def test_wrong_password_is_rejected(self, auth_api: AuthApi, accounts: Accounts) -> None:
        await accounts.register(JANE)

        response = await auth_api.login(JANE.credentials("nope"))

        assert response.status_code == 401
        assert response.json()["code"] == "invalid_credentials"


class TestLoginRateLimit:
    async def test_attempt_over_the_limit_is_rejected(self, auth_api: AuthApi) -> None:
        for _ in range(LOGIN_ATTEMPTS_PER_WINDOW):
            assert (await auth_api.login(JANE.credentials("wrong-password"))).status_code == 401

        response = await auth_api.login(JANE.credentials("wrong-password"))

        assert response.status_code == 429
        assert response.json()["code"] == "rate_limited"
        assert int(response.headers["Retry-After"]) > 0

    async def test_limit_is_counted_per_email(self, auth_api: AuthApi) -> None:
        for _ in range(LOGIN_ATTEMPTS_PER_WINDOW):
            await auth_api.login(JANE.credentials("nope"))

        response = await auth_api.login(BOB.credentials("nope"))

        assert response.status_code == 401
