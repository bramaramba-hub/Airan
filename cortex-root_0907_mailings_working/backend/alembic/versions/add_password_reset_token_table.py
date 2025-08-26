"""
Add sys_password_reset_tokens table for password reset tokens
"""
from alembic import op
import sqlalchemy as sa

def upgrade():
    op.create_table(
        'sys_password_reset_tokens',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('user_id', sa.Integer, sa.ForeignKey('sys_users.id'), nullable=False),
        sa.Column('token', sa.String(128), unique=True, nullable=False),
        sa.Column('expires_at', sa.TIMESTAMP, nullable=False),
        sa.Column('used', sa.Boolean, default=False),
        sa.Column('created_at', sa.TIMESTAMP, server_default=sa.text('CURRENT_TIMESTAMP')),
    )

def downgrade():
    op.drop_table('sys_password_reset_tokens') 