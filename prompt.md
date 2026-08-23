# Build RepoMind — Zero-API Semantic Code Retrieval Engine

Build a full-stack project called **RepoMind**.

RepoMind is a developer tool that allows users to upload a source-code repository, index the code using local embeddings, store those embeddings in PostgreSQL with pgvector, and search the codebase using natural-language queries.

IMPORTANT:

This project must work **WITHOUT ANY EXTERNAL AI API**.

Do NOT use:

* OpenAI API
* Gemini API
* Anthropic API
* Hugging Face API
* Any paid API
* Any external LLM API

Everything related to retrieval and embeddings must run locally.

The goal is to demonstrate a real understanding of:

* Code ingestion
* Code chunking
* Embeddings
* Semantic search
* Cosine similarity
* Vector databases
* Top-K retrieval
* Metadata
* Source citations

Do NOT generate natural-language AI answers.

Instead, display the most relevant retrieved code chunks directly to the user.

---

# 1. TECHNOLOGY STACK

Frontend:

* Next.js
* TypeScript
* Tailwind CSS

Backend:

* Python
* FastAPI
* Pydantic

Database:

* PostgreSQL
* pgvector

Machine Learning:

* Sentence Transformers
* Local embedding model

Recommended embedding model:

sentence-transformers/all-MiniLM-L6-v2

This model should run locally.

No GPU should be required.

---

# 2. CORE PRODUCT

The user should be able to:

1. Open RepoMind.
2. Upload a ZIP containing a source-code repository.
3. RepoMind extracts the repository.
4. RepoMind scans the files.
5. Unnecessary files are ignored.
6. Source code is split into chunks.
7. Each chunk is converted into an embedding locally.
8. Embeddings are stored in PostgreSQL using pgvector.
9. User enters a natural-language query.
10. Query is converted into an embedding locally.
11. pgvector performs semantic similarity search.
12. Top-K relevant chunks are returned.
13. Frontend displays the retrieved code with:

    * similarity score
    * file path
    * line numbers
    * language
    * code content

Example query:

"Where is authentication handled?"

The system should return the most semantically relevant code sections.

---

# 3. IMPORTANT CONCEPT

This is a retrieval engine, NOT an AI chatbot.

Do NOT add an LLM.

Do NOT generate artificial answers.

The "answer" is the retrieved evidence.

For example:

User:

"Where is authentication handled?"

RepoMind:

## Top Retrieved Results

### 1. backend/auth/middleware.py

Similarity: 0.87

Lines: 12–48

```python
def verify_token(token):
    ...
```

### 2. backend/routes/login.py

Similarity: 0.82

Lines: 20–56

```python
@app.post("/login")
def login(...):
    ...
```

### 3. backend/services/auth.py

Similarity: 0.78

Lines: 15–42

```python
class AuthService:
    ...
```

This is the expected behavior.

---

# 4. FRONTEND DESIGN

The frontend should be the strongest visual part of the project.

Make RepoMind look like a modern developer tool.

Design inspiration:

* Vercel
* Linear
* GitHub
* VS Code
* Raycast

Use a dark-first professional interface.

Keep it minimal.

Use:

* clean typography
* subtle borders
* rounded cards
* excellent spacing
* subtle animations
* polished loading states
* professional code blocks
* clear hierarchy

Avoid:

* excessive gradients
* excessive glassmorphism
* giant animations
* colorful unnecessary elements
* generic chatbot UI
* unnecessary charts

The result should look like a real developer product.

---

# 5. LANDING PAGE

Create a polished landing page.

Hero:

# RepoMind

### "Search your codebase by meaning."

Subtitle:

"Turn any repository into a searchable knowledge base using local embeddings and semantic retrieval."

Primary button:

**Analyze Repository**

Secondary button:

**Try Demo**

Below the hero, show the retrieval pipeline visually:

Repository

↓

Code Chunks

↓

Local Embeddings

↓

pgvector

↓

Semantic Search

↓

Relevant Code

Make this visual elegant and minimal.

---

# 6. UPLOAD PAGE

Create:

## Analyze Repository

Description:

"Upload a ZIP file containing your source code."

Create a large drag-and-drop upload area.

Show:

* Upload icon
* "Drop repository ZIP here"
* "or browse files"

After upload:

Repository name

File count

Supported files

Estimated chunks

Button:

**Index Repository**

---

# 7. SUPPORTED FILES

Initially support:

.py
.js
.jsx
.ts
.tsx
.java
.cpp
.c
.go
.rs
.php
.html
.css
.md
.json
.yaml
.yml

Ignore:

.git
node_modules
venv
.venv
**pycache**
dist
build
.next
coverage

Ignore:

.env
.env.local

Ignore:

* images
* videos
* audio
* PDFs
* binary files
* generated files
* very large files

Never index secret files.

---

# 8. REPOSITORY PROCESSING

After upload:

