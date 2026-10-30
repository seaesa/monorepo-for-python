"""The health probe deployments use to decide whether an instance takes traffic."""

from httpx import AsyncClient

from tests.support.api import HealthApi


class TestHealthCheck:
    async def test_reports_ok_when_database_and_redis_answer(self, client: AsyncClient) -> None:
        response = await HealthApi(client).check()

        assert response.status_code == 200
        assert response.json() == {"status": "ok", "database": True, "redis": True}
