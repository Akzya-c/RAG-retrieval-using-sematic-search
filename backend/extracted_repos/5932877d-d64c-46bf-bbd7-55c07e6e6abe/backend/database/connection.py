from sqlalchemy import create_engine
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
    """Dependency provider for transactional database sessions."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()