from typing import List, Dict, Any
from app.core.config import settings

class ChunkingService:
    def __init__(self, chunk_size: int = settings.DEFAULT_CHUNK_SIZE, chunk_overlap: int = settings.DEFAULT_CHUNK_OVERLAP):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def chunk_file_content(
        self,
        file_path: str,
        content: str,
        language: str,
        chunk_size: int = None,
        chunk_overlap: int = None
    ) -> List[Dict[str, Any]]:
        """
        Split a file's content into overlapping line-based code chunks.
        Line numbers are 1-indexed (e.g. lines 1..100, 81..180).
        """
        size = chunk_size if chunk_size is not None else self.chunk_size
        overlap = chunk_overlap if chunk_overlap is not None else self.chunk_overlap
        
        # Ensure overlap is strictly less than chunk_size
        if overlap >= size:
            overlap = max(0, size // 5)

        lines = content.splitlines(keepends=True)
        total_lines = len(lines)

        if total_lines == 0:
            return []

        chunks = []
        step = max(1, size - overlap)
        chunk_idx = 0

        for start_idx in range(0, total_lines, step):
            end_idx = min(start_idx + size, total_lines)
            chunk_lines = lines[start_idx:end_idx]
            chunk_content = "".join(chunk_lines)

            start_line = start_idx + 1
            end_line = end_idx

            chunks.append({
                "chunk_index": chunk_idx,
                "file_path": file_path,
                "language": language,
                "start_line": start_line,
                "end_line": end_line,
                "content": chunk_content,
            })
            chunk_idx += 1

            if end_idx >= total_lines:
                break

        return chunks

chunking_service = ChunkingService()
