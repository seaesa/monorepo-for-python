"""Transactional email goes through a pluggable sender, so dev, tests and prod differ by config."""

from collections.abc import Callable
from typing import get_args

import pytest
from dishka import AsyncContainer

from app.core.config import get_settings
from app.core.mail import (
    ConsoleEmailSender,
    EmailMessage,
    EmailSender,
    OutboxEmailSender,
    RenderedEmail,
    SmtpEmailSender,
    create_email_sender,
)
from app.modules.auth import templates
from app.shared.locale import Locale

MESSAGE = EmailMessage(to="jane@example.com", subject="Verify your email", text="click here")


class TestSenders:
    async def test_outbox_collects_and_clears_messages(self) -> None:
        sender = OutboxEmailSender()

        await sender.send(MESSAGE)

        assert sender.messages == [MESSAGE]
        sender.clear()
        assert sender.messages == []

    async def test_console_sender_accepts_a_message(self) -> None:
        await ConsoleEmailSender().send(MESSAGE)

    async def test_the_container_shares_one_sender(self, container: AsyncContainer) -> None:
        assert await container.get(EmailSender) is await container.get(EmailSender)


class TestSenderFactory:
    @pytest.mark.parametrize(
        ("backend", "expected"),
        [
            ("console", ConsoleEmailSender),
            ("smtp", SmtpEmailSender),
            ("outbox", OutboxEmailSender),
        ],
    )
    def test_backend_setting_picks_the_sender(self, backend: str, expected: type) -> None:
        settings = get_settings().model_copy(
            update={"email_backend": backend, "smtp_host": "localhost", "smtp_port": 1025}
        )

        assert isinstance(create_email_sender(settings), expected)


LOCALES = get_args(Locale)
EMAILS = (templates.verification_email, templates.reset_password_email)


class TestTransactionalEmails:
    @pytest.mark.parametrize("locale", LOCALES)
    @pytest.mark.parametrize("build", EMAILS)
    def test_every_email_renders_in_every_locale(
        self, build: Callable[[str, Locale, str], RenderedEmail], locale: Locale
    ) -> None:
        email = build("tok-123", locale, "https://app.test")

        assert email.subject
        assert "https://app.test/" in email.text
        assert "tok-123" in email.text
        assert f'lang="{locale}"' in email.html
        assert 'href="https://app.test/' in email.html

    def test_values_are_escaped_in_html_but_not_in_text(self) -> None:
        email = templates.verification_email("<b>&</b>", "en", "https://app.test")

        assert "&lt;b&gt;&amp;&lt;/b&gt;" in email.html
        assert "<b>&</b>" not in email.html
        assert "<b>&</b>" in email.text
