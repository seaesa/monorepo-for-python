"""Reads the emails the API sent and the one-shot tokens inside them."""

import re

from app.core.mail import EmailMessage, OutboxEmailSender

_TOKEN_RE = re.compile(r"token=([A-Za-z0-9._\-]+)")


class Mailbox:
    VERIFY = "/verify-email?token="
    RESET = "/reset-password?token="

    def __init__(self, outbox: OutboxEmailSender) -> None:
        self.outbox = outbox

    @property
    def messages(self) -> list[EmailMessage]:
        return self.outbox.messages

    def clear(self) -> None:
        self.outbox.clear()

    def only(self, link: str) -> EmailMessage:
        """The single email carrying `link`; fails if there are none or several."""
        matches = [message for message in self.messages if link in message.text]
        assert len(matches) == 1, [message.subject for message in self.messages]
        return matches[0]

    def token(self, link: str, *, to: str | None = None) -> str:
        """The token of the latest email carrying `link`, optionally for one recipient."""
        matches = [
            message
            for message in self.messages
            if link in message.text and (to is None or message.to == to)
        ]
        assert matches, [message.subject for message in self.messages]
        return token_in(matches[-1])


def token_in(message: EmailMessage) -> str:
    match = _TOKEN_RE.search(message.text)
    assert match is not None, message.text
    return match.group(1)
