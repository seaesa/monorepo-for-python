"""The bytes go straight to the bucket by a signed link; only the owner gets at them."""

from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
import pytest
from dishka import AsyncContainer
from taskiq.schedule_sources import LabelScheduleSource

from app.core.storage import ObjectStorage
from app.modules.files import service as files_service
from app.modules.files.service import FileService
from app.modules.files.tasks import remove_unused_files
from app.worker import broker
from tests.support.actors import Actor
from tests.support.api import expect

BODY = b"hello"


async def _put(
    upload: dict[str, Any], body: bytes = BODY, headers: dict[str, str] | None = None
) -> httpx.Response:
    async with httpx.AsyncClient() as s3:
        return await s3.put(
            upload["uploadUrl"], content=body, headers=upload["headers"] | (headers or {})
        )


async def _uploaded(owner: Actor) -> str:
    upload = expect(await owner.files.create(), 201)
    assert (await _put(upload)).status_code == 200
    expect(await owner.files.confirm(upload["id"]), 200)
    return str(upload["id"])


async def _stored(container: AsyncContainer, file_id: str) -> int | None:
    storage: ObjectStorage = await container.get(ObjectStorage)
    return await storage.size_of(f"files/{file_id}")


async def _remove_unused(container: AsyncContainer, *, days: int = 0) -> int:
    async with container() as scope:
        service = await scope.get(FileService)
        return await service.remove_unused(datetime.now(UTC) + timedelta(days=days))


class TestUpload:
    async def test_upload_confirm_and_download(self, jane: Actor) -> None:
        upload = expect(await jane.files.create(name="ghi chú.txt"), 201)
        assert (await _put(upload)).status_code == 200

        record = expect(await jane.files.confirm(upload["id"]), 200)
        link = expect(await jane.files.download(upload["id"]), 200)["url"]
        async with httpx.AsyncClient() as s3:
            download = await s3.get(link)

        assert (record["name"], record["size"]) == ("ghi chú.txt", len(BODY))
        assert download.content == BODY
        assert download.headers["content-disposition"].startswith("attachment;")

    async def test_a_link_takes_only_the_declared_size_and_type(self, jane: Actor) -> None:
        upload = expect(await jane.files.create(), 201)

        assert (await _put(upload, b"longer than declared")).status_code == 403
        assert (await _put(upload, headers={"Content-Type": "text/html"})).status_code == 403

    async def test_a_link_writes_once(self, jane: Actor) -> None:
        upload = expect(await jane.files.create(), 201)
        assert (await _put(upload)).status_code == 200

        assert (await _put(upload, b"other")).status_code == 412

    async def test_a_file_without_its_bytes_is_refused(self, jane: Actor) -> None:
        upload = expect(await jane.files.create(), 201)

        for response in (
            await jane.files.confirm(upload["id"]),
            await jane.files.download(upload["id"]),
        ):
            assert response.status_code == 409
            assert response.json()["code"] == "file_not_uploaded"

    async def test_confirming_twice_is_fine(self, jane: Actor) -> None:
        file_id = await _uploaded(jane)

        assert (await jane.files.confirm(file_id)).status_code == 200

    @pytest.mark.parametrize(
        "fields",
        [{"contentType": "text/html"}, {"size": 0}, {"size": "5"}, {"size": 50 * 1024 * 1024 + 1}],
    )
    async def test_a_type_or_size_outside_the_limits_is_refused(
        self, jane: Actor, fields: dict[str, Any]
    ) -> None:
        assert (await jane.files.create(**fields)).status_code == 422


class TestRemoval:
    async def test_a_deleted_file_is_out_of_reach_then_removed(
        self, jane: Actor, container: AsyncContainer
    ) -> None:
        file_id = await _uploaded(jane)

        assert (await jane.files.delete(file_id)).status_code == 204
        assert (await jane.files.download(file_id)).status_code == 404
        assert await _remove_unused(container) == 0

        assert await _remove_unused(container, days=2) == 1
        assert await _stored(container, file_id) is None

    async def test_files_of_a_deleted_account_and_unconfirmed_uploads_are_removed(
        self, jane: Actor, container: AsyncContainer, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setattr(files_service, "REMOVE_BATCH", 1)
        file_id = await _uploaded(jane)
        expect(await jane.files.create(), 201)
        expect(await jane.users.delete_me(jane.user.password), 204)

        assert await _remove_unused(container, days=2) == 2
        assert await _stored(container, file_id) is None

    async def test_a_file_in_use_is_kept(self, jane: Actor, container: AsyncContainer) -> None:
        file_id = await _uploaded(jane)

        assert await _remove_unused(container, days=2) == 0
        assert await _stored(container, file_id) == len(BODY)

    async def test_the_scheduler_queues_the_removal_every_hour(self) -> None:
        source = LabelScheduleSource(broker)
        await source.startup()

        schedules = [(s.task_name, s.cron) for s in await source.get_schedules()]

        assert (remove_unused_files.task_name, "0 * * * *") in schedules
        await remove_unused_files.kiq()
