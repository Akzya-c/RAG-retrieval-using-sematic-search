from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

# --- Repository Schemas ---

class RepositoryBase(BaseModel):
    name: str

class RepositoryCreate(RepositoryBase):
    pass

class RepositoryResponse(BaseModel):
    id: str
    name: str
    created_at: datetime
    status: str
    file_count: int
    line_count: int
    chunk_count: int
    language_stats: Dict[str, int] = Field(default_factory=dict)
    error_message: Optional[str] = None

    class Config:
        from_attributes = True

# --- File Tree & Source File Schemas ---

class SourceFileResponse(BaseModel):
    id: str
    repository_id: str
    path: str
    language: str
    line_count: int
    size_bytes: int

    class Config:
        from_attributes = True

class FileTreeNode(BaseModel):
    name: str
    path: str
    type: str  # "file" or "directory"
    language: Optional[str] = None
    line_count: Optional[int] = None
    children: Optional[List['FileTreeNode']] = None

FileTreeNode.model_rebuild()

class FileContentResponse(BaseModel):
    path: str
    language: str
    content: str
    line_count: int

# --- Indexing & Progress Schemas ---

class IndexingStep(BaseModel):
    step: str
    status: str  # "pending", "in_progress", "completed", "error"
    message: str
    count: Optional[int] = None

class IndexingProgressResponse(BaseModel):
    repository_id: str
    status: str
    steps: List[IndexingStep]
    error_message: Optional[str] = None

# --- Search Schemas ---

class SearchRequest(BaseModel):
    query: str
    top_k: int = Field(default=5, ge=1, le=50)

class SearchResultItem(BaseModel):
    file_path: str
    language: str
    start_line: int
    end_line: int
    content: str
    similarity: float

class SearchResponse(BaseModel):
    query: str
    repository_id: str
    top_k: int
    results: List[SearchResultItem]
    execution_time_ms: float

class SearchHistoryItem(BaseModel):
    id: str
    query: str
    created_at: datetime
    results_count: int

    class Config:
        from_attributes = True
