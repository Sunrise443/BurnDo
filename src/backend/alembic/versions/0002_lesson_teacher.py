"""Store the teacher on a lesson."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002_lesson_teacher"
down_revision: str | None = "0001_initial"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "lessons",
        sa.Column("teacher", sa.String(length=200), nullable=False, server_default=""),
    )
    op.alter_column("lessons", "teacher", server_default=None)


def downgrade() -> None:
    op.drop_column("lessons", "teacher")
