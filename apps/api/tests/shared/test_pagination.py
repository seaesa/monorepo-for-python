"""A keyset cursor names exactly the row it was made from, and nothing else decodes."""

import uuid
from datetime import UTC, datetime

import pytest
from hypothesis import given
from hypothesis import strategies as st

from app.shared.pagination import decode_cursor, encode_cursor

# hypothesis takes naive bounds and adds the zone itself.
moments = st.datetimes(
    min_value=datetime(2000, 1, 1),  # noqa: DTZ001 -- hypothesis wants naive bounds
    max_value=datetime(2100, 1, 1),  # noqa: DTZ001 -- hypothesis wants naive bounds
    timezones=st.just(UTC),
)


@given(created_at=moments, id_=st.uuids())
def test_a_cursor_round_trips(created_at: datetime, id_: uuid.UUID) -> None:
    assert decode_cursor(encode_cursor(created_at, id_)) == (created_at, id_)


@given(junk=st.text(max_size=40))
def test_anything_else_is_refused_or_names_a_row(junk: str) -> None:
    try:
        created_at, id_ = decode_cursor(junk)
    except ValueError:
        return
    assert isinstance(created_at, datetime)
    assert isinstance(id_, uuid.UUID)


def test_a_tampered_cursor_is_refused() -> None:
    with pytest.raises(ValueError, match="invalid cursor"):
        decode_cursor("not-a-cursor")
