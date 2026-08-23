import os
import shutil
import zipfile
from typing import Dict

DEMO_FILES: Dict[str, str] = {
    "README.md": """# Enterprise SaaS Platform

A multi-tenant cloud application featuring authentication, user management, database pooling, and reactive UI components.

## Architecture
- Backend: FastAPI, SQLAlchemy, PostgreSQL, JWT Authentication
- Frontend: Next.js, React, Tailwind CSS
- Services: Background jobs, Email notifications, Metrics collection
""",

    "backend/core/config.py": """import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "CloudSaaS Core"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super-secret-key-32-chars-long")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://app_user:pass@localhost:5432/saas_db")
    MAX_CONNECTIONS: int = 20

settings = Settings()
""",

    "backend/auth/jwt_handler.py": """from datetime import datetime, timedelta
from typing import Optional, Dict, Any
import jwt
from backend.core.config import settings

def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    \"\"\"Generate a signed JWT access token for user authentication.\"\"\"
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "iat": datetime.utcnow()})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    \"\"\"Validate and decode JWT payload, returning user claims.\"\"\"
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None
""",

    "backend/auth/middleware.py": """from fastapi import Request, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from backend.auth.jwt_handler import decode_access_token

security = HTTPBearer()

async def authentication_middleware(request: Request):
    \"\"\"Inspect incoming HTTP requests and verify Bearer authorization token.\"\"\"
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or malformed Bearer authentication credentials"
        )
    
    token = auth_header.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token"
        )
        
    request.state.user_id = payload.get("sub")
    request.state.user_role = payload.get("role", "user")
    return payload
""",

    "backend/database/connection.py": """from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from backend.core.config import settings

# Initialize PostgreSQL connection pool
engine = create_engine(
    settings.DATABASE_URL,
    pool_size=settings.MAX_CONNECTIONS,
    max_overflow=10,
    pool_recycle=3600,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_database_session():
    \"\"\"Dependency provider for transactional database sessions.\"\"\"
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
""",

    "backend/models/user.py": """from datetime import datetime
from sqlalchemy import Column, String, Integer, Boolean, DateTime
from backend.database.connection import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
""",

    "backend/services/auth_service.py": """import hashlib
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
""",

    "backend/routes/auth_routes.py": """from fastapi import APIRouter, Depends, HTTPException, status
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
    \"\"\"Handle user login and issue JWT bearer tokens.\"\"\"
    user = AuthService.authenticate_user(db, creds.email, creds.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": "admin" if user.is_admin else "user"})
    return {"access_token": token, "token_type": "bearer"}
""",

    "backend/routes/user_routes.py": """from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database.connection import get_database_session
from backend.models.user import User
from backend.auth.middleware import authentication_middleware

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", dependencies=[Depends(authentication_middleware)])
def get_current_profile(db: Session = Depends(get_database_session)):
    \"\"\"Fetch current authenticated user details from database session.\"\"\"
    return {"message": "Authenticated user profile"}
""",

    "frontend/components/Navbar.tsx": """import React from 'react';
import Link from 'next/link';

export const Navbar = ({ user }: { user?: { name: string; email: string } }) => {
  return (
    <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4 bg-zinc-950">
      <div className="flex items-center gap-3">
        <span className="font-bold text-white tracking-tight text-lg">CloudSaaS</span>
      </div>
      <div className="flex items-center gap-4">
        {user ? (
          <span className="text-sm text-zinc-400">{user.email}</span>
        ) : (
          <Link href="/login" className="px-4 py-2 text-sm bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-500">
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
};
""",

    "frontend/components/AuthModal.tsx": """import React, { useState } from 'react';

export const AuthModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (data.access_token) {
      localStorage.setItem('auth_token', data.access_token);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl w-full max-w-md">
        <h2 className="text-xl font-semibold text-white mb-4">Account Login</h2>
        <input 
          type="email" 
          placeholder="Email address" 
          value={email} 
          onChange={e => setEmail(e.target.value)} 
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-white mb-3" 
        />
        <input 
          type="password" 
          placeholder="Password" 
          value={password} 
          onChange={e => setPassword(e.target.value)} 
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-white mb-4" 
        />
        <button type="submit" className="w-full py-2.5 bg-blue-600 rounded-lg text-white font-medium">
          Sign In
        </button>
      </form>
    </div>
  );
};
"""
}

def create_demo_repository_archive(output_zip_path: str) -> str:
    """Pack sample realistic source code files into a ZIP archive for demonstration."""
    os.makedirs(os.path.dirname(output_zip_path), exist_ok=True)
    with zipfile.ZipFile(output_zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for file_path, content in DEMO_FILES.items():
            zipf.writestr(file_path, content.strip())
    return output_zip_path