1. Extract ZIP.
2. Scan files.
3. Filter unsupported/unwanted files.
4. Read source files.
5. Count lines.
6. Detect language from extension.
7. Split files into chunks.
8. Generate local embeddings.
9. Store chunks and embeddings in PostgreSQL.

Display indexing progress.

Example:

✓ Repository extracted

✓ 143 files discovered

✓ 91 source files selected

✓ 1,024 chunks created

● Generating embeddings...

○ Storing vectors

○ Ready

Do not fake the numbers.

All statistics must come from the actual repository.

---

# 9. CODE CHUNKING

Implement simple line-based code chunking.

Default:

Chunk size:
100 lines

Overlap:
20 lines

Make both configurable.

For every chunk store:

* repository_id
* file_id
* file_path
* language
* content
* start_line
* end_line
* chunk_index
* embedding

Example:

File:

backend/auth.py

Chunk:

start_line = 1

end_line = 100

Next chunk:

start_line = 81

end_line = 180

This allows citations to point to meaningful source ranges.

---

# 10. EMBEDDING MODEL

Use:

sentence-transformers/all-MiniLM-L6-v2

Install:

sentence-transformers

The model must be downloaded and run locally.

Create:

EmbeddingService

with:

embed_text()

embed_documents()

The same embedding model must be used for:

* repository chunks
* user queries

Do not use separate embedding models.

---

# 11. DATABASE

Use PostgreSQL with pgvector.

Create:

repositories

files

code_chunks

search_history

Suggested schema:

repositories

* id
* name
* created_at
* status
* file_count
* line_count
* chunk_count

files

* id
* repository_id
* path
* language
* line_count

code_chunks

* id
* repository_id
* file_id
* content
* file_path
* language
* start_line
* end_line
* chunk_index
* embedding
* created_at

search_history

* id
* repository_id
* query
* created_at

---

# 12. PGVECTOR

Enable the pgvector extension.

Store embeddings using the vector data type.

For all-MiniLM-L6-v2, use the correct embedding dimension returned by the model.

Implement cosine similarity search.

The query should:

1. Generate query embedding.
2. Search code_chunks.
3. Order by cosine distance.
4. Return Top-K results.

Default:

TOP_K = 5

Make TOP_K configurable.

---

# 13. SEARCH API

Create:

POST /api/repositories/{id}/search

Request:

{
"query": "Where is authentication handled?",
"top_k": 5
}

Response should contain:

{
"query": "...",
"results": [
{
"file_path": "...",
"language": "...",
"start_line": 12,
"end_line": 48,
"content": "...",
"similarity": 0.87
}
]
}

Do not return fake results.

---

# 14. SEARCH INTERFACE

Create a beautiful search interface.

At the top:

## Search your codebase

Input:

"Where is authentication handled?"

Button:

Search

Also allow:

Enter → Search

Show example searches below:

* Where is authentication handled?
* Where is the database connection created?
* How are API requests validated?
* Where are users created?
* Where is error handling implemented?

---

# 15. SEARCH RESULTS

Results should be visually impressive.

For every result show:

Rank

File path

Language

Similarity score

Line range

Code

Example:

────────────────────────────

#01

backend/auth/middleware.py

Lines 12–48

Similarity 0.87

```python
def verify_token(token):
    ...
```

────────────────────────────

Make the code block syntax-highlighted.

Add:

Copy

Open File

buttons.

---

# 16. CODE EXPLORER

Create a repository explorer.

Layout:

LEFT:

File tree

CENTER:

Code viewer

RIGHT:

Search results / metadata

Example:

src/
├── components/
├── services/
├── utils/

backend/
├── api/
├── auth/
├── models/

README.md

Clicking a file opens it.

---

# 17. CODE VIEWER

The code viewer should look like VS Code.

Show:

* file name
* file path
* language
* line numbers
* syntax highlighting
* copy button

Do NOT build a full editor.

This is a read-only viewer.

---

# 18. CLICKABLE SEARCH RESULTS

When the user clicks:

Open File

the code explorer should open the corresponding file.

If possible:

* scroll to start_line
* highlight the retrieved line range

Example:

backend/auth.py

Lines 20–56

Those lines should be visually highlighted.

This is important because it demonstrates that the retrieval result maps back to the original source.

---

# 19. REPOSITORY OVERVIEW

After indexing, show:

Repository name

Files

Lines

Chunks

Languages

Index status

Example:

143 Files

18,420 Lines

1,024 Chunks

5 Languages

These must be calculated from the repository.

For language statistics, calculate using file extensions.

---

# 20. SEARCH HISTORY

Store previous searches.

Sidebar:

Recent Searches

* Where is authentication handled?
* Where is database initialized?
* How is user registration implemented?

Clicking a previous search should rerun/display its results.

Keep this simple.

---

# 21. DEMO REPOSITORY

Create a small realistic demo repository.

It should contain:

* authentication
* API routes
* database connection
* user model
* services
* frontend components

Include:

**Try Demo**

