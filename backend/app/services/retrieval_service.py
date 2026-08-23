import time
import logging
from typing import List, Dict, Any, Tuple
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.core.config import settings
from app.database.connection import is_postgres
from app.database.models import CodeChunk, SearchHistory
from app.services.embedding_service import embedding_service
from app.schemas.schemas import SearchResponse, SearchResultItem

logger = logging.getLogger(__name__)

class RetrievalService:
    @staticmethod
    def search_repository(
        db: Session,
        repo_id: str,
        query: str,
        top_k: int = settings.DEFAULT_TOP_K
    ) -> SearchResponse:
        """
        Execute semantic code search on an indexed repository.
        1. Convert natural-language query to local embedding vector.
        2. Query vector database using cosine similarity.
        3. Rank and return top-K retrieved code chunks with metadata citations.
        """
        start_time = time.time()
        
        if not query or not query.strip():
            return SearchResponse(
                query="",
                repository_id=repo_id,
                top_k=top_k,
                results=[],
                execution_time_ms=0.0
            )

        # Generate query embedding locally
        query_vector = embedding_service.embed_text(query)

        results: List[SearchResultItem] = []

        if is_postgres:
            try:
                # Use pgvector cosine distance operator <=>
                # 1 - (embedding <=> query_vec) gives cosine similarity
                sql = text("""
                    SELECT 
                        file_path, 
                        language, 
                        start_line, 
                        end_line, 
                        content, 
                        1 - (embedding <=> :query_vec) AS similarity
                    FROM code_chunks
                    WHERE repository_id = :repo_id
                    ORDER BY embedding <=> :query_vec
                    LIMIT :top_k
                """)
                res = db.execute(sql, {
                    "repo_id": repo_id,
                    "query_vec": f"[{','.join(map(str, query_vector))}]",
                    "top_k": top_k
                }).fetchall()

                for row in res:
                    similarity_score = round(float(row.similarity), 4)
                    results.append(SearchResultItem(
                        file_path=row.file_path,
                        language=row.language,
                        start_line=row.start_line,
                        end_line=row.end_line,
                        content=row.content,
                        similarity=max(0.0, min(1.0, similarity_score))
                    ))
            except Exception as e:
                logger.warning(f"PostgreSQL pgvector query failed: {e}. Falling back to in-memory vector search.")
                results = RetrievalService._fallback_vector_search(db, repo_id, query_vector, top_k)
        else:
            results = RetrievalService._fallback_vector_search(db, repo_id, query_vector, top_k)

        # Record in search history
        try:
            history_entry = SearchHistory(
                repository_id=repo_id,
                query=query.strip(),
                results_count=len(results)
            )
            db.add(history_entry)
            db.commit()
        except Exception as e:
            logger.warning(f"Failed to record search history: {e}")
            db.rollback()

        elapsed_ms = round((time.time() - start_time) * 1000, 2)

        return SearchResponse(
            query=query,
            repository_id=repo_id,
            top_k=top_k,
            results=results,
            execution_time_ms=elapsed_ms
        )

    @staticmethod
    def _fallback_vector_search(
        db: Session,
        repo_id: str,
        query_vector: List[float],
        top_k: int
    ) -> List[SearchResultItem]:
        """In-memory cosine similarity search using NumPy when pgvector is unavailable or in fallback mode."""
        chunks = db.query(CodeChunk).filter(CodeChunk.repository_id == repo_id).all()
        if not chunks:
            return []

        q_vec = np.array(query_vector, dtype=np.float32)
        q_norm = np.linalg.norm(q_vec)
        if q_norm == 0:
            return []

        scored_chunks: List[Tuple[float, CodeChunk]] = []

        for chunk in chunks:
            if chunk.embedding is None:
                continue
            
            c_vec = np.array(chunk.embedding, dtype=np.float32)
            c_norm = np.linalg.norm(c_vec)
            if c_norm == 0:
                continue

            # Cosine similarity = dot(A, B) / (||A|| * ||B||)
            sim = float(np.dot(q_vec, c_vec) / (q_norm * c_norm))
            scored_chunks.append((sim, chunk))

        # Sort descending by similarity
        scored_chunks.sort(key=lambda x: x[0], reverse=True)

        results = []
        for sim, chunk in scored_chunks[:top_k]:
            results.append(SearchResultItem(
                file_path=chunk.file_path,
                language=chunk.language,
                start_line=chunk.start_line,
                end_line=chunk.end_line,
                content=chunk.content,
                similarity=round(float(sim), 4)
            ))

        return results

retrieval_service = RetrievalService()
