"""`GET /todos` is keyset-paginated: stable pages, no duplicates, no total count."""

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import Settings
from tests.support.actors import Actor
from tests.support.api import expect

PAGE_SIZE = 2


async def _seed(actor: Actor, count: int, prefix: str = "todo") -> list[str]:
    return [
        expect(await actor.todos.create(f"{prefix} {index}"), 201)["id"] for index in range(count)
    ]


async def _index_defs(settings: Settings, table: str) -> dict[str, str]:
    engine = create_async_engine(str(settings.database_url))
    try:
        async with engine.connect() as conn:
            rows = await conn.execute(
                text(
                    "select indexname, indexdef from pg_indexes "
                    "where schemaname = 'public' and tablename = :table"
                ),
                {"table": table},
            )
            return dict(rows.all())
    finally:
        await engine.dispose()


class TestPages:
    async def test_first_page_returns_the_limit_and_a_cursor(self, jane: Actor) -> None:
        await _seed(jane, 5)

        response = await jane.todos.list(limit=PAGE_SIZE)

        assert response.status_code == 200
        body = response.json()
        assert len(body["items"]) == PAGE_SIZE
        assert body["nextCursor"] is not None

    async def test_walking_pages_yields_every_todo_exactly_once(self, jane: Actor) -> None:
        created = await _seed(jane, 5)

        seen: list[str] = []
        pages = 0
        cursor: str | None = None
        while True:
            params = {"limit": PAGE_SIZE, "cursor": cursor} if cursor else {"limit": PAGE_SIZE}
            body = expect(await jane.todos.list(**params), 200)
            seen.extend(item["id"] for item in body["items"])
            pages += 1
            cursor = body["nextCursor"]
            if cursor is None:
                break

        assert pages == 3
        assert seen == list(reversed(created))
        assert len(set(seen)) == len(created)

    async def test_last_page_has_no_cursor(self, jane: Actor) -> None:
        await _seed(jane, 4)

        first = expect(await jane.todos.list(limit=PAGE_SIZE), 200)
        last = expect(await jane.todos.list(limit=PAGE_SIZE, cursor=first["nextCursor"]), 200)

        assert len(last["items"]) == PAGE_SIZE
        assert last["nextCursor"] is None

    async def test_filters_apply_across_pages(self, jane: Actor) -> None:
        for todo_id in await _seed(jane, 3, prefix="done"):
            await jane.todos.update(todo_id, {"completed": True})
        await _seed(jane, 3, prefix="open")

        body = expect(await jane.todos.list(completed="true", limit=PAGE_SIZE), 200)

        assert [item["title"] for item in body["items"]] == ["done 2", "done 1"]
        assert body["nextCursor"] is not None


class TestCursorValidation:
    async def test_invalid_cursor_is_a_validation_error(self, jane: Actor) -> None:
        response = await jane.todos.list(cursor="not-a-cursor")

        assert response.status_code == 422
        detail = response.json()["details"][0]
        assert detail["field"] == "cursor"
        assert detail["code"] == "invalid_cursor"


class TestKeysetIndex:
    async def test_list_query_is_backed_by_a_keyset_index(self, settings: Settings) -> None:
        definition = (await _index_defs(settings, "todos"))["ix_todos_owner_created_at_id"]

        assert definition.endswith("(owner_id, created_at DESC, id DESC)")

    async def test_single_column_owner_index_is_replaced(self, settings: Settings) -> None:
        # The keyset index starts with owner_id, so it serves the foreign-key lookups too.
        assert "ix_todos_owner_id" not in await _index_defs(settings, "todos")
