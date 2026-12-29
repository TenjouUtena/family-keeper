"""preserve_family_content_on_user_delete

Keep shared lists, schedules and attachments when the user who created them is deleted.

Revision ID: i0j1k2l3m4n5
Revises: h9i0j1k2l3m4
Create Date: 2026-12-29 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "i0j1k2l3m4n5"
down_revision: Union[str, None] = "h9i0j1k2l3m4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

COLUMNS = (
    ("family_lists", "created_by"),
    ("family_schedules", "created_by"),
    ("item_attachments", "uploaded_by"),
)


def upgrade() -> None:
    for table, column in COLUMNS:
        constraint = f"{table}_{column}_fkey"
        op.drop_constraint(constraint, table, type_="foreignkey")
        op.alter_column(table, column, existing_type=sa.Uuid(), nullable=True)
        op.create_foreign_key(
            constraint, table, "users", [column], ["id"], ondelete="SET NULL"
        )


def downgrade() -> None:
    # Fails if any rows have a NULL owner: they must be reassigned by hand
    # first, rather than silently deleting family content here.
    for table, column in COLUMNS:
        constraint = f"{table}_{column}_fkey"
        op.drop_constraint(constraint, table, type_="foreignkey")
        op.alter_column(table, column, existing_type=sa.Uuid(), nullable=False)
        op.create_foreign_key(
            constraint, table, "users", [column], ["id"], ondelete="CASCADE"
        )
