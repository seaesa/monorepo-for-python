"""Files in an S3-compatible bucket. Clients send and read the bytes directly, by signed links."""

import asyncio
import contextlib
from typing import TYPE_CHECKING, Protocol
from urllib.parse import quote

import boto3
from botocore.client import Config
from botocore.exceptions import ClientError

from app.core.config import Settings

if TYPE_CHECKING:
    from mypy_boto3_s3 import S3Client

UPLOAD_URL_SECONDS = 10 * 60
DOWNLOAD_URL_SECONDS = 5 * 60
_NOT_FOUND = frozenset({"404", "NoSuchKey", "NoSuchBucket", "NotFound"})


class ObjectStorage(Protocol):
    async def upload_url(
        self, key: str, content_type: str, size: int
    ) -> tuple[str, dict[str, str]]:
        """A link that accepts one PUT of exactly this type and size, and the headers it needs."""
        ...

    async def size_of(self, key: str) -> int | None:
        """Bytes stored under `key`, or `None` when there is no such object."""
        ...

    async def download_url(self, key: str, filename: str) -> str:
        """A short-lived link that saves the file; give it only after a permission check."""
        ...

    async def remove(self, key: str) -> None:
        """Removing an object that is not there is fine."""
        ...


def _is_missing(error: ClientError) -> bool:
    return error.response.get("Error", {}).get("Code") in _NOT_FOUND


def _client(settings: Settings, endpoint_url: str) -> "S3Client":
    return boto3.client(  # pyright: ignore[reportUnknownMemberType] -- the library's own type hints are incomplete
        "s3",
        endpoint_url=endpoint_url,
        aws_access_key_id=settings.storage_access_key,
        aws_secret_access_key=settings.storage_secret_key.get_secret_value(),
        region_name=settings.storage_region,
        config=Config(
            signature_version="s3v4",
            # RustFS and most self-hosted S3 serve buckets as a path, not as a subdomain.
            s3={"addressing_style": "path"},
            # Otherwise an upload link asks for a checksum the browser does not send.
            request_checksum_calculation="when_required",
            connect_timeout=3,
        ),
    )


class S3ObjectStorage:
    def __init__(self, settings: Settings) -> None:
        self._bucket = settings.storage_bucket
        self._client = _client(settings, settings.storage_endpoint_url)
        # A link is signed for its host, so links are signed against the address clients can
        # reach, which differs from the API's when both run in containers.
        self._signer = _client(
            settings, settings.storage_public_url or settings.storage_endpoint_url
        )
        self._cors_origins = settings.cors_origins
        self._bucket_ready = False

    async def _ensure_bucket(self) -> None:
        if self._bucket_ready:
            return
        try:
            await asyncio.to_thread(self._client.head_bucket, Bucket=self._bucket)
        except ClientError as error:
            if not _is_missing(error):
                raise
            await self._create_bucket()
        # Browsers PUT and GET the bytes by script, which needs CORS for the web origins.
        await asyncio.to_thread(
            self._client.put_bucket_cors,
            Bucket=self._bucket,
            CORSConfiguration={
                "CORSRules": [
                    {
                        "AllowedOrigins": self._cors_origins,
                        "AllowedMethods": ["GET", "PUT"],
                        "AllowedHeaders": ["content-type", "if-none-match"],
                        "MaxAgeSeconds": 3600,
                    }
                ]
            },
        )
        self._bucket_ready = True

    async def _create_bucket(self) -> None:
        # Another process may have created it first.
        with contextlib.suppress(self._client.exceptions.BucketAlreadyOwnedByYou):
            await asyncio.to_thread(self._client.create_bucket, Bucket=self._bucket)

    async def upload_url(
        self, key: str, content_type: str, size: int
    ) -> tuple[str, dict[str, str]]:
        await self._ensure_bucket()
        url = self._signer.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": self._bucket,
                "Key": key,
                "ContentType": content_type,
                "ContentLength": size,
                # The link writes once: a confirmed file cannot be swapped for another.
                "IfNoneMatch": "*",
            },
            ExpiresIn=UPLOAD_URL_SECONDS,
        )
        # Content-Length is signed too, but every HTTP client sets it from the body.
        return url, {"Content-Type": content_type, "If-None-Match": "*"}

    async def size_of(self, key: str) -> int | None:
        try:
            head = await asyncio.to_thread(self._client.head_object, Bucket=self._bucket, Key=key)
        except ClientError as error:
            if _is_missing(error):
                return None
            raise
        return head["ContentLength"]

    async def download_url(self, key: str, filename: str) -> str:
        return self._signer.generate_presigned_url(
            "get_object",
            Params={
                "Bucket": self._bucket,
                "Key": key,
                # Saved, never opened in the page: the bytes are whatever the user sent.
                "ResponseContentDisposition": f"attachment; filename*=UTF-8''{quote(filename)}",
            },
            ExpiresIn=DOWNLOAD_URL_SECONDS,
        )

    async def remove(self, key: str) -> None:
        try:
            await asyncio.to_thread(self._client.delete_object, Bucket=self._bucket, Key=key)
        except ClientError as error:
            if not _is_missing(error):
                raise
