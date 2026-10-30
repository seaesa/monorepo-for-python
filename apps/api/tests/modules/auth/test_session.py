"""Sessions: refresh tokens are single-use, reuse kills the family, logout revokes."""

import asyncio

from tests.support.actors import Accounts, Actor
from tests.support.api import AuthApi, expect
from tests.support.data import JANE


class TestRefreshRotation:
    async def test_refresh_issues_a_new_pair_and_the_old_token_dies(
        self, auth_api: AuthApi, accounts: Accounts
    ) -> None:
        actor = await accounts.register(JANE)

        rotated = await auth_api.refresh(actor.refresh_token)

        assert rotated.status_code == 200
        assert (await auth_api.refresh(actor.refresh_token)).status_code == 401

    async def test_concurrent_refresh_issues_exactly_one_pair(
        self, auth_api: AuthApi, accounts: Accounts
    ) -> None:
        actor = await accounts.register(JANE)

        first, second = await asyncio.gather(
            auth_api.refresh(actor.refresh_token),
            auth_api.refresh(actor.refresh_token),
        )

        assert sorted([first.status_code, second.status_code]) == [200, 401]

    async def test_replay_of_a_rotated_token_revokes_the_family(
        self, auth_api: AuthApi, accounts: Accounts
    ) -> None:
        actor = await accounts.register(JANE)
        rotated = expect(await auth_api.refresh(actor.refresh_token), 200)

        # Replaying the consumed token is treated as theft...
        assert (await auth_api.refresh(actor.refresh_token)).status_code == 401
        # ...so the sibling handed out moments ago dies too.
        assert (await auth_api.refresh(rotated["refreshToken"])).status_code == 401


class TestLogout:
    async def test_logout_revokes_the_session(self, auth_api: AuthApi, jane: Actor) -> None:
        response = await auth_api.logout(jane.refresh_token)

        assert response.status_code == 204
        assert (await auth_api.refresh(jane.refresh_token)).status_code == 401

    async def test_logout_keeps_other_sessions_alive(
        self, auth_api: AuthApi, accounts: Accounts
    ) -> None:
        await accounts.register(JANE)
        laptop = await accounts.login(JANE)
        phone = await accounts.login(JANE)

        response = await auth_api.logout(laptop.refresh_token)

        assert response.status_code == 204
        assert (await auth_api.refresh(laptop.refresh_token)).status_code == 401
        assert (await auth_api.refresh(phone.refresh_token)).status_code == 200

    async def test_logout_on_all_devices_kills_every_session(
        self, auth_api: AuthApi, accounts: Accounts
    ) -> None:
        await accounts.register(JANE)
        laptop = await accounts.login(JANE)
        phone = await accounts.login(JANE)

        response = await auth_api.logout(laptop.refresh_token, all_devices=True)

        assert response.status_code == 204
        assert (await auth_api.refresh(laptop.refresh_token)).status_code == 401
        assert (await auth_api.refresh(phone.refresh_token)).status_code == 401
