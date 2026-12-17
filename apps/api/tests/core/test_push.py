"""Expo delivery: a retry never sends a push twice."""

from typing import Any

import httpx
import pytest

from app.core.config import Settings
from app.core.push import EXPO_BATCH_SIZE, ExpoPushSender, PushMessage


def _messages(count: int) -> list[PushMessage]:
    return [PushMessage(to=f"ExponentPushToken[{i}]", title="t", body="b") for i in range(count)]


class FakeExpo:
    """Answers each POST with the next scripted outcome: a status code or an exception."""

    def __init__(self, *outcomes: int | Exception) -> None:
        self.outcomes: list[int | Exception] = list(outcomes)
        self.batches: list[list[str]] = []

    async def post(self, url: str, json: list[Any]) -> httpx.Response:
        self.batches.append([message["to"] for message in json])
        outcome = self.outcomes.pop(0) if self.outcomes else httpx.codes.OK
        if isinstance(outcome, Exception):
            raise outcome
        body = {"data": [{"status": "ok"} for _ in json]}
        return httpx.Response(outcome, json=body, request=httpx.Request("POST", url))


@pytest.fixture
def expo(monkeypatch: pytest.MonkeyPatch) -> FakeExpo:
    fake = FakeExpo()
    monkeypatch.setattr(httpx.AsyncClient, "post", fake.post)
    return fake


class TestExpoRetries:
    async def test_a_failed_second_batch_does_not_resend_the_first(
        self, expo: FakeExpo, settings: Settings
    ) -> None:
        expo.outcomes = [httpx.codes.OK, httpx.codes.SERVICE_UNAVAILABLE]

        await ExpoPushSender(settings).send(_messages(EXPO_BATCH_SIZE + 1))

        first, *rest = expo.batches
        assert len(first) == EXPO_BATCH_SIZE
        assert rest == [[f"ExponentPushToken[{EXPO_BATCH_SIZE}]"]] * 2

    async def test_a_lost_answer_is_not_retried(self, expo: FakeExpo, settings: Settings) -> None:
        expo.outcomes = [httpx.ReadTimeout("no answer")]

        with pytest.raises(httpx.ReadTimeout):
            await ExpoPushSender(settings).send(_messages(1))

        assert len(expo.batches) == 1

    async def test_a_rejected_request_is_not_retried(
        self, expo: FakeExpo, settings: Settings
    ) -> None:
        expo.outcomes = [httpx.codes.BAD_REQUEST]

        with pytest.raises(httpx.HTTPStatusError):
            await ExpoPushSender(settings).send(_messages(1))

        assert len(expo.batches) == 1
