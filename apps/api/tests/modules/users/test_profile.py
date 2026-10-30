"""The signed-in user's own profile: reading, editing and deleting it."""

from httpx import AsyncClient

from tests.support.actors import Accounts, Actor
from tests.support.api import AuthApi, UsersApi
from tests.support.data import JANE, PASSWORD


class TestReadProfile:
    async def test_requires_a_signed_in_user(self, client: AsyncClient) -> None:
        response = await UsersApi(client).me()

        assert response.status_code == 401
        body = response.json()
        assert body["code"] == "unauthorized"
        assert body["message"] == "Not authenticated"
        assert body["details"] is None
        assert body["requestId"] == response.headers["X-Request-ID"]

    async def test_a_new_user_is_not_verified(self, accounts: Accounts) -> None:
        actor = await accounts.register(JANE)

        response = await actor.users.me()

        assert response.json()["emailVerified"] is False


class TestUpdateProfile:
    async def test_null_full_name_is_a_validation_error(self, jane: Actor) -> None:
        response = await jane.users.update_me({"fullName": None})

        assert response.status_code == 422
        details = response.json()["details"]
        assert details[0]["field"] == "fullName"
        assert details[0]["code"] == "null_not_allowed"


class TestDeleteAccount:
    async def test_wrong_password_is_rejected(self, jane: Actor) -> None:
        response = await jane.users.delete_me("not-my-password")

        assert response.status_code == 401
        assert response.json()["code"] == "invalid_credentials"

    async def test_deleted_account_can_no_longer_sign_in(
        self, jane: Actor, auth_api: AuthApi
    ) -> None:
        response = await jane.users.delete_me(PASSWORD)

        assert response.status_code == 204
        assert (await auth_api.login(JANE.credentials())).status_code == 401
