"""Builds older than `MIN_APP_VERSION` are told to update; everything else passes."""

from collections.abc import AsyncIterator

import pytest
from asgi_lifespan import LifespanManager
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.main import create_app
from tests.support.api import HealthApi

MIN_APP_VERSION = "2.1.0"


@pytest.fixture
async def health(settings: Settings) -> AsyncIterator[HealthApi]:
    app = create_app(settings.model_copy(update={"min_app_version": MIN_APP_VERSION}))
    async with LifespanManager(app):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test/api/v1") as client:
            yield HealthApi(client)


class TestMinimumAppVersion:
    async def test_an_outdated_app_must_update(self, health: HealthApi) -> None:
        response = await health.check(app_version="2.0.9")

        assert response.status_code == 426
        assert response.json()["code"] == "app_update_required"

    @pytest.mark.parametrize("version", [MIN_APP_VERSION, "2.10.0", "3.0.0"])
    async def test_supported_versions_pass(self, health: HealthApi, version: str) -> None:
        assert (await health.check(app_version=version)).status_code == 200

    async def test_clients_without_a_version_are_never_blocked(self, health: HealthApi) -> None:
        assert (await health.check()).status_code == 200
