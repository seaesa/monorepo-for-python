"""The OpenAPI document is the contract the clients are generated from."""

from collections import Counter
from typing import Any

import pytest

from app.main import create_app


@pytest.fixture(scope="module")
def schema() -> dict[str, Any]:
    return create_app().openapi()


class TestOpenApiContract:
    def test_operation_ids_are_unique(self, schema: dict[str, Any]) -> None:
        ids = [op["operationId"] for path in schema["paths"].values() for op in path.values()]

        duplicates = [name for name, count in Counter(ids).items() if count > 1]

        assert not duplicates, f"Rename route handlers, operationIds must be unique: {duplicates}"

    def test_schemas_use_camel_case(self, schema: dict[str, Any]) -> None:
        props = schema["components"]["schemas"]["TaskRead"]["properties"]

        assert "createdAt" in props
        assert "created_at" not in props

    def test_not_null_patch_fields_are_documented_as_non_nullable(
        self, schema: dict[str, Any]
    ) -> None:
        props = schema["components"]["schemas"]["TaskUpdate"]["properties"]

        assert props["title"]["type"] == "string"
        assert props["status"]["$ref"] == "#/components/schemas/TaskStatus"
        assert {"type": "null"} in props["description"]["anyOf"]
