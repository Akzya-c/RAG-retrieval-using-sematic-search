import os
import sys
from app.database.connection import init_db, SessionLocal
from app.api.repositories import create_demo_repository
from app.services.retrieval_service import retrieval_service
from app.services.repository_service import repository_service

def test_full_pipeline():
    print("1. Initializing database...")
    init_db()
    db = SessionLocal()

    print("2. Generating and indexing demo repository...")
    repo = create_demo_repository(db)
    print(f"   -> Repository ID: {repo.id}")
    print(f"   -> Name: {repo.name}")
    print(f"   -> Status: {repo.status}")
    print(f"   -> Files: {repo.file_count}")
    print(f"   -> Lines: {repo.line_count}")
    print(f"   -> Chunks: {repo.chunk_count}")
    print(f"   -> Languages: {repo.language_stats}")

    print("\n3. Testing File Explorer Tree...")
    tree = repository_service.get_file_tree(repo.id)
    print(f"   -> Root nodes: {len(tree)}")

    print("\n4. Testing Semantic Search Queries:")
    test_queries = [
        "Where is authentication handled?",
        "Where is the database connection created?",
        "How are JWT tokens generated?"
    ]

    for q in test_queries:
        print(f"\n   Query: '{q}'")
        res = retrieval_service.search_repository(db, repo.id, q, top_k=3)
        print(f"   Execution time: {res.execution_time_ms} ms")
        for i, item in enumerate(res.results, 1):
            print(f"     #{i} [{item.file_path}] Lines {item.start_line}-{item.end_line} (Similarity: {item.similarity})")

    print("\n✓ Full RAG Pipeline Verification Complete!")

if __name__ == "__main__":
    test_full_pipeline()
