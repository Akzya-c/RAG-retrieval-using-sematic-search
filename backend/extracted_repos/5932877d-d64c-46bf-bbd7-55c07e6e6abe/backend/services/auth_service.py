import hashlib
from typing import Optional
from sqlalchemy.orm import Session
from backend.models.user import User
from backend.auth.jwt_handler import create_access_token

class AuthService:
    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        return hashlib.sha256(plain_password.encode()).hexdigest() == hashed_password

    @staticmethod
    def hash_password(password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()

    @staticmethod
    def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
        user = db.query(User).filter(User.email == email, User.is_active == True).first()
        if not user or not AuthService.verify_password(password, user.hashed_password):
            return None
        return user