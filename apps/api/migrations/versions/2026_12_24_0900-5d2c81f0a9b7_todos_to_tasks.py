"""todos to tasks

Renames and drops break an API version that is still running: stop it before this migration.

Revision ID: 5d2c81f0a9b7
Revises: 01c0a7ce4135
Create Date: 2026-12-24 09:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "5d2c81f0a9b7"
down_revision: str | Sequence[str] | None = "01c0a7ce4135"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("-- squawk-ignore renaming-table\nALTER TABLE todos RENAME TO tasks")
    op.execute(
        "-- squawk-ignore renaming-object\n"
        "ALTER INDEX ix_todos_owner_created_at_id RENAME TO ix_tasks_owner_created_at_id"
    )
    op.execute(
        "-- squawk-ignore renaming-object\nALTER TABLE tasks RENAME CONSTRAINT pk_todos TO pk_tasks"
    )
    op.execute(
        "-- squawk-ignore renaming-object\n"
        "ALTER TABLE tasks RENAME CONSTRAINT fk_todos_owner_id_users TO fk_tasks_owner_id_users"
    )
    op.add_column(
        "tasks", sa.Column("status", sa.String(length=32), server_default="TODO", nullable=False)
    )
    op.add_column("tasks", sa.Column("due_at", sa.DateTime(timezone=True), nullable=True))
    op.execute("UPDATE tasks SET status = 'DONE' WHERE completed")
    op.execute("-- squawk-ignore ban-drop-column\nALTER TABLE tasks DROP COLUMN completed")


def downgrade() -> None:
    """Downgrade schema."""
    op.add_column(
        "tasks", sa.Column("completed", sa.Boolean(), server_default=sa.false(), nullable=False)
    )
    op.execute("UPDATE tasks SET completed = true WHERE status = 'DONE'")
    op.alter_column("tasks", "completed", server_default=None)
    op.drop_column("tasks", "due_at")
    op.drop_column("tasks", "status")
    op.execute(
        "ALTER TABLE tasks RENAME CONSTRAINT fk_tasks_owner_id_users TO fk_todos_owner_id_users"
    )
    op.execute("ALTER TABLE tasks RENAME CONSTRAINT pk_tasks TO pk_todos")
    op.execute("ALTER INDEX ix_tasks_owner_created_at_id RENAME TO ix_todos_owner_created_at_id")
    op.rename_table("tasks", "todos")
