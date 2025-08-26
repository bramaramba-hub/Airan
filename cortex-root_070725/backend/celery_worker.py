from celery import Celery
import os

# Use environment variable or default to localhost
REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')

celery_app = Celery('cortex_backend', broker=REDIS_URL)

celery_app.conf.update(
    result_backend=REDIS_URL,
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
) 