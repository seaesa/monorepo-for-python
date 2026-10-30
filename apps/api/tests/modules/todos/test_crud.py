"""Todos: an owner's CRUD, isolation between owners, PATCH semantics for null and input hygiene."""

from tests.support.actors import Accounts, Actor
from tests.support.api import expect
from tests.support.data import BOB


class TestTodoCrud:
    async def test_create_complete_filter_and_delete(self, jane: Actor) -> None:
        todo = expect(await jane.todos.create("Write tests"), 201)
        assert todo["completed"] is False

        completed = expect(await jane.todos.update(todo["id"], {"completed": True}), 200)
        assert completed["completed"] is True

        page = expect(await jane.todos.list(completed=True), 200)
        assert [item["id"] for item in page["items"]] == [todo["id"]]
        assert page["nextCursor"] is None

        assert (await jane.todos.delete(todo["id"])).status_code == 204
        assert (await jane.todos.get(todo["id"])).status_code == 404


class TestTodoOwnership:
    async def test_another_user_cannot_see_my_todos(self, jane: Actor, accounts: Accounts) -> None:
        todo = expect(await jane.todos.create("Private"), 201)

        bob = await accounts.sign_up(BOB)

        assert (await bob.todos.get(todo["id"])).status_code == 404
        assert expect(await bob.todos.list(), 200)["items"] == []


class TestTodoPatch:
    async def test_null_title_is_a_validation_error(self, jane: Actor) -> None:
        todo = expect(await jane.todos.create("write tests"), 201)

        response = await jane.todos.update(todo["id"], {"title": None})

        assert response.status_code == 422
        details = response.json()["details"]
        assert details[0]["field"] == "title"
        assert details[0]["code"] == "null_not_allowed"

    async def test_null_completed_is_a_validation_error(self, jane: Actor) -> None:
        todo = expect(await jane.todos.create("write tests"), 201)

        response = await jane.todos.update(todo["id"], {"completed": None})

        assert response.status_code == 422
        assert response.json()["details"][0]["field"] == "completed"

    async def test_null_description_clears_it(self, jane: Actor) -> None:
        todo = expect(await jane.todos.create("write tests", description="later"), 201)

        response = await jane.todos.update(todo["id"], {"description": None})

        assert response.status_code == 200
        assert response.json()["description"] is None

    async def test_omitted_fields_stay_untouched(self, jane: Actor) -> None:
        todo = expect(await jane.todos.create("keep me", description="still here"), 201)

        response = await jane.todos.update(todo["id"], {"completed": True})

        assert response.status_code == 200
        body = response.json()
        assert body["title"] == "keep me"
        assert body["description"] == "still here"
        assert body["completed"] is True

    async def test_a_number_is_not_a_boolean(self, jane: Actor) -> None:
        todo = expect(await jane.todos.create("write tests"), 201)

        response = await jane.todos.update(todo["id"], {"completed": 0})

        assert response.status_code == 422
        assert response.json()["details"][0]["field"] == "completed"


class TestTodoInput:
    async def test_a_nul_character_is_a_validation_error(self, jane: Actor) -> None:
        response = await jane.todos.create("bad\x00title")

        assert response.status_code == 422
        assert response.json()["details"][0]["code"] == "nul_character"
