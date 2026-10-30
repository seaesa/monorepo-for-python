"""Login: credentials are checked, and guessing is rate limited per email and per client IP."""

from tests.support.actors import Accounts
from tests.support.api import AuthApi
from tests.support.data import BOB, JANE, make_user

LOGIN_ATTEMPTS_PER_WINDOW = 5
LOGIN_ATTEMPTS_PER_IP = 50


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

    async def test_one_client_cannot_spread_guesses_over_many_emails(
        self, auth_api: AuthApi
    ) -> None:
        for attempt in range(LOGIN_ATTEMPTS_PER_IP):
            response = await auth_api.login(make_user(f"guess{attempt}").credentials("nope"))
            assert response.status_code == 401

        response = await auth_api.login(make_user("one-more").credentials("nope"))

        assert response.status_code == 429
