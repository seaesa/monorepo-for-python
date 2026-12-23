from collections.abc import Callable
from datetime import UTC, datetime
from enum import StrEnum
from typing import Annotated, get_args

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    GetCoreSchemaHandler,
    GetJsonSchemaHandler,
    ValidationInfo,
    field_validator,
)
from pydantic.alias_generators import to_camel
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import PydanticCustomError, core_schema

type ErrorParam = str | int | float | bool


class Schema(BaseModel):
    """Base for every API schema: snake_case in Python, camelCase on the wire."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )

    @field_validator("*", mode="after")
    @classmethod
    def _reject_nul(cls, value: object) -> object:
        """PostgreSQL text cannot hold U+0000: refuse it here instead of failing the insert."""
        if isinstance(value, str) and "\x00" in value:
            raise PydanticCustomError("nul_character", "Text cannot contain a NUL character")
        return value

    @field_validator("*", mode="before")
    @classmethod
    def _refuse_number_as_bool(cls, value: object, info: ValidationInfo) -> object:
        # Lax pydantic reads 0 and 1 as booleans; JSON has true and false for that.
        field = cls.model_fields.get(info.field_name or "")
        is_bool = field is not None and (
            field.annotation is bool or set(get_args(field.annotation)) == {bool, type(None)}
        )
        if is_bool and isinstance(value, int | float) and not isinstance(value, bool):
            raise PydanticCustomError("bool_type", "Send true or false")
        return value


def _reject_null(value: object) -> object:
    if value is None:
        raise PydanticCustomError("null_not_allowed", "This field cannot be null")
    return value


class _NotNull:
    """`Annotated[X | None, NotNull] = None`: a PATCH field whose column is NOT NULL.

    Omitting the field keeps the value (defaults are not validated); an explicit `null` is a
    422 instead of a database error. OpenAPI shows the field as optional but not nullable,
    so the generated client cannot send `null` either.
    """

    def __get_pydantic_core_schema__(
        self, source: object, handler: GetCoreSchemaHandler
    ) -> core_schema.CoreSchema:
        return core_schema.no_info_before_validator_function(_reject_null, handler(source))

    def __get_pydantic_json_schema__(
        self, schema: core_schema.CoreSchema, handler: GetJsonSchemaHandler
    ) -> JsonSchemaValue:
        json_schema = handler(schema)
        options = [o for o in json_schema.pop("anyOf", []) if o.get("type") != "null"]
        if len(options) == 1:
            json_schema.update(options[0])
        elif options:
            json_schema["anyOf"] = options
        return json_schema


NotNull = _NotNull()


def _require_date_time_text(value: object) -> object:
    # Lax pydantic reads 0 and "0" as seconds since 1970; the contract says RFC 3339 text.
    if isinstance(value, datetime) or (isinstance(value, str) and "T" in value.upper()):
        return value
    raise PydanticCustomError("datetime_type", "Send a date and time with an offset")


def _to_utc(value: datetime) -> datetime:
    try:
        return value.astimezone(UTC)
    except OverflowError:
        raise PydanticCustomError("datetime_range", "This date is out of range") from None


# An instant sent by a client: any offset comes in, UTC is stored and answered.
Instant = Annotated[
    AwareDatetime, BeforeValidator(_require_date_time_text), AfterValidator(_to_utc)
]


class ErrorCode(StrEnum):
    """Every error code the API can return. Exported to OpenAPI as an enum, so the
    frontend gets a TS union and `packages/i18n` must translate each one (type-checked).
    Add a member here before raising a new code."""

    BAD_REQUEST = "bad_request"
    UNAUTHORIZED = "unauthorized"
    INVALID_CREDENTIALS = "invalid_credentials"
    INVALID_TOKEN = "invalid_token"  # noqa: S105 -- an error code, not a secret
    ACCOUNT_DISABLED = "account_disabled"
    EMAIL_NOT_VERIFIED = "email_not_verified"
    EMAIL_ALREADY_VERIFIED = "email_already_verified"
    FORBIDDEN = "forbidden"
    NOT_FOUND = "not_found"
    CONFLICT = "conflict"
    EMAIL_TAKEN = "email_taken"
    VALIDATION_ERROR = "validation_error"
    RATE_LIMITED = "rate_limited"
    APP_UPDATE_REQUIRED = "app_update_required"
    FILE_NOT_UPLOADED = "file_not_uploaded"
    HTTP_ERROR = "http_error"
    INTERNAL_ERROR = "internal_error"


class FieldError(Schema):
    """Error attached to one input field (dot path of camelCase names, e.g. `items.0.title`).

    `code` is an `ErrorCode` for domain errors raised with `field=…`, or a Pydantic error
    type (`missing`, `string_too_short`, …) for request validation; `params` carries
    values for interpolation (e.g. `{"min_length": 8}`).
    """

    field: str
    code: str
    message: str
    params: dict[str, ErrorParam] | None = None


class ErrorResponse(Schema):
    code: ErrorCode
    message: str
    details: list[FieldError] | None = None
    request_id: str | None = None


class CursorPage[T](Schema):
    """Keyset page. `next_cursor` is null on the last page; there is no total count."""

    items: list[T]
    next_cursor: str | None

    @classmethod
    def create(cls, items: list[T], limit: int, cursor_of: Callable[[T], str]) -> "CursorPage[T]":
        """Slice `limit` items (the caller fetched `limit + 1`) and point at the next page."""
        page = items[:limit]
        has_more = len(items) > limit
        return cls(items=page, next_cursor=cursor_of(page[-1]) if has_more else None)
