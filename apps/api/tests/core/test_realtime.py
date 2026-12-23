"""Realtime delivery over Socket.IO, and why a broken transport never fails a write."""

import asyncio
import socket
import uuid
from collections.abc import AsyncIterator

import pytest
import socketio
import uvicorn
from fastapi import FastAPI
from httpx import AsyncClient

from app.core.config import Settings
from app.core.mail import EmailSender, OutboxEmailSender
from app.core.realtime import SOCKETIO_PATH, RealtimePublisher
from app.main import create_app
from app.modules.tasks.events import TaskChanged
from tests.support.actors import Accounts, Actor
from tests.support.api import expect
from tests.support.data import NEW_PASSWORD, PASSWORD, make_user
from tests.support.mailbox import Mailbox

OWNER = make_user("owner")
STRANGER = make_user("stranger")


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port: int = s.getsockname()[1]
        return port


class LiveServer:
    """A real HTTP + WebSocket server: Socket.IO cannot run over the in-memory ASGI transport."""

    def __init__(self, url: str, accounts: Accounts) -> None:
        self.url = url
        self.accounts = accounts

    async def connect(self, actor_or_token: Actor | str) -> socketio.AsyncSimpleClient:
        token = actor_or_token.access_token if isinstance(actor_or_token, Actor) else actor_or_token
        client = socketio.AsyncSimpleClient()
        await client.connect(
            self.url, socketio_path=SOCKETIO_PATH, auth={"token": token}, transports=["websocket"]
        )
        return client


@pytest.fixture
async def live(settings: Settings) -> AsyncIterator[LiveServer]:
    app = create_app(settings)
    port = _free_port()
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning"))
    task = asyncio.create_task(server.serve())
    while not server.started:  # noqa: ASYNC110 -- uvicorn exposes a flag, not an event
        # ast-grep-ignore: py-test-no-sleep -- uvicorn exposes a started flag, not an event
        await asyncio.sleep(0.02)
    # The server has its own container, so its outbox is not the `outbox` fixture's.
    outbox = await app.state.dishka_container.get(EmailSender)
    assert isinstance(outbox, OutboxEmailSender)
    url = f"http://127.0.0.1:{port}"
    async with AsyncClient(base_url=f"{url}/api/v1") as http:
        yield LiveServer(url, Accounts(http, Mailbox(outbox)))
    server.should_exit = True
    await task


class TestDelivery:
    async def test_task_events_reach_every_owner_device_and_nobody_else(
        self, live: LiveServer
    ) -> None:
        owner = await live.accounts.sign_up(OWNER)
        stranger = await live.accounts.sign_up(STRANGER)
        phone = await live.connect(owner)
        laptop = await live.connect(owner)
        other = await live.connect(stranger)

        try:
            expect(await owner.tasks.create("Realtime"), 201)

            for device in (phone, laptop):
                name, payload = await device.receive(timeout=5)
                assert name == "tasks.changed"
                assert isinstance(payload, dict)
                assert payload["action"] == "created"
                assert payload["task"]["title"] == "Realtime"  # camelCase payload, like HTTP

            with pytest.raises(socketio.exceptions.TimeoutError):
                await other.receive(timeout=0.5)
        finally:
            for device in (phone, laptop, other):
                await device.disconnect()

    async def test_connecting_requires_a_valid_token(self, live: LiveServer) -> None:
        with pytest.raises(socketio.exceptions.ConnectionError):
            await live.connect("invalid")

    async def test_changing_the_password_cuts_off_old_sockets_and_tokens(
        self, live: LiveServer
    ) -> None:
        owner = await live.accounts.sign_up(OWNER)
        stolen = await live.connect(owner)

        try:
            expect(await owner.auth.change_password(PASSWORD, NEW_PASSWORD), 204)
            with pytest.raises(socketio.exceptions.ConnectionError):
                await live.connect(owner.access_token)

            again = await live.accounts.login(OWNER, NEW_PASSWORD)
            expect(await again.tasks.create("Private"), 201)

            with pytest.raises(socketio.exceptions.TimeoutError):
                await stolen.receive(timeout=0.5)
        finally:
            await stolen.disconnect()


class ExplodingServer:
    async def emit(self, *args: object, **kwargs: object) -> None:
        raise RuntimeError("redis is down")


class TestTransportOutage:
    async def test_a_publish_failure_is_swallowed_and_logged(self) -> None:
        publisher = RealtimePublisher(ExplodingServer())  # type: ignore[arg-type]  # pyright: ignore[reportArgumentType] -- a stand-in server that only fails to emit

        await publisher.to_user(uuid.uuid4(), TaskChanged(action="deleted", id=uuid.uuid4()))

    async def test_creating_a_task_survives_a_broken_publisher(
        self, api_app: FastAPI, jane: Actor, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        server = await api_app.state.dishka_container.get(socketio.AsyncServer)
        monkeypatch.setattr(server, "emit", ExplodingServer().emit)

        response = await jane.tasks.create("still saved")

        assert response.status_code == 201
