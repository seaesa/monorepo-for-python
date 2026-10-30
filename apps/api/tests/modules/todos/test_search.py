# cspell:disable -- the search cases are Vietnamese titles
"""`GET /todos?q=` finds todos the way people type: without accents, words in any order."""

from tests.support.actors import Accounts, Actor
from tests.support.api import expect
from tests.support.data import BOB


async def _titles(actor: Actor, q: str) -> set[str]:
    page = expect(await actor.todos.list(q=q), 200)
    return {item["title"] for item in page["items"]}


async def test_search_ignores_accents_and_case(jane: Actor) -> None:
    expect(await jane.todos.create("Mua cà phê"), 201)
    expect(await jane.todos.create("Gọi điện"), 201)

    assert await _titles(jane, "CA PHE") == {"Mua cà phê"}


async def test_every_word_must_match_in_any_order_or_column(jane: Actor) -> None:
    expect(await jane.todos.create("Họp nhóm", description="phòng số 3"), 201)
    expect(await jane.todos.create("Họp khách"), 201)

    assert await _titles(jane, "phong hop") == {"Họp nhóm"}


async def test_like_wildcards_are_literal(jane: Actor) -> None:
    expect(await jane.todos.create("Giảm 50% giá"), 201)
    expect(await jane.todos.create("Giảm 500 nghìn"), 201)

    assert await _titles(jane, "50%") == {"Giảm 50% giá"}


async def test_blank_search_lists_everything(jane: Actor) -> None:
    expect(await jane.todos.create("Một"), 201)

    assert await _titles(jane, "   ") == {"Một"}


async def test_search_never_crosses_owners(jane: Actor, accounts: Accounts) -> None:
    other = await accounts.sign_up(BOB)
    expect(await other.todos.create("Cà phê của người khác"), 201)

    assert await _titles(jane, "ca phe") == set()
