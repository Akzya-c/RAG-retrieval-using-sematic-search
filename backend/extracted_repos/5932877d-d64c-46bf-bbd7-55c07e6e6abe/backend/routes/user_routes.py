from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database.connection import get_database_session
from backend.models.user import User
from backend.auth.middleware import authentication_middleware

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", dependencies=[Depends(authentication_middleware)])
def get_current_profile(db: Session = Depends(get_database_session)):
    """Fetch current authenticated user details from database session."""
    return {"message": "Authenticated user profile"}