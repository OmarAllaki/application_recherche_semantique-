import os
import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv

from database import init_db
from document_processor import process_document
from embedding_engine import embedding_engine, test_ollama
from rag_engine import generate_answer
from search_engine import SearchEngine
from vector_store import vector_store

load_dotenv()

# =========================================================
# 🔥 INIT SEARCH ENGINE (IMPORTANT)
# =========================================================
search_engine = SearchEngine(vector_store, embedding_engine)


# =========================================================
# 🚀 LIFESPAN (START/STOP SERVER)
# =========================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 Démarrage du service Python AI...")
    init_db()
    test_ollama()
    yield
    print("👋 Arrêt du service Python AI...")


app = FastAPI(
    title="Semantic Search AI",
    version="1.0.0",
    lifespan=lifespan
)


# =========================================================
# 🌍 CORS
# =========================================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# 📦 UPLOAD DIR
# =========================================================
UPLOAD_DIR = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    "uploads"
)
os.makedirs(UPLOAD_DIR, exist_ok=True)


# =========================================================
# 📌 MODELS
# =========================================================
class ProcessRequest(BaseModel):
    document_id: int
    file_path: str
    mime_type: str


class SearchRequest(BaseModel):
    query: str
    limit: Optional[int] = 20
    mode: Optional[str] = "normal"
    document_ids: Optional[list[int]] = None


class AskRequest(BaseModel):
    question: str
    limit: Optional[int] = 20
    document_ids: Optional[list[int]] = None


# =========================================================
# ❤️ HEALTH CHECK
# =========================================================
@app.get("/api/health")
async def health():
    return {"status": "OK", "service": "python-ai"}


# =========================================================
# 📄 PROCESS DOCUMENT
# =========================================================
@app.post("/api/documents/process")
async def process_document_endpoint(request: ProcessRequest):

    try:
        print(f"\n📄 Processing document {request.document_id}")

        if not os.path.exists(request.file_path):
            raise HTTPException(status_code=404, detail="Fichier introuvable")

        result = process_document(
            request.document_id,
            request.file_path,
            request.mime_type
        )

        return {
            "message": "Document traité",
            "chunks_created": result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/documents/reindex")
async def reindex_document_endpoint(request: ProcessRequest):
    try:
        print(f"\n🔁 Reindex document {request.document_id}")

        if not os.path.exists(request.file_path):
            raise HTTPException(status_code=404, detail="Fichier introuvable")

        result = process_document(
            request.document_id,
            request.file_path,
            request.mime_type
        )

        return {
            "message": "Document réindexé",
            "chunks_created": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/documents/{document_id}")
async def delete_document_chunks(document_id: int):
    try:
        import psycopg2
        from dotenv import load_dotenv
        from pgvector.psycopg2 import register_vector

        load_dotenv()
        DATABASE_URL = os.getenv("DATABASE_URL")

        conn = psycopg2.connect(DATABASE_URL)
        register_vector(conn)
        cur = conn.cursor()
        cur.execute("DELETE FROM chunks WHERE document_id = %s", (document_id,))
        conn.commit()
        cur.close()
        conn.close()

        return {"message": "Chunks supprimés"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/documents/{document_id}/chunks")
async def get_document_chunks(document_id: int):
    try:
        import psycopg2
        from dotenv import load_dotenv
        from pgvector.psycopg2 import register_vector

        load_dotenv()
        DATABASE_URL = os.getenv("DATABASE_URL")

        conn = psycopg2.connect(DATABASE_URL)
        register_vector(conn)
        cur = conn.cursor()
        cur.execute(
            "SELECT content, page_number, section, chunk_index FROM chunks WHERE document_id = %s ORDER BY chunk_index ASC",
            (document_id,)
        )
        rows = cur.fetchall()
        cur.close()
        conn.close()

        chunks = [
            {
                "content": row[0],
                "page_number": row[1],
                "section": row[2],
                "chunk_index": row[3]
            }
            for row in rows
        ]

        return {"chunks": chunks}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =========================================================
# 🔍 SEARCH (GOOGLE LIKE)
# =========================================================
@app.post("/api/search")
async def search(request: SearchRequest):

    try:
        print(f"\n🔍 Search: {request.query}")

        mode = request.mode if request.mode in ("normal", "semantic") else "normal"

        return search_engine.search(
            request.query,
            request.limit or 20,
            mode=mode,
            document_ids=request.document_ids,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =========================================================
# 🤖 RAG CHAT (CORE IA)
# =========================================================
@app.post("/api/ask")
async def ask(request: AskRequest):

    try:
        print(f"\n🤖 Question: {request.question}")

        limit = request.limit or 20

        # ==========================================
        # 1. RETRIEVAL (vector search)
        # ==========================================
        results = search_engine.hybrid_search(
            request.question,
            limit,
            document_ids=request.document_ids
        )

        if not results:
            return {
                "answer": "Je n'ai trouvé aucun contenu dans vos documents.",
                "sources": []
            }

        # ==========================================
        # 2. BUILD CONTEXT
        # ==========================================
        context = "\n\n---\n\n".join(
            r["content"] for r in results[:10]
        )

        # ==========================================
        # 3. SIMPLE RULES (optional boost)
        # ==========================================
        q = request.question.lower()

        if "python" in q and "année" in q:
            match = re.search(r"1989|1991", context)
            if match:
                return {
                    "answer": f"📅 Python date trouvée : {match.group()}",
                    "sources": results[:5]
                }

        # ==========================================
        # 4. LLM GENERATION
        # ==========================================
        answer = generate_answer(
            request.question,
            context
        )

        # ==========================================
        # 5. SOURCES
        # ==========================================
        from highlighter import highlight_html, extract_terms

        terms = extract_terms(request.question)

        sources = [
            {
                "document_id": r.get("document_id"),
                "similarity": r.get("similarity", 0),
                "content": r["content"][:200],
                "content_html": highlight_html(r["content"][:200], terms),
            }
            for r in results[:10]
        ]

        grouped = {}
        for r in results:
            doc_id = r.get("document_id")
            if doc_id is None:
                continue
            grouped.setdefault(doc_id, []).append(r)

        document_answers = []
        for doc_id, chunks in list(grouped.items())[:5]:
            ctx = "\n\n".join(c["content"] for c in chunks[:3])
            try:
                doc_answer = generate_answer(request.question, ctx)
            except Exception:
                doc_answer = chunks[0]["content"][:300]

            document_answers.append({
                "document_id": doc_id,
                "passage_count": len(chunks),
                "answer": doc_answer,
                "answer_html": highlight_html(doc_answer, terms),
            })

        return {
            "answer": answer,
            "answer_html": highlight_html(answer, terms),
            "sources": sources,
            "document_answers": document_answers,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =========================================================
# 🚀 RUN SERVER
# =========================================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8000)),
        reload=True
    )
