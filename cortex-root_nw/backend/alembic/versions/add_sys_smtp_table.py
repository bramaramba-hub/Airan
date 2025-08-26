"""
Add sys_smtp table for SMTP configuration
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'add_sys_smtp_table'
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    op.create_table(
        'sys_smtp',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('host', sa.String(255), nullable=False),
        sa.Column('port', sa.Integer, nullable=False),
        sa.Column('username', sa.String(255), nullable=False),
        sa.Column('password', sa.String(255), nullable=False),
        sa.Column('use_tls', sa.Boolean, default=True),
        sa.Column('use_ssl', sa.Boolean, default=False),
        sa.Column('from_email', sa.String(255), nullable=False),
        sa.Column('is_active', sa.Boolean, default=True),
        sa.Column('created_at', sa.TIMESTAMP, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('updated_at', sa.TIMESTAMP, server_default=sa.text('CURRENT_TIMESTAMP'), onupdate=sa.text('CURRENT_TIMESTAMP')),
    )

def downgrade():
    op.drop_table('sys_smtp') 