The demo must use the exact same real:

upload/index/chunk/embed/search

pipeline.

Do NOT hardcode answers.

---

# 22. BACKEND STRUCTURE

Use:

backend/

app/

main.py

api/

```
repositories.py

search.py

health.py
```

services/

```
repository_service.py

chunking_service.py

embedding_service.py

retrieval_service.py
```

database/

```
connection.py

models.py
```

schemas/

core/

utils/

Keep the architecture simple.

Do not create unnecessary layers.

---

# 23. FRONTEND STRUCTURE

Use:

frontend/

app/

components/

```
RepositoryUpload.tsx

RepositorySidebar.tsx

FileExplorer.tsx

CodeViewer.tsx

SearchBar.tsx

SearchResult.tsx

SearchResults.tsx

RepositoryStats.tsx

IndexingProgress.tsx
```

lib/

hooks/

types/

Keep components reusable.

---

# 24. API ENDPOINTS

Implement:

GET /api/health

POST /api/repositories/upload

POST /api/repositories/{id}/index

GET /api/repositories/{id}

GET /api/repositories/{id}/files

GET /api/repositories/{id}/files/{path}

POST /api/repositories/{id}/search

GET /api/repositories/{id}/search-history

---

# 25. ERROR HANDLING

Handle:

* invalid ZIP
* empty repository
* unsupported files
* no source files
* embedding errors
* database errors
* indexing errors
* invalid repository
* search with empty query

Show friendly frontend messages.

Never display raw Python stack traces.

---

# 26. PERFORMANCE

This project must be laptop-friendly.

Important:

* Use a lightweight embedding model.
* Do not use a GPU requirement.
* Do not load huge models.
* Do not index node_modules.
* Do not index generated files.
* Do not index binaries.
* Process embeddings in small batches.
* Avoid loading the entire repository into memory unnecessarily.
* Limit maximum ZIP size.
* Use Top-K = 5 by default.

If the repository is large, process files incrementally.

---

# 27. NO API REQUIREMENT

There must be ZERO external API dependency.

The application should work after installing:

Python dependencies

Node dependencies

PostgreSQL + pgvector

Sentence Transformer model

No API key should be required.

The README should clearly state:

"RepoMind performs semantic code retrieval entirely locally using Sentence Transformers and PostgreSQL/pgvector."

---

# 28. README

Create a professional README.

Include:

# RepoMind

"Semantic code search powered by local embeddings."

Explain:

Problem

Traditional keyword search fails when the user doesn't know the exact function or variable name.

Solution

RepoMind converts code and natural-language queries into embeddings and retrieves semantically similar code.

Architecture

Repository
→ Chunking
→ Embeddings
→ pgvector
→ Query Embedding
→ Cosine Similarity
→ Top-K Results

Tech stack

Features

Installation

Database setup

Running frontend

Running backend

Example queries

Future improvements

---

# 29. FUTURE IMPROVEMENTS

Mention these ONLY in README as future work.

Do not implement them now.

Possible future versions:

* Hybrid search
* BM25
* Reciprocal Rank Fusion
* Cross-encoder reranking
* Query rewriting
* GitHub integration
* LLM answer generation
* Repository comparison
* RAG evaluation

---

# 30. DEVELOPMENT ORDER

Build this project incrementally.

PHASE 1

Create Next.js frontend.

PHASE 2

Create FastAPI backend.

PHASE 3

Connect PostgreSQL + pgvector.

PHASE 4

Implement ZIP upload.

PHASE 5

Implement repository scanning.

PHASE 6

Implement code chunking.

PHASE 7

Implement Sentence Transformer embeddings.

PHASE 8

Store embeddings in pgvector.

PHASE 9

Implement cosine similarity retrieval.

PHASE 10

Build search UI.

PHASE 11

Build code explorer.

PHASE 12

Connect search results to code locations.

PHASE 13

Add repository statistics.

PHASE 14

Add search history.

PHASE 15

Polish the entire frontend.

After every phase:

* Run the application.
* Test it.
* Fix errors.
* Only then continue.

Do NOT generate thousands of lines of code unnecessarily.

---

# 31. FINAL SUCCESS CRITERIA

The project is complete when this exact flow works:

1. User uploads repository ZIP.
2. Repository is extracted.
3. Source files are detected.
4. Files are chunked.
5. Local embeddings are generated.
6. Embeddings are stored in pgvector.
7. User enters a natural-language question.
8. Query embedding is generated locally.
9. pgvector performs semantic similarity search.
10. Top-K code chunks are returned.
11. Results display similarity scores.
12. Results show real file paths.
13. Results show real line numbers.
14. User can open the source file.
15. Retrieved lines are highlighted.
16. Search history works.
17. No external API is required.

The project should be visually polished but technically simple.

Prioritize:

**Correct RAG retrieval > fancy features.**

The final product should feel like a professional developer tool while remaining understandable enough for a student to explain every part of it during an interview.
