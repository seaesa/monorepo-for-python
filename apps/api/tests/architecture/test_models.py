"""Database design rules, checked on the SQLAlchemy models before a migration exists."""

import re

from sqlalchemy import DateTime, Index, Table, UniqueConstraint
from sqlalchemy.sql.schema import ColumnCollectionConstraint

import app.modules  # noqa: F401 -- registers every module's models on Base.metadata
from app.core.database import Base

SNAKE = re.compile(r"^[a-z][a-z0-9]*(_[a-z0-9]+)*$")
TABLES: list[Table] = list(Base.metadata.sorted_tables)


def test_names_are_snake_case_and_tables_plural() -> None:
    bad = [
        f"{table.name}.{column.name}"
        for table in TABLES
        for column in table.columns
        if not SNAKE.match(column.name)
    ]
    bad += [table.name for table in TABLES if not SNAKE.match(table.name)]
    bad += [
        f"{table.name} (plural, e.g. todos)" for table in TABLES if not table.name.endswith("s")
    ]
    assert not bad, "Table and column names are snake_case, tables plural:\n" + "\n".join(bad)


def test_every_table_has_a_primary_key_and_timestamps() -> None:
    bad = [
        f"{table.name}: {problem}"
        for table in TABLES
        for problem in (["no primary key"] if not table.primary_key.columns else [])
        + [
            f"missing {name} (use TimestampMixin)"
            for name in ("created_at", "updated_at")
            if name not in table.columns
        ]
    ]
    assert not bad, "\n".join(bad)


def test_datetimes_are_timezone_aware() -> None:
    bad = [
        f"{table.name}.{column.name}"
        for table in TABLES
        for column in table.columns
        if isinstance(column.type, DateTime) and not column.type.timezone
    ]
    assert not bad, "Use DateTime(timezone=True):\n" + "\n".join(bad)


def test_foreign_keys_are_indexed_and_declare_on_delete() -> None:
    """An unindexed FK makes every parent delete scan the child table."""
    bad = []
    for table in TABLES:
        indexed: list[Index | ColumnCollectionConstraint] = [*table.indexes, table.primary_key]
        indexed += [c for c in table.constraints if isinstance(c, UniqueConstraint)]
        leading = {next(iter(i.columns)).name for i in indexed if i.columns}
        for fk in table.foreign_keys:
            column = fk.parent.name
            if column not in leading:
                bad.append(f"{table.name}.{column}: no index starting with it (index=True)")
            if fk.ondelete is None:
                bad.append(f"{table.name}.{column}: ForeignKey(..., ondelete=...) is required")
    assert not bad, "\n".join(bad)
