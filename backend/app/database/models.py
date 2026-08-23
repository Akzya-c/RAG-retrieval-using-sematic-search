import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Text, DateTime, ForeignKey, Float, JSON
from sqlalchemy.orm import relationship
from app.database.connection import Base, is_postgres
from app.core.config import settings

# If pgvector is installed and we are on postgres, use Vector column type
try:
    if is_postgres:
        from pgvector.sqlalchemy import Vector
        VectorType = Vector(settings.EMBEDDING_DIMENSION)
    else:
        VectorType = JSON
except ImportError:
    VectorType = JSON


class Repository(Base):
    __tablename__ = "repositories"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String(50), default="uploaded")  # uploaded, scanning, chunking, embedding, indexed, failed
    file_count = Column(Integer, default=0)
    line_count = Column(Integer, default=0)
    chunk_count = Column(Integer, default=0)
    language_stats = Column(JSON, default=dict)  # {"python": 15, "typescript": 10}
    error_message = Column(Text, nullable=True)

    files = relationship("SourceFile", back_populates="repository", cascade="all, delete-orphan")
    chunks = relationship("CodeChunk", back_populates="repository", cascade="all, delete-orphan")
    searches = relationship("SearchHistory", back_populates="repository", cascade="all, delete-orphan")


class SourceFile(Base):
    __tablename__ = "files"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    repository_id = Column(String(36), ForeignKey("repositories.id", ondelete="CASCADE"), nullable=False)
    path = Column(String(1024), nullable=False)
    language = Column(String(50), nullable=False)
    line_count = Column(Integer, default=0)
    size_bytes = Column(Integer, default=0)

    repository = relationship("Repository", back_populates="files")
    chunks = relationship("CodeChunk", back_populates="file", cascade="all, delete-orphan")


class CodeChunk(Base):
    __tablename__ = "code_chunks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    repository_id = Column(String(36), ForeignKey("repositories.id", ondelete="CASCADE"), nullable=False)
    file_id = Column(String(36), ForeignKey("files.id", ondelete="CASCADE"), nullable=False)
    file_path = Column(String(1024), nullable=False)
    language = Column(String(50), nullable=False)
    content = Column(Text, nullable=False)
    start_line = Column(Integer, nullable=False)
    end_line = Column(Integer, nullable=False)
    chunk_index = Column(Integer, nullable=False)
    embedding = Column(VectorType, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    repository = relationship("Repository", back_populates="chunks")
    file = relationship("SourceFile", back_populates="chunks")


class SearchHistory(Base):
    __tablename__ = "search_history"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    repository_id = Column(String(36), ForeignKey("repositories.id", ondelete="CASCADE"), nullable=False)
    query = Column(Text, nullable=False)
    results_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    repository = relationship("Repository", back_populates="searches")
