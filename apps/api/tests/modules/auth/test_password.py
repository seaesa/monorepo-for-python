"""Passwords: forgot/reset by email and change while signed in, each revoking old sessions."""

from tests.support.actors import Accounts, Actor
from tests.support.api import AuthApi
from tests.support.data import JANE, NEW_PASSWORD, PASSWORD
from tests.support.mailbox import Mailbox


class TestForgotPassword:
    async def test_unknown_email_is_silent(self, auth_api: AuthApi, mailbox: Mailbox) -> None:
        response = await auth_api.forgot_password("ghost@example.com")

        assert response.status_code == 204
        assert mailbox.messages == []


class TestResetPassword:
    async def _reset_link(self, auth_api: AuthApi, mailbox: Mailbox) -> str:
        mailbox.clear()
        await auth_api.forgot_password(JANE.email)
        return mailbox.token(Mailbox.RESET)

    async def test_reset_changes_the_password_and_revokes_old_sessions(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        actor = await accounts.register(JANE)
        token = await self._reset_link(auth_api, mailbox)

        response = await auth_api.reset_password(token, NEW_PASSWORD)

        assert response.status_code == 204
        assert (await auth_api.login(JANE.credentials())).status_code == 401
        assert (await auth_api.login(JANE.credentials(NEW_PASSWORD))).status_code == 200
        assert (await actor.users.me()).status_code == 401
        assert (await auth_api.refresh(actor.refresh_token)).status_code == 401

    async def test_a_reset_link_is_single_use(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        await accounts.register(JANE)
        token = await self._reset_link(auth_api, mailbox)
        await auth_api.reset_password(token, NEW_PASSWORD)

        response = await auth_api.reset_password(token, "another-secret-789")

        assert response.status_code == 401
        assert response.json()["code"] == "invalid_token"


class TestChangePassword:
    async def test_wrong_current_password_is_rejected(self, jane: Actor) -> None:
        response = await jane.auth.change_password("not-my-password", NEW_PASSWORD)

        assert response.status_code == 401
        assert response.json()["code"] == "invalid_credentials"

    async def test_new_password_is_the_one_that_signs_in(
        self, jane: Actor, auth_api: AuthApi
    ) -> None:
        response = await jane.auth.change_password(PASSWORD, NEW_PASSWORD)

        assert response.status_code == 204
        assert (await auth_api.login(JANE.credentials(NEW_PASSWORD))).status_code == 200
