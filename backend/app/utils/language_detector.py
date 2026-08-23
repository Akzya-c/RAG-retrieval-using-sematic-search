import os
from typing import Optional, Dict

EXTENSION_LANGUAGE_MAP: Dict[str, str] = {
    ".py": "python",
    ".js": "javascript",
    ".jsx": "javascript",
    ".ts": "typescript",
    ".tsx": "typescript",
    ".java": "java",
    ".cpp": "cpp",
    ".cc": "cpp",
    ".cxx": "cpp",
    ".c": "c",
    ".h": "c",
    ".hpp": "cpp",
    ".go": "go",
    ".rs": "rust",
    ".php": "php",
    ".html": "html",
    ".htm": "html",
    ".css": "css",
    ".scss": "scss",
    ".md": "markdown",
    ".json": "json",
    ".yaml": "yaml",
    ".yml": "yaml",
    ".sql": "sql",
    ".sh": "shell",
    ".bash": "shell",
}

IGNORED_DIRECTORIES = {
    ".git",
    ".svn",
    ".hg",
    "node_modules",
    "venv",
    ".venv",
    "env",
    ".env",
    "__pycache__",
    "dist",
    "build",
    ".next",
    ".nuxt",
    "coverage",
    ".pytest_cache",
    ".idea",
    ".vscode",
    "target",
    "bin",
    "obj",
}

IGNORED_FILES = {
    ".env",
    ".env.local",
    ".env.production",
    ".env.development",
    ".env.test",
    ".DS_Store",
    "Thumbs.db",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
}

IGNORED_EXTENSIONS = {
    # Binaries / Executables
    ".exe", ".dll", ".so", ".dylib", ".bin", ".iso", ".dmg", ".msi",
    # Images / Media
    ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".webp", ".mp4", ".mp3", ".wav", ".avi", ".mov",
    # Documents / Data blobs
    ".pdf", ".docx", ".xlsx", ".pptx", ".zip", ".tar", ".gz", ".7z", ".rar",
    # Fonts
    ".ttf", ".woff", ".woff2", ".eot", ".otf",
    # Compiled code
    ".pyc", ".pyo", ".class", ".o", ".a",
}

MAX_FILE_SIZE_BYTES = 500_000  # 500 KB to avoid huge bundles / minified assets

def is_supported_file(file_path: str) -> bool:
    """Check if the given file path should be indexed for code search."""
    normalized = file_path.replace("\\", "/").strip("/")
    parts = normalized.split("/")
    
    # Check directory ignores
    for part in parts[:-1]:
        if part in IGNORED_DIRECTORIES or part.startswith("."):
            return False
            
    file_name = parts[-1]
    if file_name in IGNORED_FILES or file_name.startswith("."):
        return False
        
    _, ext = os.path.splitext(file_name.lower())
    if ext in IGNORED_EXTENSIONS:
        return False
        
    return ext in EXTENSION_LANGUAGE_MAP

def get_file_language(file_path: str) -> str:
    """Return canonical language string based on file extension."""
    _, ext = os.path.splitext(file_path.lower())
    return EXTENSION_LANGUAGE_MAP.get(ext, "plaintext")
