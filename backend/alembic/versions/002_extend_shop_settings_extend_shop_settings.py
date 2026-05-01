"""extend_shop_settings

Revision ID: 002_extend_shop_settings
Revises: 2ac5c60f4082
Create Date: 2026-05-01 10:09:41.827346

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '002_extend_shop_settings'
down_revision: Union[str, None] = '2ac5c60f4082'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('shop_settings', sa.Column('tagline', sa.String(length=300), nullable=True))
    op.add_column('shop_settings', sa.Column('address', sa.Text(), nullable=True))
    op.add_column('shop_settings', sa.Column('phone', sa.String(length=30), nullable=True))
    op.add_column('shop_settings', sa.Column('opening_hours', sa.String(length=500), nullable=True))
    op.add_column('shop_settings', sa.Column('maps_url', sa.String(length=500), nullable=True))
    op.add_column('shop_settings', sa.Column('about', sa.Text(), nullable=True))
    op.add_column('shop_settings', sa.Column('logo_path', sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column('shop_settings', 'logo_path')
    op.drop_column('shop_settings', 'about')
    op.drop_column('shop_settings', 'maps_url')
    op.drop_column('shop_settings', 'opening_hours')
    op.drop_column('shop_settings', 'phone')
    op.drop_column('shop_settings', 'address')
    op.drop_column('shop_settings', 'tagline')
