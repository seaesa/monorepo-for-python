"""Push devices: who receives a push, in which language, and dead-token cleanup."""

from app.core.push import OutboxPushSender
from app.modules.notifications.templates import push_enabled_copy
from tests.support.actors import Accounts, Actor
from tests.support.api import expect
from tests.support.data import BOB, JANE, NEW_PASSWORD, PASSWORD

PHONE = "ExponentPushToken[phone-1]"
TABLET = "ExponentPushToken[tablet]"


class TestDeviceRegistration:
    async def test_rejects_a_token_that_is_not_an_expo_token(self, jane: Actor) -> None:
        response = await jane.notifications.register_device("abc")

        assert response.status_code == 422
        assert response.json()["details"][0]["field"] == "token"

    async def test_a_token_follows_the_user_who_signed_in_last(
        self, jane: Actor, accounts: Accounts, push_outbox: OutboxPushSender
    ) -> None:
        expect(await jane.notifications.register_device(PHONE), 204)
        bob = await accounts.sign_up(BOB)
        expect(await bob.notifications.register_device(PHONE), 204)

        await bob.notifications.send_test()

        assert [message.to for message in push_outbox.messages] == [PHONE]

    async def test_unregistering_only_removes_my_own_device(
        self, jane: Actor, accounts: Accounts, push_outbox: OutboxPushSender
    ) -> None:
        expect(await jane.notifications.register_device(PHONE), 204)
        bob = await accounts.sign_up(BOB)

        assert (await bob.notifications.unregister_device(PHONE)).status_code == 204

        await jane.notifications.send_test()
        assert [message.to for message in push_outbox.messages] == [PHONE]


class TestPushDelivery:
    async def test_each_device_gets_the_push_in_its_own_language(
        self, jane: Actor, push_outbox: OutboxPushSender
    ) -> None:
        expect(await jane.notifications.register_device(PHONE, language="vi"), 204)
        expect(await jane.notifications.register_device(TABLET, language="en"), 204)

        response = await jane.notifications.send_test()

        assert response.status_code == 202
        titles = {message.to: message.title for message in push_outbox.messages}
        assert titles == {
            PHONE: push_enabled_copy()["vi"].title,
            TABLET: push_enabled_copy()["en"].title,
        }

    async def test_a_token_rejected_by_the_provider_is_forgotten(
        self, jane: Actor, push_outbox: OutboxPushSender
    ) -> None:
        expect(await jane.notifications.register_device(PHONE), 204)
        push_outbox.dead_tokens.add(PHONE)
        await jane.notifications.send_test()
        push_outbox.clear()

        await jane.notifications.send_test()

        assert push_outbox.messages == []

    async def test_signing_out_everywhere_stops_pushes(
        self, jane: Actor, accounts: Accounts, push_outbox: OutboxPushSender
    ) -> None:
        expect(await jane.notifications.register_device(PHONE), 204)
        expect(await jane.auth.change_password(PASSWORD, NEW_PASSWORD), 204)

        signed_in_again = await accounts.login(JANE, NEW_PASSWORD)
        await signed_in_again.notifications.send_test()

        assert push_outbox.messages == []
