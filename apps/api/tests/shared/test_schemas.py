"""Request bodies accept only what JSON means: no NUL in text, no number for a boolean."""

import pytest
from pydantic import ValidationError

from app.shared.schemas import Schema


class _Body(Schema):
    title: str | None = None
    flag: bool | None = None


def test_text_refuses_a_nul_character() -> None:
    with pytest.raises(ValidationError, match="nul_character"):
        _Body.model_validate({"title": "a\x00b"})


@pytest.mark.parametrize("value", [0, 1, 1.0])
def test_a_boolean_refuses_a_number(value: float) -> None:
    with pytest.raises(ValidationError, match="bool_type"):
        _Body.model_validate({"flag": value})


def test_a_boolean_takes_true_and_false() -> None:
    assert _Body.model_validate({"flag": False}).flag is False
