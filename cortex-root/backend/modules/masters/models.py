from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base
from backend.shared_models import User

class ResState(Base):
    __tablename__ = "res_states"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    code = Column(String(10), nullable=False)
    country_id = Column(Integer, ForeignKey("res_country.id"), nullable=False)
    active = Column(Boolean, default=True)
    create_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    write_uid = Column(Integer, ForeignKey("sys_users.id"), nullable=True)
    create_date = Column(DateTime(timezone=True), server_default=func.now())
    write_date = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    country = relationship("ResCountry", back_populates="states")
    create_user = relationship("User", foreign_keys=[create_uid])
    write_user = relationship("User", foreign_keys=[write_uid])

    def __repr__(self):
        return f"<ResState {self.name}>"

# Note: ResCountry model would need to be defined separately or imported
# This is a placeholder for the relationship
class ResCountry(Base):
    __tablename__ = "res_country"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(2), unique=True, nullable=True)
    name = Column(Text, nullable=False)  # JSONB field for multilingual names
    active = Column(Boolean, default=True)  # Active status field
    
    # Relationship to states
    states = relationship("ResState", back_populates="country")
    
    def __repr__(self):
        return f"<ResCountry {self.code}>" 