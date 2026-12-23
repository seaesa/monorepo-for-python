"""`GET /tasks/stats`: the figures of the overview, over the caller's own tasks."""

from datetime import UTC, datetime, timedelta, timezone

from tests.support.actors import Accounts, Actor
from tests.support.api import expect
from tests.support.data import BOB

STATS_DAYS = 14


async def test_counts_only_the_callers_tasks(jane: Actor, accounts: Accounts) -> None:
    bob = await accounts.sign_up(BOB)
    expect(await bob.tasks.create("Not hers"), 201)
    yesterday = (datetime.now(UTC) - timedelta(days=1)).isoformat()
    expect(await jane.tasks.create("Late", dueAt=yesterday), 201)
    expect(await jane.tasks.create("Late but done", dueAt=yesterday, status="DONE"), 201)
    expect(await jane.tasks.create("Under way", status="IN_PROGRESS"), 201)

    stats = expect(await jane.tasks.stats(), 200)

    assert stats["byStatus"] == {"TODO": 1, "IN_PROGRESS": 1, "DONE": 1}
    assert stats["overdue"] == 1
    assert len(stats["createdByDay"]) == STATS_DAYS
    assert sum(day["count"] for day in stats["createdByDay"]) == 3


async def test_days_are_the_callers_days(jane: Actor) -> None:
    expect(await jane.tasks.create("Now"), 201)

    for minutes in (-720, 420, 840):
        stats = expect(await jane.tasks.stats(utcOffset=minutes), 200)
        today = datetime.now(timezone(timedelta(minutes=minutes))).date().isoformat()
        assert stats["createdByDay"][-1] == {"date": today, "count": 1}


async def test_an_impossible_offset_is_a_validation_error(jane: Actor) -> None:
    response = await jane.tasks.stats(utcOffset=841)

    assert response.status_code == 422
    assert response.json()["details"][0]["field"] == "utcOffset"
