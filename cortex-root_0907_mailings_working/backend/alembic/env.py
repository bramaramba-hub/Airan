from alembic import context
from backend.database import DATABASE_URL

config = context.config
config.set_main_option('sqlalchemy.url', DATABASE_URL)