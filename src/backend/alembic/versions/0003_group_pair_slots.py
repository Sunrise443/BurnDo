"""Store the group's lesson pair times."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0003_group_pair_slots"
down_revision: str | None = "0002_lesson_teacher"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "study_groups",
        sa.Column("pair_slots", sa.Text(), nullable=False, server_default="[]"),
    )
    op.alter_column("study_groups", "pair_slots", server_default=None)


def downgrade() -> None:
    op.drop_column("study_groups", "pair_slots")
