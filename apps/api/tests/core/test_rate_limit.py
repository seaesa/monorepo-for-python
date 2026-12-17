"""The sliding-window limiter, and what happens when Redis behind it is gone.

The per-endpoint limits (login attempts per email) are tested with the endpoint in
`tests/modules/auth/test_login.py`.
"""

import pytest
from dishka import AsyncContainer
from redis.asyncio import Redis
from redis.exceptions import ConnectionError as RedisConnectionError

from app.core.rate_limit import RateLimiter
from tests.support.api import AuthApi

LIMIT = 2
WINDOW_SECONDS = 60


class FakeClock:
    def __init__(self, now: float = 1_000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


class TestSlidingWindow:
    async def test_the_window_resets_after_it_elapses(self, container: AsyncContainer) -> None:
        clock = FakeClock()
        limiter = RateLimiter(await container.get(Redis), clock=clock)

        for _ in range(LIMIT):
            assert (await limiter.hit("scope:subject", LIMIT, WINDOW_SECONDS)).allowed

        blocked = await limiter.hit("scope:subject", LIMIT, WINDOW_SECONDS)
        assert blocked.allowed is False
        assert blocked.remaining == 0
        assert 0 < blocked.retry_after <= WINDOW_SECONDS

        clock.now += WINDOW_SECONDS
        allowed = await limiter.hit("scope:subject", LIMIT, WINDOW_SECONDS)

        assert allowed.allowed is True
        assert allowed.remaining == LIMIT - 1


class TestLimiterOutage:
    async def test_password_reset_survives_a_limiter_outage(
        self, auth_api: AuthApi, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        async def unavailable(self: RateLimiter, key: str, limit: int, _window: int) -> object:
            raise RedisConnectionError("redis is down")

        monkeypatch.setattr(RateLimiter, "hit", unavailable)

        response = await auth_api.forgot_password("nobody@example.com")

        assert response.status_code == 204
