"""Tasks: an owner's CRUD, isolation between owners, PATCH semantics for null and input hygiene."""

import pytest

from tests.support.actors import Accounts, Actor
from tests.support.api import expect
from tests.support.data import BOB


class TestTaskCrud:
    async def test_create_complete_filter_and_delete(self, jane: Actor) -> None:
        task = expect(await jane.tasks.create("Write tests"), 201)
        assert task["status"] == "TODO"

        done = expect(await jane.tasks.update(task["id"], {"status": "DONE"}), 200)
        assert done["status"] == "DONE"

        page = expect(await jane.tasks.list(status="DONE"), 200)
        assert [item["id"] for item in page["items"]] == [task["id"]]
        assert page["nextCursor"] is None

        assert (await jane.tasks.delete(task["id"])).status_code == 204
        assert (await jane.tasks.get(task["id"])).status_code == 404


class TestTaskOwnership:
    async def test_another_user_cannot_see_my_tasks(self, jane: Actor, accounts: Accounts) -> None:
        task = expect(await jane.tasks.create("Private"), 201)

        bob = await accounts.sign_up(BOB)

        assert (await bob.tasks.get(task["id"])).status_code == 404
        assert expect(await bob.tasks.list(), 200)["items"] == []


class TestTaskPatch:
    async def test_null_title_is_a_validation_error(self, jane: Actor) -> None:
        task = expect(await jane.tasks.create("write tests"), 201)

        response = await jane.tasks.update(task["id"], {"title": None})

        assert response.status_code == 422
        details = response.json()["details"]
        assert details[0]["field"] == "title"
        assert details[0]["code"] == "null_not_allowed"

    async def test_null_status_is_a_validation_error(self, jane: Actor) -> None:
        task = expect(await jane.tasks.create("write tests"), 201)

        response = await jane.tasks.update(task["id"], {"status": None})

        assert response.status_code == 422
        assert response.json()["details"][0]["field"] == "status"

    async def test_null_description_clears_it(self, jane: Actor) -> None:
        task = expect(await jane.tasks.create("write tests", description="later"), 201)

        response = await jane.tasks.update(task["id"], {"description": None})

        assert response.status_code == 200
        assert response.json()["description"] is None

    async def test_omitted_fields_stay_untouched(self, jane: Actor) -> None:
        task = expect(await jane.tasks.create("keep me", description="still here"), 201)

        response = await jane.tasks.update(task["id"], {"status": "IN_PROGRESS"})

        assert response.status_code == 200
        body = response.json()
        assert body["title"] == "keep me"
        assert body["description"] == "still here"
        assert body["status"] == "IN_PROGRESS"

    async def test_null_due_at_clears_it(self, jane: Actor) -> None:
        task = expect(
            await jane.tasks.create("write tests", dueAt="2027-01-05T09:00:00+07:00"), 201
        )
        assert task["dueAt"] == "2027-01-05T02:00:00Z"

        cleared = expect(await jane.tasks.update(task["id"], {"dueAt": None}), 200)

        assert cleared["dueAt"] is None


class TestTaskInput:
    async def test_a_nul_character_is_a_validation_error(self, jane: Actor) -> None:
        response = await jane.tasks.create("bad\x00title")

        assert response.status_code == 422
        assert response.json()["details"][0]["code"] == "nul_character"

    async def test_a_due_time_without_an_offset_is_a_validation_error(self, jane: Actor) -> None:
        response = await jane.tasks.create("when?", dueAt="2027-01-05T09:00:00")

        assert response.status_code == 422
        assert response.json()["details"][0]["field"] == "dueAt"

    @pytest.mark.parametrize("due_at", [0, "0", "0001-01-01T00:00:00+14:00"])
    async def test_a_due_time_that_is_no_instant_is_a_validation_error(
        self, jane: Actor, due_at: object
    ) -> None:
        response = await jane.tasks.create("when?", dueAt=due_at)

        assert response.status_code == 422
        assert response.json()["details"][0]["field"] == "dueAt"
