"""One class per API area, so tests read as actions instead of URLs.

Every method returns the raw `Response`: the status code and error envelope are the contract
under test, so assertions stay in the test. `expect` unwraps a response in arrange steps.
"""

from typing import Any
from urllib.parse import quote

from httpx import AsyncClient, Response


def expect(response: Response, status: int) -> Any:
    """The JSON body of a response that must have `status`; fails with the body otherwise."""
    assert response.status_code == status, response.text
    return response.json() if response.content else None


class BaseApi:
    """An HTTP client, optionally acting as a signed-in user."""

    def __init__(self, http: AsyncClient, access_token: str | None = None) -> None:
        self.http = http
        self.access_token = access_token

    def _headers(self, extra: dict[str, str] | None = None) -> dict[str, str]:
        headers = dict(extra or {})
        if self.access_token:
            headers["Authorization"] = f"Bearer {self.access_token}"
        return headers

    async def _get(self, path: str, *, params: dict[str, Any] | None = None) -> Response:
        return await self.http.get(path, params=params, headers=self._headers())

    async def _post(
        self,
        path: str,
        json: dict[str, Any] | None = None,
        *,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> Response:
        return await self.http.post(path, json=json, params=params, headers=self._headers(headers))

    async def _put(
        self, path: str, json: dict[str, Any], *, headers: dict[str, str] | None = None
    ) -> Response:
        return await self.http.put(path, json=json, headers=self._headers(headers))

    async def _patch(self, path: str, json: dict[str, Any]) -> Response:
        return await self.http.patch(path, json=json, headers=self._headers())

    async def _delete(self, path: str) -> Response:
        return await self.http.delete(path, headers=self._headers())


class AuthApi(BaseApi):
    async def register(self, payload: dict[str, Any], *, language: str | None = None) -> Response:
        headers = {"Accept-Language": language} if language else None
        return await self._post("/auth/register", payload, headers=headers)

    async def login(self, credentials: dict[str, Any]) -> Response:
        return await self._post("/auth/login", credentials)

    async def refresh(self, refresh_token: str) -> Response:
        return await self._post("/auth/refresh", {"refreshToken": refresh_token})

    async def logout(self, refresh_token: str, *, all_devices: bool = False) -> Response:
        params = {"allDevices": "true"} if all_devices else None
        return await self._post("/auth/logout", {"refreshToken": refresh_token}, params=params)

    async def verify_email(self, token: str) -> Response:
        return await self._post("/auth/verify-email", {"token": token})

    async def resend_verification(self, email: str) -> Response:
        return await self._post("/auth/resend-verification", {"email": email})

    async def forgot_password(self, email: str) -> Response:
        return await self._post("/auth/forgot-password", {"email": email})

    async def reset_password(self, token: str, password: str) -> Response:
        return await self._post("/auth/reset-password", {"token": token, "password": password})

    async def change_password(self, current: str, new: str) -> Response:
        return await self._post(
            "/auth/change-password", {"currentPassword": current, "newPassword": new}
        )


class UsersApi(BaseApi):
    async def me(self) -> Response:
        return await self._get("/users/me")

    async def update_me(self, changes: dict[str, Any]) -> Response:
        return await self._patch("/users/me", changes)

    async def delete_me(self, password: str) -> Response:
        return await self._post("/users/me/delete", {"password": password})

    async def list(self) -> Response:
        return await self._get("/users")


class TasksApi(BaseApi):
    async def create(self, title: str, **fields: Any) -> Response:
        return await self._post("/tasks", {"title": title, **fields})

    async def get(self, task_id: str) -> Response:
        return await self._get(f"/tasks/{task_id}")

    async def list(self, **params: Any) -> Response:
        return await self._get("/tasks", params=params)

    async def stats(self, **params: Any) -> Response:
        return await self._get("/tasks/stats", params=params)

    async def update(self, task_id: str, changes: dict[str, Any]) -> Response:
        return await self._patch(f"/tasks/{task_id}", changes)

    async def delete(self, task_id: str) -> Response:
        return await self._delete(f"/tasks/{task_id}")


class FilesApi(BaseApi):
    async def create(self, **fields: Any) -> Response:
        return await self._post(
            "/files", {"name": "notes.txt", "contentType": "text/plain", "size": 5, **fields}
        )

    async def confirm(self, file_id: str) -> Response:
        return await self._post(f"/files/{file_id}/confirm")

    async def download(self, file_id: str) -> Response:
        return await self._get(f"/files/{file_id}/download")

    async def delete(self, file_id: str) -> Response:
        return await self._delete(f"/files/{file_id}")


class NotificationsApi(BaseApi):
    async def register_device(
        self, token: str, *, platform: str = "ios", language: str = "en"
    ) -> Response:
        return await self._put(
            "/notifications/devices",
            {"token": token, "platform": platform},
            headers={"Accept-Language": language},
        )

    async def unregister_device(self, token: str) -> Response:
        return await self._delete(f"/notifications/devices/{quote(token)}")

    async def send_test(self) -> Response:
        return await self._post("/notifications/test")


class HealthApi(BaseApi):
    async def check(self, *, app_version: str | None = None) -> Response:
        headers = {"X-App-Version": app_version} if app_version else {}
        return await self.http.get("/health", headers=headers)
