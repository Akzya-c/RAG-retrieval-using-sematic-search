# RepoMind

> **"Semantic code search powered by local embeddings."**

RepoMind is a full-stack developer tool that enables semantic code retrieval across source-code repositories using local embeddings and PostgreSQL with pgvector — with **zero external AI APIs**.

---

## 1. Problem

Traditional keyword search (`grep`, `Ctrl+F`) fails when developers don't know the exact function, class, or variable name. Searching for *"Where is authentication handled?"* or *"How are database connections pooled?"* yields zero results when searching for exact keywords if the codebase uses different naming conventions (e.g., `verify_jwt` or `create_engine`).

---

## 2. Solution

RepoMind indexes source code using **local sentence-transformers embeddings** (`all-MiniLM-L6-v2`) and stores them in **PostgreSQL with pgvector**. When a developer submits a natural-language question, RepoMind:
1. Converts the query into an embedding locally on the CPU.
2. Performs cosine similarity search in pgvector.
3. Returns ranked code chunks with exact line citations and highlights them in a VS Code-style viewer.

> **Important**: RepoMind is a deterministic semantic retrieval engine, not a hallucinating chatbot. The answer is the direct, verified source code evidence.

---

## 3. Architecture

```
Repository ZIP
      ↓
File Filtering & Line-Based Chunking (100 lines, 20 overlap)
      ↓
Local Embeddings (sentence-transformers/all-MiniLM-L6-v2)
      ↓
PostgreSQL + pgvector Vector Storage
      ↓
Natural-Language Query → Local Embedding
      ↓
Cosine Similarity Retrieval (<=>)
      ↓
Top-K Ranked Code Citations & Syntax-Highlighted Code Viewer
```

---

## 4. Technology Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, PrismJS, Lucide React
- **Backend**: Python 3.11, FastAPI, Pydantic, SQLAlchemy
- **Machine Learning**: `sentence-transformers/all-MiniLM-L6-v2` (Local CPU Inference, 384 dimensions)
- **Database**: PostgreSQL with `pgvector` (with automatic local vector fallback for standalone testing)
- **API Dependency**: **ZERO** (No OpenAI, No Gemini, No Anthropic, No Paid APIs)

---

## 5. Key Features

- ⚡ **Zero-API Dependency**: Complete privacy and offline capability.
- 📦 **ZIP Repository Upload**: Drag-and-drop ingestion with file filtering (ignores binaries, node_modules, .git, .env).
- 🧩 **Line-Accurate Code Chunking**: Preserves source code lines (e.g., Lines 12–48) for exact citations.
- 📊 **Real Repository Statistics**: Live counts of files, lines, chunks, and language distributions.
- 💻 **VS Code-Style Code Explorer**: Read-only syntax-highlighted viewer with automatic scroll & line-range highlighting when clicking citations.
- 🔍 **Top-K Semantic Search**: Configurable retrieval count (default Top-5) with instant cosine similarity scoring.
- 📜 **Search History**: Track and rerun previous semantic queries.
- 🚀 **1-Click Demo Repository**: Built-in multi-file SaaS codebase for instant verification.

---

## 6. Installation & Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+ & npm
- PostgreSQL with `pgvector` (optional: local fallback is built-in)

### Step 1: Clone & Setup Backend
```bash
# Navigate to backend directory
cd backend

# Install Python dependencies
pip install -r requirements.txt

# (Optional) Set custom Database URL or run on defaults
# export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/repomind"

# Start FastAPI backend
python run.py
# Backend runs at http://127.0.0.1:8000
```

### Step 2: Setup Frontend
```bash
# Navigate to frontend directory
cd ../frontend

# Install dependencies
npm install

# Start Next.js development server
npm run dev
# Frontend runs at http://localhost:3000
```

---

## 7. Example Semantic Queries

- *"Where is authentication handled?"*
- *"Where is the database connection created?"*
- *"How are API requests validated?"*
- *"Where are users created?"*
- *"Where is error handling implemented?"*

---

## 8. Database Schema

- **`repositories`**: ID, name, status, file_count, line_count, chunk_count, language_stats.
- **`files`**: ID, repository_id, path, language, line_count, size_bytes.
- **`code_chunks`**: ID, repository_id, file_id, file_path, language, start_line, end_line, chunk_index, embedding (`vector(384)`).
- **`search_history`**: ID, repository_id, query, results_count, created_at.

---

## 9. Future Improvements (Roadmap)

- Hybrid Search (combining BM25 keyword matching with dense vector embeddings).
- Reciprocal Rank Fusion (RRF) for balanced multi-algorithm retrieval.
- Cross-Encoder Reranking for second-stage precision reordering.
- AST-Aware Chunking (Tree-sitter based function/class splitting).
- GitHub Repository Direct Clone integration.
- RAG Evaluation Suite (Precision@K, MRR, NDCG metrics).
