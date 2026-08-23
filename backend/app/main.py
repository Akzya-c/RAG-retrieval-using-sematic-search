import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.connection import init_db
from app.api.health import router as health_router
from app.api.repositories import router as repositories_router
from app.api.search import router as search_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("repomind")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing RepoMind database tables...")
    init_db()
    logger.info("RepoMind Backend started ready for zero-API local semantic retrieval.")
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Zero-API Semantic Code Retrieval Engine powered by local SentenceTransformers and pgvector",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(health_router, prefix="/api")
app.include_router(repositories_router, prefix="/api")
app.include_router(search_router, prefix="/api")

@app.get("/")
def root():
    return {
        "message": "RepoMind Semantic Code Retrieval Engine Backend is running.",
        "docs": "/docs",
        "health": "/api/health"
    }
