"""Realtime: Socket.IO server + Redis pub/sub.

- Clients connect to `/ws/socket.io` with `auth: { token: <access token> }`; each socket joins
  the room `user:<id>`, so an event reaches every device of that user.
- The Redis client manager fans emits out to all API instances.
- Payloads are `Event` schemas; they are added to OpenAPI (`RealtimeEvents`) so the frontend
  gets typed events from codegen.
"""

import uuid
from collections.abc import Awaitable, Callable
from typing import ClassVar

import socketio
import structlog

from app.core.config import Settings
from app.core.exceptions import UnauthorizedError
from app.shared.schemas import Schema

SOCKETIO_PATH = "/ws/socket.io"

logger = structlog.get_logger(__name__)

# Resolves an access token to its user id, or raises `UnauthorizedError` (expired, revoked,
# disabled). Supplied by `create_app`, since core cannot import the auth module.
Authenticate = Callable[[str], Awaitable[uuid.UUID]]


class Event(Schema):
    """Base for realtime payloads. Subclasses set `event_name` ("<module>.<what>")."""

    event_name: ClassVar[str]


class RealtimePublisher:
    """Injected into services to push events to a user's connected devices."""

    def __init__(self, server: socketio.AsyncServer) -> None:
        self._server = server

    async def to_user(self, user_id: uuid.UUID, event: Event) -> None:
        """Emit to every device of `user_id`; a transport failure only costs the push.

        The write that triggered the event is already committed, so a dead Redis or a
        disconnected socket must not surface as an error to the caller.
        """
        try:
            await self._server.emit(
                event.event_name,
                event.model_dump(mode="json", by_alias=True),
                room=f"user:{user_id}",
            )
        except Exception:
            logger.warning(
                "realtime.publish_failed",
                user_id=str(user_id),
                realtime_event=event.event_name,
                exc_info=True,
            )

    async def disconnect_user(self, user_id: uuid.UUID) -> None:
        """Stop delivery to every socket of `user_id` on every instance (session revoked)."""
        await self._server.close_room(f"user:{user_id}")


class AppNamespace(socketio.AsyncNamespace):
    def __init__(self, authenticate: Authenticate) -> None:
        super().__init__("/")
        self._authenticate = authenticate

    async def on_connect(self, sid: str, _environ: dict[str, object], auth: object = None) -> None:
        token: str | None = None
        match auth:
            case {"token": str(raw)}:
                token = raw
            case _:
                pass
        user_id = await self._user_id(token)
        if user_id is None:
            # Read by the client to refresh the token and reconnect.
            raise socketio.exceptions.ConnectionRefusedError("unauthorized")
        await self.enter_room(sid, f"user:{user_id}")

    async def _user_id(self, token: object) -> uuid.UUID | None:
        if not isinstance(token, str):
            return None
        try:
            return await self._authenticate(token)
        except UnauthorizedError:
            return None


def create_socket_server(settings: Settings, authenticate: Authenticate) -> socketio.AsyncServer:
    server = socketio.AsyncServer(
        async_mode="asgi",
        client_manager=socketio.AsyncRedisManager(str(settings.redis_url)),
        cors_allowed_origins=settings.cors_origins,
    )
    server.register_namespace(AppNamespace(authenticate))
    return server
