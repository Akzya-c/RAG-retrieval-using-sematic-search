import os
import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

logger = logging.getLogger(__name__)

Base = declarative_base()

# Attempt to connect to PostgreSQL, fallback to SQLite if PostgreSQL fails
is_postgres = False
engine = None

try:
    if settings.DATABASE_URL.startswith("postgres"):
        temp_engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
        with temp_engine.connect() as conn:
            # Try enabling pgvector extension
            try:
                conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector;"))
                conn.commit()
                logger.info("pgvector extension verified on PostgreSQL.")
            except Exception as ext_err:
                logger.warning(f"Could not create vector extension: {ext_err}")
        engine = temp_engine
        is_postgres = True
        logger.info(f"Connected to PostgreSQL database at {settings.DATABASE_URL.split('@')[-1]}")
except Exception as e:
    logger.warning(f"PostgreSQL connection failed ({e}). Falling back to local SQLite database.")

if engine is None:
    sqlite_path = os.path.join(settings.EXTRACT_DIR, "..", "repomind.db")
    sqlite_url = f"sqlite:///{os.path.abspath(sqlite_path)}"
    engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    is_postgres = False
    logger.info(f"Using SQLite database at {sqlite_url}")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
