"""add_admin_reply_to_enquiries

Revision ID: 003_add_admin_reply_to_enquiries
Revises: 002_extend_shop_settings
Create Date: 2026-05-01 10:09:47.524257

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '003_add_admin_reply_to_enquiries'
down_revision: Union[str, None] = '002_extend_shop_settings'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('product_enquiries', sa.Column('admin_reply', sa.Text(), nullable=True))
    op.add_column(
        'product_enquiries',
        sa.Column('replied_at', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('product_enquiries', 'replied_at')
    op.drop_column('product_enquiries', 'admin_reply')
