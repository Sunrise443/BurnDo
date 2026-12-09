"""Remember whether a task deadline includes a clock time."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0004_task_deadline_time"
down_revision: str | None = "0003_group_pair_slots"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "tasks",
        sa.Column("deadline_has_time", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.alter_column("tasks", "deadline_has_time", server_default=None)


def downgrade() -> None:
    op.drop_column("tasks", "deadline_has_time")
