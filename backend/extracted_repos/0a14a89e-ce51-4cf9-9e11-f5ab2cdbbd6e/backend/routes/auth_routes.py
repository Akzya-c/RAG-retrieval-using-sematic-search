from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from backend.database.connection import get_database_session
from backend.services.auth_service import AuthService
from backend.auth.jwt_handler import create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/login")
def login(creds: LoginRequest, db: Session = Depends(get_database_session)):
    """Handle user login and issue JWT bearer tokens."""
    user = AuthService.authenticate_user(db, creds.email, creds.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": "admin" if user.is_admin else "user"})
    return {"access_token": token, "token_type": "bearer"}