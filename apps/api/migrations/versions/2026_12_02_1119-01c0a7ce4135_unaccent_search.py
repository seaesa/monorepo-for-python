"""unaccent search

Revision ID: 01c0a7ce4135
Revises: 3285190b8e18
Create Date: 2026-12-02 11:19:40.465105

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "01c0a7ce4135"
down_revision: str | Sequence[str] | None = "3285190b8e18"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    # Search compares text without Vietnamese accents (app.shared.search). `unaccent` is only
    # STABLE, so an IMMUTABLE wrapper pinned to its dictionary lets expression indexes use it.
    op.execute("CREATE EXTENSION IF NOT EXISTS unaccent")
    op.execute(
        "CREATE OR REPLACE FUNCTION immutable_unaccent(text) RETURNS text "
        "LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT "
        "AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$"
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP FUNCTION IF EXISTS immutable_unaccent(text)")
    op.execute("DROP EXTENSION IF EXISTS unaccent")
