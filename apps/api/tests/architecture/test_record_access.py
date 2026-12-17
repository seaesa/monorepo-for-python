"""Every route that names a record refuses anyone but its owner, including routes added later."""

import re
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from fastapi import FastAPI

from app.core.config import get_settings
from app.core.push import OutboxPushSender
from tests.support.actors import Accounts, Actor
from tests.support.data import BOB

PHONE = "ExponentPushToken[record-access]"
REFUSED = {403, 404}


@dataclass(frozen=True)
class Fixture:
    """`make` creates the owner's record; `kept` proves an answered delete left it alone."""

    make: Callable[[Actor], Awaitable[str]]
    kept: Callable[[Actor, str], Awaitable[bool]]


async def _todo(owner: Actor) -> str:
    return str((await owner.todos.create("Mine")).json()["id"])


async def _todo_kept(owner: Actor, todo_id: str) -> bool:
    return (await owner.todos.get(todo_id)).status_code == 200


async def _device(owner: Actor) -> str:
    await owner.notifications.register_device(PHONE)
    return PHONE


def _device_kept(push: OutboxPushSender) -> Callable[[Actor, str], Awaitable[bool]]:
    async def kept(owner: Actor, token: str) -> bool:
        push.messages.clear()
        await owner.notifications.send_test()
        return [message.to for message in push.messages] == [token]

    return kept


async def test_another_user_cannot_reach_a_record(
    api_app: FastAPI, jane: Actor, accounts: Accounts, push_outbox: OutboxPushSender
) -> None:
    # A new `{param}` with no entry here fails the test, so a new resource ships with this check.
    fixtures = {
        "todoId": Fixture(_todo, _todo_kept),
        "token": Fixture(_device, _device_kept(push_outbox)),
    }
    bob = await accounts.sign_up(BOB)
    prefix = get_settings().api_prefix
    leaks: list[str] = []
    for path, operations in api_app.openapi()["paths"].items():
        names = re.findall(r"{(\w+)}", path)
        if not names:
            continue
        assert len(names) == 1, f"Teach this test about {path}"
        fixture = fixtures.get(names[0])
        assert fixture, f"Add a fixture for {{{names[0]}}} ({path})"
        for method in operations:
            record = await fixture.make(jane)
            url = path.removeprefix(prefix).replace(f"{{{names[0]}}}", record)
            response = await bob.http.request(
                method, url, headers={"Authorization": f"Bearer {bob.access_token}"}, json={}
            )
            refused = response.status_code in REFUSED
            # A delete may answer 204 without touching another user's record (idempotent unregister).
            if not refused and (method != "delete" or not await fixture.kept(jane, record)):
                leaks.append(f"{method.upper()} {path}: {response.status_code}")
    assert not leaks, "Another user reached a record:\n" + "\n".join(leaks)
