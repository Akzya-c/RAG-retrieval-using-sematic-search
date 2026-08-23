from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Repository, SearchHistory
from app.schemas.schemas import SearchRequest, SearchResponse, SearchHistoryItem
from app.services.retrieval_service import retrieval_service

router = APIRouter(prefix="/repositories", tags=["Search"])

@router.post("/{repo_id}/search", response_model=SearchResponse)
def search_repository_endpoint(
    repo_id: str,
    search_req: SearchRequest,
    db: Session = Depends(get_db)
):
    """
    Perform local semantic code retrieval using SentenceTransformer embeddings + vector similarity.
    Returns ranked code chunks with similarity scores and line citations.
    """
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    if repo.status != "indexed":
        raise HTTPException(
            status_code=400,
            detail=f"Repository is not indexed yet. Current status: '{repo.status}'"
        )

    if not search_req.query or not search_req.query.strip():
        raise HTTPException(status_code=400, detail="Search query cannot be empty.")

    try:
        response = retrieval_service.search_repository(
            db=db,
            repo_id=repo_id,
            query=search_req.query,
            top_k=search_req.top_k
        )
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search retrieval error: {str(e)}")

@router.get("/{repo_id}/search-history", response_model=List[SearchHistoryItem])
def get_search_history(repo_id: str, db: Session = Depends(get_db)):
    """Retrieve recent semantic search queries for this repository."""
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    history = db.query(SearchHistory)\
        .filter(SearchHistory.repository_id == repo_id)\
        .order_by(SearchHistory.created_at.desc())\
        .limit(20)\
        .all()

    return history
