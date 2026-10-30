"""Users created through the real HTTP flow, and the APIs they call as themselves."""

from dataclasses import dataclass, replace
from typing import Any

from httpx import AsyncClient

from tests.support.api import AuthApi, NotificationsApi, TodosApi, UsersApi, expect
from tests.support.data import UserData
from tests.support.mailbox import Mailbox


@dataclass(frozen=True)
class Actor:
    """A signed-in user: their data, their current token pair and an HTTP client."""

    user: UserData
    tokens: dict[str, Any]
    http: AsyncClient

    @property
    def access_token(self) -> str:
        return str(self.tokens["accessToken"])

    @property
    def refresh_token(self) -> str:
        return str(self.tokens["refreshToken"])

    @property
    def auth(self) -> AuthApi:
        return AuthApi(self.http, self.access_token)

    @property
    def users(self) -> UsersApi:
        return UsersApi(self.http, self.access_token)

    @property
    def todos(self) -> TodosApi:
        return TodosApi(self.http, self.access_token)

    @property
    def notifications(self) -> NotificationsApi:
        return NotificationsApi(self.http, self.access_token)

    def signed_in_as(self, tokens: dict[str, Any]) -> "Actor":
        """The same user holding another session's tokens."""
        return replace(self, tokens=tokens)


class Accounts:
    """Creates actors the way a real client would: register, then confirm by email."""

    def __init__(self, http: AsyncClient, mailbox: Mailbox) -> None:
        self.http = http
        self.mailbox = mailbox
        self.auth = AuthApi(http)

    async def register(self, user: UserData) -> Actor:
        """A registered user who has **not** confirmed their address yet."""
        tokens = expect(await self.auth.register(user.registration()), 201)
        return Actor(user, tokens, self.http)

    async def sign_up(self, user: UserData) -> Actor:
        """A registered and verified user: business endpoints require a confirmed address."""
        actor = await self.register(user)
        token = self.mailbox.token(Mailbox.VERIFY, to=user.email)
        expect(await self.auth.verify_email(token), 204)
        return actor

    async def login(self, user: UserData, password: str | None = None) -> Actor:
        tokens = expect(await self.auth.login(user.credentials(password)), 200)
        return Actor(user, tokens, self.http)
