"""add parent_sort_order to menu items

Revision ID: add_parent_sort_order
Revises: 
Create Date: 2024-03-21

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_parent_sort_order'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    # Add parent_sort_order column with default value 0
    op.add_column('sys_menu_items', sa.Column('parent_sort_order', sa.Integer(), server_default='0', nullable=False))


def downgrade():
    # Remove parent_sort_order column
    op.drop_column('sys_menu_items', 'parent_sort_order') 