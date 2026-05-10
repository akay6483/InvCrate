"""add rejected reservation status

Revision ID: 004_add_rejected_status
Revises: 003_add_admin_reply_to_enquiries
Create Date: 2026-05-09 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = "004_add_rejected_status"
down_revision: Union[str, None] = "003_add_admin_reply_to_enquiries"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE reservation_status ADD VALUE IF NOT EXISTS 'rejected'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values without rebuilding the type.
    pass
