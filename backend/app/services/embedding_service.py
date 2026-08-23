import logging
from typing import List
import numpy as np
from app.core.config import settings

logger = logging.getLogger(__name__)

class EmbeddingService:
    _instance = None
    _model = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(EmbeddingService, cls).__new__(cls)
        return cls._instance

    @property
    def model(self):
        if self._model is None:
            logger.info(f"Loading local SentenceTransformer model: {settings.EMBEDDING_MODEL_NAME}...")
            try:
                from sentence_transformers import SentenceTransformer
                self._model = SentenceTransformer(settings.EMBEDDING_MODEL_NAME)
                logger.info("SentenceTransformer model loaded successfully on local CPU.")
            except Exception as e:
                logger.error(f"Failed to load SentenceTransformer: {e}")
                raise RuntimeError(
                    f"Could not load local embedding model '{settings.EMBEDDING_MODEL_NAME}'. "
                    f"Ensure sentence-transformers is installed. Error: {e}"
                )
        return self._model

    def embed_text(self, text: str) -> List[float]:
        """Generate embedding vector for a single text string (e.g. query)."""
        if not text or not text.strip():
            return [0.0] * settings.EMBEDDING_DIMENSION
        
        # normalize_embeddings=True ensures cosine similarity is directly dot product
        embedding = self.model.encode(text, normalize_embeddings=True, show_progress_bar=False)
        return embedding.tolist()

    def embed_documents(self, documents: List[str], batch_size: int = 32) -> List[List[float]]:
        """Generate embedding vectors for a list of document/code chunks in batches."""
        if not documents:
            return []
        
        cleaned_docs = [doc if doc and doc.strip() else " " for doc in documents]
        embeddings = self.model.encode(
            cleaned_docs,
            batch_size=batch_size,
            normalize_embeddings=True,
            show_progress_bar=len(documents) > 50
        )
        return embeddings.tolist()

embedding_service = EmbeddingService()
