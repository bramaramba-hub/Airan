from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'add_body_json_and_template_id_to_mailing_mailing'
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    op.add_column('mailing_mailing', sa.Column('body_json', sa.JSON(), nullable=True))
    op.add_column('mailing_mailing', sa.Column('email_template_id', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_email_template_id', 'mailing_mailing', 'email_templates', ['email_template_id'], ['id'])

def downgrade():
    op.drop_constraint('fk_email_template_id', 'mailing_mailing', type_='foreignkey')
    op.drop_column('mailing_mailing', 'email_template_id')
    op.drop_column('mailing_mailing', 'body_json') 