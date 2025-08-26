from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from backend.database import get_db
from backend.modules.crm.models import CrmTeamMember as CrmTeamMemberModel, CrmTeam
from backend.shared_models import User, Tenant
from backend.modules.crm.schemas import CrmTeamMemberCreate, CrmTeamMemberUpdate, CrmTeamMember
from backend.auth import get_current_user

router = APIRouter(prefix="/team-members", tags=["CRM Team Members"])

def get_tenant_id_from_token(request: Request) -> int:
    """Extract tenant_id from JWT token"""
    try:
        # First try to get from request state (set by auth middleware)
        if hasattr(request.state, 'tenant_id') and request.state.tenant_id:
            print(f"DEBUG: Got tenant_id from request state: {request.state.tenant_id}")
            return request.state.tenant_id
        
        # Fallback to JWT token parsing
        from jose import jwt
        from os import getenv
        
        SECRET_KEY = getenv("SECRET_KEY", "your-secret-key-here")
        ALGORITHM = getenv("ALGORITHM", "HS256")
        
        token = request.headers.get("authorization", "").replace("Bearer ", "")
        if not token:
            return None
            
        # Decode the JWT token
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        
        # Extract tenant_id from the token payload
        tenant_id = payload.get("tenant_id")
        
        print(f"DEBUG: Extracted tenant_id from token: {tenant_id}")
        return tenant_id
        
    except Exception as e:
        print(f"DEBUG: Error extracting tenant_id from token: {e}")
        return None

@router.get("/{team_id}", response_model=List[CrmTeamMember])
def get_team_members(team_id: str, db: Session = Depends(get_db), request: Request = None):
    """Get all members of a specific team"""
    print(f"DEBUG: get_team_members called with team_id: {team_id}, type: {type(team_id)}")
    tenant_id = get_tenant_id_from_token(request) if request else None
    
    # Try to parse team_id as integer, handle cases like "1:1"
    try:
        if ":" in str(team_id):
            team_id = str(team_id).split(":")[0]
        team_id_int = int(team_id)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail=f"Invalid team_id: {team_id}")
    
    query = db.query(CrmTeamMemberModel).filter(CrmTeamMemberModel.team_id == team_id_int)
    if tenant_id:
        query = query.filter(CrmTeamMemberModel.company_id == tenant_id)
    
    members = query.all()
    result = []
    
    for member in members:
        member_data = {
            "id": member.id,
            "team_id": member.team_id,
            "user_id": member.user_id,
            "company_id": member.company_id,
            "active": member.active,
            "skip_auto_assignment": member.skip_auto_assignment,
            "leads_count": member.leads_count,
            "max_leads": member.max_leads,
            "domain_rules": member.domain_rules,
            "create_date": member.create_date,
            "write_date": member.write_date,
            "create_uid": member.create_uid,
            "write_uid": member.write_uid,
            "user_name": member.user.username if member.user else None,
            "user_email": member.user.email if member.user else None,
            "team_name": member.team.name.get('en_US', '') if member.team and member.team.name else None,
            "company_name": member.company.name if member.company else None
        }
        result.append(member_data)
    
    return result

@router.post("/", response_model=CrmTeamMember)
def create_team_member(member: CrmTeamMemberCreate, db: Session = Depends(get_db), request: Request = None):
    """Add a new member to a team"""
    tenant_id = get_tenant_id_from_token(request) if request else None
    
    # Check if team exists
    team = db.query(CrmTeam).filter(CrmTeam.id == member.team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    # Check if user exists
    user = db.query(User).filter(User.id == member.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if member already exists
    existing_member = db.query(CrmTeamMemberModel).filter(
        CrmTeamMemberModel.team_id == member.team_id,
        CrmTeamMemberModel.user_id == member.user_id
    ).first()
    
    if existing_member:
        raise HTTPException(status_code=400, detail="User is already a member of this team")
    
    # Get tenant_id from token or fallback to team's company_id
    final_tenant_id = tenant_id
    if not final_tenant_id:
        final_tenant_id = team.company_id
    if not final_tenant_id:
        raise HTTPException(status_code=400, detail="Unable to determine tenant_id")
    
    print(f"DEBUG: Using tenant_id: {final_tenant_id}")
    
    # Create new team member
    db_member = CrmTeamMemberModel(
        team_id=member.team_id,
        user_id=member.user_id,
        company_id=final_tenant_id,
        active=member.active,
        skip_auto_assignment=member.skip_auto_assignment,
        leads_count=member.leads_count,
        max_leads=member.max_leads,
        domain_rules=member.domain_rules,
        create_uid=1,  # Replace with actual user ID from token
        write_uid=1    # Replace with actual user ID from token
    )
    
    db.add(db_member)
    db.commit()
    db.refresh(db_member)
    
    return {
        "id": db_member.id,
        "team_id": db_member.team_id,
        "user_id": db_member.user_id,
        "company_id": db_member.company_id,
        "active": db_member.active,
        "skip_auto_assignment": db_member.skip_auto_assignment,
        "leads_count": db_member.leads_count,
        "max_leads": db_member.max_leads,
        "domain_rules": db_member.domain_rules,
        "create_date": db_member.create_date,
        "write_date": db_member.write_date,
        "create_uid": db_member.create_uid,
        "write_uid": db_member.write_uid,
        "user_name": user.username,
        "user_email": user.email,
        "team_name": team.name.get('en_US', '') if team.name else None,
        "company_name": team.company.name if team.company else None
    }

@router.delete("/{member_id}")
def remove_team_member(member_id: int, db: Session = Depends(get_db), request: Request = None):
    """Remove a member from a team"""
    tenant_id = get_tenant_id_from_token(request) if request else None
    
    query = db.query(CrmTeamMemberModel).filter(CrmTeamMemberModel.id == member_id)
    if tenant_id:
        query = query.filter(CrmTeamMemberModel.company_id == tenant_id)
    
    member = query.first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    db.delete(member)
    db.commit()
    
    return {"message": "Team member removed successfully"}

@router.put("/{member_id}", response_model=CrmTeamMember)
def update_team_member(member_id: int, member_update: CrmTeamMemberUpdate, db: Session = Depends(get_db), request: Request = None):
    """Update a team member"""
    tenant_id = get_tenant_id_from_token(request) if request else None
    
    query = db.query(CrmTeamMemberModel).filter(CrmTeamMemberModel.id == member_id)
    if tenant_id:
        query = query.filter(CrmTeamMemberModel.company_id == tenant_id)
    
    member = query.first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    # Update fields
    update_data = member_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(member, field, value)
    
    member.write_date = datetime.utcnow()
    member.write_uid = 1  # Replace with actual user ID from token
    
    db.commit()
    db.refresh(member)
    
    return {
        "id": member.id,
        "team_id": member.team_id,
        "user_id": member.user_id,
        "company_id": member.company_id,
        "active": member.active,
        "skip_auto_assignment": member.skip_auto_assignment,
        "leads_count": member.leads_count,
        "max_leads": member.max_leads,
        "domain_rules": member.domain_rules,
        "create_date": member.create_date,
        "write_date": member.write_date,
        "create_uid": member.create_uid,
        "write_uid": member.write_uid,
        "user_name": member.user.username if member.user else None,
        "user_email": member.user.email if member.user else None,
        "team_name": member.team.name.get('en_US', '') if member.team and member.team.name else None,
        "company_name": member.company.name if member.company else None
    } 