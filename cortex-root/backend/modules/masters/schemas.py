from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import datetime

# Country schemas
class CountryResponse(BaseModel):
    id: int
    code: Optional[str] = None
    name: Optional[Dict[str, Any]] = None  # JSONB field for multilingual names
    active: Optional[bool] = True  # Active status field
    
    class Config:
        from_attributes = True

# State schemas
class StateBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="State name")
    country_id: int = Field(..., description="Country ID")
    active: bool = Field(default=True, description="Active status")

class StateCreate(StateBase):
    pass

class StateUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255, description="State name")
    country_id: Optional[int] = Field(None, description="Country ID")
    active: Optional[bool] = Field(None, description="Active status")

class StateResponse(StateBase):
    id: int
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None
    
    # Country information for display
    country_name: Optional[str] = None
    country_code: Optional[str] = None
    
    class Config:
        from_attributes = True 