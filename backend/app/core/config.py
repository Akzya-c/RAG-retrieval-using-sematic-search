import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "RepoMind"
    API_V1_STR: str = "/api"
    
    # PostgreSQL with pgvector (fallback to SQLite if connection fails)
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/repomind"
    )
    
    # Embedding Model (Local Sentence Transformers)
    EMBEDDING_MODEL_NAME: str = os.getenv(
        "EMBEDDING_MODEL_NAME",
        "sentence-transformers/all-MiniLM-L6-v2"
    )
    EMBEDDING_DIMENSION: int = 384
    
    # Chunking configuration
    DEFAULT_CHUNK_SIZE: int = 100
    DEFAULT_CHUNK_OVERLAP: int = 20
    
    # Storage paths
    UPLOAD_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "uploads")
    EXTRACT_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "extracted_repos")
    
    # Retrieval
    DEFAULT_TOP_K: int = 5

    class Config:
        case_sensitive = True

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.EXTRACT_DIR, exist_ok=True)
