"""Email verification: the emailed link confirms the address and unlocks business endpoints."""

from tests.support.actors import Accounts
from tests.support.api import AuthApi, expect
from tests.support.data import JANE, make_user
from tests.support.mailbox import Mailbox, token_in


class TestVerifyEmail:
    async def test_registering_emails_a_link_that_verifies_the_user(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        actor = await accounts.register(JANE)
        message = mailbox.only(Mailbox.VERIFY)
        assert message.to == JANE.email

        response = await auth_api.verify_email(token_in(message))

        assert response.status_code == 204
        assert expect(await actor.users.me(), 200)["emailVerified"] is True

    async def test_a_used_link_is_rejected(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        await accounts.register(JANE)
        token = mailbox.token(Mailbox.VERIFY)
        await auth_api.verify_email(token)

        response = await auth_api.verify_email(token)

        assert response.status_code == 401
        assert response.json()["code"] == "invalid_token"

    async def test_a_second_fresh_link_after_verifying_is_a_conflict(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        await accounts.register(JANE)
        first = mailbox.token(Mailbox.VERIFY)
        mailbox.clear()
        await auth_api.resend_verification(JANE.email)
        second = mailbox.token(Mailbox.VERIFY)
        await auth_api.verify_email(first)

        response = await auth_api.verify_email(second)

        assert response.status_code == 409
        assert response.json()["code"] == "email_already_verified"

    async def test_a_garbage_token_is_rejected(self, auth_api: AuthApi) -> None:
        response = await auth_api.verify_email("not-a-token")

        assert response.status_code == 401
        assert response.json()["code"] == "invalid_token"

    async def test_the_email_follows_the_request_language(
        self, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        await auth_api.register(make_user("vi").registration(), language="vi-VN,vi;q=0.9")

        message = mailbox.only(Mailbox.VERIFY)

        assert "xác nhận" in message.subject.lower()


class TestResendVerification:
    async def test_unknown_email_is_silent(self, auth_api: AuthApi, mailbox: Mailbox) -> None:
        response = await auth_api.resend_verification("ghost@example.com")

        assert response.status_code == 204
        assert mailbox.messages == []

    async def test_sends_a_fresh_link(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        await accounts.register(JANE)
        mailbox.clear()

        response = await auth_api.resend_verification(JANE.email)

        assert response.status_code == 204
        assert mailbox.token(Mailbox.VERIFY, to=JANE.email)


class TestVerificationGate:
    async def test_unverified_user_is_blocked_from_business_endpoints(
        self, accounts: Accounts
    ) -> None:
        actor = await accounts.register(JANE)

        response = await actor.todos.list()

        assert response.status_code == 403
        assert response.json()["code"] == "email_not_verified"

    async def test_unverified_user_can_still_read_their_profile(self, accounts: Accounts) -> None:
        actor = await accounts.register(JANE)

        response = await actor.users.me()

        assert response.status_code == 200
        assert response.json()["emailVerified"] is False

    async def test_verifying_unlocks_business_endpoints(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox
    ) -> None:
        actor = await accounts.register(JANE)

        await auth_api.verify_email(mailbox.token(Mailbox.VERIFY))
        response = await actor.todos.list()

        assert response.status_code == 200
        assert response.json()["items"] == []
