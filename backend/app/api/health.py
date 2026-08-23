from fastapi import APIRouter
from app.core.config import settings
from app.database.connection import is_postgres

router = APIRouter(tags=["Health"])

@router.get("/health")
def health_check():
    """Check health and backend status of RepoMind retrieval engine."""
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "embedding_model": settings.EMBEDDING_MODEL_NAME,
        "embedding_dimension": settings.EMBEDDING_DIMENSION,
        "database": "postgresql+pgvector" if is_postgres else "sqlite_vector_fallback",
        "zero_api_requirement": True
    }
