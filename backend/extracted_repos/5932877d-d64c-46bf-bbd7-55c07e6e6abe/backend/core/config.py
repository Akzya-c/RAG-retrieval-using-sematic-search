import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "CloudSaaS Core"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super-secret-key-32-chars-long")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://app_user:pass@localhost:5432/saas_db")
    MAX_CONNECTIONS: int = 20

settings = Settings()