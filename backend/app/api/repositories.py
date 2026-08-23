import os
import shutil
import uuid
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.connection import get_db
from app.database.models import Repository, SourceFile, CodeChunk
from app.schemas.schemas import (
    RepositoryResponse,
    FileTreeNode,
    FileContentResponse,
    IndexingProgressResponse,
    IndexingStep
)
from app.services.repository_service import repository_service
from app.utils.demo_repo import create_demo_repository_archive

router = APIRouter(prefix="/repositories", tags=["Repositories"])

@router.get("", response_model=List[RepositoryResponse])
def list_repositories(db: Session = Depends(get_db)):
    """List all indexed/uploaded repositories."""
    repos = db.query(Repository).order_by(Repository.created_at.desc()).all()
    return repos

@router.post("/upload", response_model=RepositoryResponse)
async def upload_repository_zip(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload a ZIP archive of a source-code repository.
    Extracts the archive and creates a new repository entry.
    """
    if not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip files are supported.")

    repo_id = str(uuid.uuid4())
    repo_name = os.path.splitext(file.filename)[0]

    # Save ZIP locally
    zip_path = os.path.join(settings.UPLOAD_DIR, f"{repo_id}.zip")
    with open(zip_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Extract ZIP
    try:
        repository_service.extract_zip(zip_path, repo_id)
    except Exception as e:
        if os.path.exists(zip_path):
            os.remove(zip_path)
        raise HTTPException(status_code=400, detail=f"Failed to extract ZIP archive: {str(e)}")

    # Quick pre-scan to compute file count and language breakdown
    scanned_files, language_stats, total_lines = repository_service.scan_repository_files(repo_id)

    new_repo = Repository(
        id=repo_id,
        name=repo_name,
        status="uploaded",
        file_count=len(scanned_files),
        line_count=total_lines,
        chunk_count=0,
        language_stats=language_stats
    )
    db.add(new_repo)
    db.commit()
    db.refresh(new_repo)

    return new_repo

@router.post("/demo", response_model=RepositoryResponse)
def create_demo_repository(db: Session = Depends(get_db)):
    """Create and index a realistic demo repository with authentication, routes, database, and UI code."""
    repo_id = str(uuid.uuid4())
    repo_name = "CloudSaaS-Demo"

    zip_path = os.path.join(settings.UPLOAD_DIR, f"{repo_id}.zip")
    create_demo_repository_archive(zip_path)
    repository_service.extract_zip(zip_path, repo_id)

    scanned_files, language_stats, total_lines = repository_service.scan_repository_files(repo_id)

    repo = Repository(
        id=repo_id,
        name=repo_name,
        status="uploaded",
        file_count=len(scanned_files),
        line_count=total_lines,
        chunk_count=0,
        language_stats=language_stats
    )
    db.add(repo)
    db.commit()
    db.refresh(repo)

    # Automatically trigger indexing for seamless demo experience
    indexed_repo = repository_service.index_repository(db, repo_id)
    return indexed_repo

@router.post("/{repo_id}/index", response_model=RepositoryResponse)
def index_repository_endpoint(
    repo_id: str,
    db: Session = Depends(get_db)
):
    """
    Run full chunking, embedding generation, and vector indexing on the repository.
    """
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    try:
        updated_repo = repository_service.index_repository(db, repo_id)
        return updated_repo
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Indexing failed: {str(e)}")

@router.get("/{repo_id}", response_model=RepositoryResponse)
def get_repository(repo_id: str, db: Session = Depends(get_db)):
    """Get repository metadata and indexing status."""
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")
    return repo

@router.get("/{repo_id}/files", response_model=List[FileTreeNode])
def get_repository_files(repo_id: str, db: Session = Depends(get_db)):
    """Get full hierarchical file explorer tree for the repository."""
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    tree = repository_service.get_file_tree(repo_id)
    return tree

@router.get("/{repo_id}/files/{file_path:path}", response_model=FileContentResponse)
def get_file_content(repo_id: str, file_path: str, db: Session = Depends(get_db)):
    """Fetch raw code content of a specific file inside the repository for the code viewer."""
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    file_data = repository_service.read_file_content(repo_id, file_path)
    if not file_data:
        raise HTTPException(status_code=404, detail=f"File '{file_path}' not found in repository.")

    return FileContentResponse(**file_data)
