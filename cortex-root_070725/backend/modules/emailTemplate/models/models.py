from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text, TIMESTAMP, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from backend.database import Base
from backend.shared_models import EmailTemplate

# This file can contain additional email template related models if needed
# For now, we're using the EmailTemplate model from shared_models 