"""add parent_id to menu items

Revision ID: add_parent_id
Revises: add_parent_sort_order
Create Date: 2024-03-22

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_parent_id'
down_revision = 'add_parent_sort_order'
branch_labels = None
depends_on = None


def upgrade():
    # Add parent_id column
    op.add_column('sys_menu_items', sa.Column('parent_id', sa.Integer(), nullable=True))
    
    # Add foreign key constraint
    op.create_foreign_key(
        'fk_menu_items_parent_id',
        'sys_menu_items',
        'sys_menu_items',
        ['parent_id'],
        ['id']
    )

    # Migrate data from parent_code to parent_id
    op.execute("""
        UPDATE sys_menu_items child
        SET parent_id = parent.id
        FROM sys_menu_items parent
        WHERE child.parent_code = parent.code
    """)


def downgrade():
    # Remove foreign key constraint
    op.drop_constraint('fk_menu_items_parent_id', 'sys_menu_items', type_='foreignkey')
    
    # Remove parent_id column
    op.drop_column('sys_menu_items', 'parent_id') 