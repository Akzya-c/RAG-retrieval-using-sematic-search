import os
import shutil
import zipfile
import logging
from typing import List, Dict, Tuple, Any, Optional
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.models import Repository, SourceFile, CodeChunk
from app.utils.language_detector import is_supported_file, get_file_language, MAX_FILE_SIZE_BYTES
from app.services.chunking_service import chunking_service
from app.services.embedding_service import embedding_service
from app.schemas.schemas import FileTreeNode

logger = logging.getLogger(__name__)

class RepositoryService:
    @staticmethod
    def get_repo_extract_path(repo_id: str) -> str:
        return os.path.join(settings.EXTRACT_DIR, repo_id)

    @staticmethod
    def extract_zip(zip_path: str, repo_id: str) -> str:
        """Extract uploaded ZIP file to target directory, unwrapping single root folder if needed."""
        target_dir = RepositoryService.get_repo_extract_path(repo_id)
        if os.path.exists(target_dir):
            shutil.rmtree(target_dir)
        os.makedirs(target_dir, exist_ok=True)

        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(target_dir)

        # If the ZIP contained a single top-level directory, simplify path
        entries = os.listdir(target_dir)
        if len(entries) == 1:
            single_entry = os.path.join(target_dir, entries[0])
            if os.path.isdir(single_entry):
                temp_swap = target_dir + "_temp"
                shutil.move(single_entry, temp_swap)
                shutil.rmtree(target_dir)
                shutil.move(temp_swap, target_dir)

        return target_dir

    @staticmethod
    def scan_repository_files(repo_id: str) -> Tuple[List[Dict[str, Any]], Dict[str, int], int]:
        """
        Scan extracted files, filter for supported source code, count lines,
        and calculate language breakdown statistics.
        """
        extract_dir = RepositoryService.get_repo_extract_path(repo_id)
        scanned_files = []
        language_stats = {}
        total_lines = 0

        for root, dirs, files in os.walk(extract_dir):
            # Modify dirs in-place to avoid descending into ignored directories
            dirs[:] = [d for d in dirs if not d.startswith(".") and d not in {
                "node_modules", "venv", ".venv", "env", "__pycache__", "dist", "build", ".next", "coverage"
            }]

            for file in files:
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, extract_dir).replace("\\", "/")

                if not is_supported_file(rel_path):
                    continue

                try:
                    file_size = os.path.getsize(full_path)
                    if file_size > MAX_FILE_SIZE_BYTES:
                        logger.info(f"Skipping oversized file: {rel_path} ({file_size} bytes)")
                        continue

                    with open(full_path, "r", encoding="utf-8", errors="ignore") as f:
                        content = f.read()

                    lines = content.splitlines()
                    line_count = len(lines)
                    language = get_file_language(rel_path)

                    scanned_files.append({
                        "path": rel_path,
                        "language": language,
                        "line_count": line_count,
                        "size_bytes": file_size,
                        "content": content
                    })

                    language_stats[language] = language_stats.get(language, 0) + 1
                    total_lines += line_count

                except Exception as e:
                    logger.warning(f"Error reading file {rel_path}: {e}")

        return scanned_files, language_stats, total_lines

    @staticmethod
    def index_repository(db: Session, repo_id: str) -> Repository:
        """
        Full indexing pipeline:
        1. Scan & filter files
        2. Chunk source code
        3. Compute local embeddings
        4. Store in database
        """
        repo = db.query(Repository).filter(Repository.id == repo_id).first()
        if not repo:
            raise ValueError(f"Repository {repo_id} not found")

        try:
            repo.status = "scanning"
            db.commit()

            # Scan and filter
            scanned_files, language_stats, total_lines = RepositoryService.scan_repository_files(repo_id)
            if not scanned_files:
                repo.status = "failed"
                repo.error_message = "No valid source code files found to index in repository."
                db.commit()
                return repo

            repo.file_count = len(scanned_files)
            repo.line_count = total_lines
            repo.language_stats = language_stats
            repo.status = "chunking"
            db.commit()

            # Clear existing files and chunks if re-indexing
            db.query(CodeChunk).filter(CodeChunk.repository_id == repo_id).delete()
            db.query(SourceFile).filter(SourceFile.repository_id == repo_id).delete()
            db.commit()

            # Chunk all files
            all_chunks = []
            db_files = []

            for file_info in scanned_files:
                sf = SourceFile(
                    repository_id=repo_id,
                    path=file_info["path"],
                    language=file_info["language"],
                    line_count=file_info["line_count"],
                    size_bytes=file_info["size_bytes"]
                )
                db.add(sf)
                db_files.append((sf, file_info))

            db.commit()

            # Generate chunks
            for sf, file_info in db_files:
                chunks = chunking_service.chunk_file_content(
                    file_path=file_info["path"],
                    content=file_info["content"],
                    language=file_info["language"]
                )
                for c in chunks:
                    all_chunks.append({
                        "file_id": sf.id,
                        "file_path": c["file_path"],
                        "language": c["language"],
                        "start_line": c["start_line"],
                        "end_line": c["end_line"],
                        "chunk_index": c["chunk_index"],
                        "content": c["content"]
                    })

            repo.chunk_count = len(all_chunks)
            repo.status = "embedding"
            db.commit()

            # Generate embeddings locally
            contents = [c["content"] for c in all_chunks]
            embeddings = embedding_service.embed_documents(contents)

            # Insert chunks into database
            chunk_models = []
            for chunk_data, emb in zip(all_chunks, embeddings):
                chunk_models.append(CodeChunk(
                    repository_id=repo_id,
                    file_id=chunk_data["file_id"],
                    file_path=chunk_data["file_path"],
                    language=chunk_data["language"],
                    start_line=chunk_data["start_line"],
                    end_line=chunk_data["end_line"],
                    chunk_index=chunk_data["chunk_index"],
                    content=chunk_data["content"],
                    embedding=emb
                ))

            db.bulk_save_objects(chunk_models)
            repo.status = "indexed"
            repo.error_message = None
            db.commit()

            return repo

        except Exception as e:
            logger.error(f"Indexing failed for repository {repo_id}: {e}", exc_info=True)
            repo.status = "failed"
            repo.error_message = str(e)
            db.commit()
            raise

    @staticmethod
    def get_file_tree(repo_id: str) -> List[FileTreeNode]:
        """Build hierarchical directory/file tree for the FileExplorer component."""
        extract_dir = RepositoryService.get_repo_extract_path(repo_id)
        if not os.path.exists(extract_dir):
            return []

        tree_root: Dict[str, Any] = {"name": "root", "type": "directory", "children": {}}

        for root, dirs, files in os.walk(extract_dir):
            dirs[:] = [d for d in dirs if not d.startswith(".") and d not in {
                "node_modules", "venv", ".venv", "env", "__pycache__", "dist", "build", ".next"
            }]

            for file in files:
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, extract_dir).replace("\\", "/")
                
                if not is_supported_file(rel_path):
                    continue

                parts = rel_path.split("/")
                current = tree_root

                for i, part in enumerate(parts):
                    is_last = (i == len(parts) - 1)
                    if is_last:
                        current["children"][part] = {
                            "name": part,
                            "path": rel_path,
                            "type": "file",
                            "language": get_file_language(rel_path),
                        }
                    else:
                        if part not in current["children"]:
                            current["children"][part] = {
                                "name": part,
                                "path": "/".join(parts[:i + 1]),
                                "type": "directory",
                                "children": {}
                            }
                        current = current["children"][part]

        def convert_dict_to_nodes(node_dict: Dict[str, Any]) -> List[FileTreeNode]:
            nodes = []
            children_dict = node_dict.get("children", {})
            
            # Sort: directories first, then files alphabetically
            sorted_keys = sorted(children_dict.keys(), key=lambda k: (0 if children_dict[k]["type"] == "directory" else 1, k.lower()))
            
            for key in sorted_keys:
                child = children_dict[key]
                if child["type"] == "directory":
                    nodes.append(FileTreeNode(
                        name=child["name"],
                        path=child["path"],
                        type="directory",
                        children=convert_dict_to_nodes(child)
                    ))
                else:
                    nodes.append(FileTreeNode(
                        name=child["name"],
                        path=child["path"],
                        type="file",
                        language=child.get("language")
                    ))
            return nodes

        return convert_dict_to_nodes(tree_root)

    @staticmethod
    def read_file_content(repo_id: str, file_path: str) -> Optional[Dict[str, Any]]:
        """Read safe file content from the extracted repository."""
        extract_dir = os.path.abspath(RepositoryService.get_repo_extract_path(repo_id))
        target_path = os.path.abspath(os.path.join(extract_dir, file_path.replace("/", os.sep)))

        # Path traversal guard
        if not target_path.startswith(extract_dir):
            return None

        if not os.path.isfile(target_path):
            return None

        with open(target_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()

        language = get_file_language(file_path)
        lines = content.splitlines()

        return {
            "path": file_path,
            "language": language,
            "content": content,
            "line_count": len(lines)
        }

repository_service = RepositoryService()
