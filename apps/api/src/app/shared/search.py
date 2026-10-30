"""Free-text search as people type it: without Vietnamese accents, words in any order.

A row matches when every typed word appears in at least one of the searched columns, compared
case- and accent-insensitively through the database's `immutable_unaccent` (migration
`unaccent_search`).
"""

from sqlalchemy import DDL, ColumnElement, String, and_, event, func, or_
from sqlalchemy.sql.elements import SQLCoreOperations

from app.core.database import Base

# The same statements as the migration, so a schema built by `create_all` (the test suite) has
# the function too. Migrations stay frozen copies; this is the live definition.
for statement in (
    "CREATE EXTENSION IF NOT EXISTS unaccent",
    (
        "CREATE OR REPLACE FUNCTION immutable_unaccent(text) RETURNS text "
        "LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT "
        "AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$"
    ),
):
    event.listen(Base.metadata, "before_create", DDL(statement))  # type: ignore[no-untyped-call]  # SQLAlchemy ships DDL untyped


def folded(expression: SQLCoreOperations[str | None] | str) -> ColumnElement[str]:
    """`expression` lower-cased and stripped of accents. The database wrapper is IMMUTABLE so an
    expression index can use it; `unaccent` itself is only STABLE."""
    return func.immutable_unaccent(func.lower(expression), type_=String)


def _escape_like(text: str) -> str:
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _contains(expression: SQLCoreOperations[str | None], word: str) -> ColumnElement[bool]:
    return folded(expression).like(folded(f"%{_escape_like(word)}%"), escape="\\")


def matches_every_word(q: str, *columns: SQLCoreOperations[str | None]) -> ColumnElement[bool]:
    """Every word of `q` appears in at least one of `columns`."""
    return and_(*(or_(*(_contains(column, word) for column in columns)) for word in q.split()))
