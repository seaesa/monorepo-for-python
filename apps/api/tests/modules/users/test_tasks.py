"""Verification and reset emails travel through the task queue, never inline in the request."""

from typing import Any

import pytest

from app.core.mail import EmailMessage, OutboxEmailSender
from app.modules.users.tasks import send_email
from tests.support.actors import Accounts
from tests.support.api import AuthApi
from tests.support.data import JANE
from tests.support.mailbox import Mailbox


@pytest.fixture
def dispatched(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    """Recipients of every queued email; the test broker runs each task inside the request."""
    recipients: list[str] = []
    queue = send_email.kiq

    async def record(to: str, *args: Any, **kwargs: Any) -> Any:
        recipients.append(to)
        return await queue(to, *args, **kwargs)

    monkeypatch.setattr(send_email, "kiq", record)
    return recipients


class TestSendEmailTask:
    async def test_a_failed_delivery_is_retried(
        self, monkeypatch: pytest.MonkeyPatch, mailbox: Mailbox
    ) -> None:
        deliver = OutboxEmailSender.send
        calls: list[EmailMessage] = []

        async def flaky(self: OutboxEmailSender, message: EmailMessage) -> None:
            calls.append(message)
            if len(calls) == 1:
                raise ConnectionRefusedError
            await deliver(self, message)

        monkeypatch.setattr(OutboxEmailSender, "send", flaky)

        await send_email.kiq(JANE.email, "Subject", "Body")

        assert len(calls) == 2
        assert [message.to for message in mailbox.messages] == [JANE.email]


class TestEmailDispatch:
    async def test_register_dispatches_one_verification_email(
        self, auth_api: AuthApi, mailbox: Mailbox, dispatched: list[str]
    ) -> None:
        response = await auth_api.register(JANE.registration())

        assert response.status_code == 201
        assert dispatched == [JANE.email]
        assert [message.to for message in mailbox.messages] == [JANE.email]
        assert Mailbox.VERIFY in mailbox.messages[0].text

    async def test_forgot_password_dispatches_one_reset_email(
        self, accounts: Accounts, auth_api: AuthApi, mailbox: Mailbox, dispatched: list[str]
    ) -> None:
        await accounts.sign_up(JANE)
        mailbox.clear()
        dispatched.clear()

        response = await auth_api.forgot_password(JANE.email)

        assert response.status_code == 204
        assert dispatched == [JANE.email]
        assert [message.to for message in mailbox.messages] == [JANE.email]
        assert Mailbox.RESET in mailbox.messages[0].text
