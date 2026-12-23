"""Service IA (FastAPI) : indexation, recherche sémantique/lexicale et RAG."""
import logging
import os
import time
from contextlib import asynccontextmanager
from typing import List, Optional

from fastapi import BackgroundTasks, FastAPI, HTTPException, Request
from fastapi.middleware.gzip import GZipMiddleware
from pydantic import BaseModel, Field

import config
from database import check_db, close_pool, delete_chunks, fetch_chunks, init_db
from document_processor import process_document
from embedding_engine import check_ollama, embedding_engine, test_ollama
from search_engine import SearchEngine
from vector_store import vector_store

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)-7s %(name)s - %(message)s",
)
logger = logging.getLogger("python-ai")

search_engine = SearchEngine(vector_store, embedding_engine)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Démarrage du service Python AI")
    logger.info("UPLOAD_DIR=%s | DATASET_DIR=%s", config.UPLOAD_DIR, config.DATASET_DIR)
    try:
        init_db()
    except Exception as exc:
        logger.error("PostgreSQL indisponible au démarrage : %s", exc)
    test_ollama()
    yield
    close_pool()
    logger.info("Arrêt du service Python AI")


app = FastAPI(title="Semantic Search AI", version="2.0.0", lifespan=lifespan)
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.middleware("http")
async def timing_header(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Process-Time"] = f"{(time.perf_counter() - start) * 1000:.1f}ms"
    return response


# ---------------------------------------------------------------------------
# Schémas
# ---------------------------------------------------------------------------
class ProcessRequest(BaseModel):
    document_id: int
    file_path: str
    mime_type: str
    background: bool = False


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1000)
    limit: Optional[int] = Field(20, ge=1, le=100)
    mode: Optional[str] = "normal"
    document_ids: Optional[List[int]] = None


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=4000)
    limit: Optional[int] = Field(20, ge=1, le=50)
    document_ids: Optional[List[int]] = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _safe_path(file_path: str) -> str:
    """Refuse les chemins hors des dossiers autorisés (uploads / dataset)."""
    real = os.path.realpath(file_path)
    for root in config.ALLOWED_ROOTS:
        root_real = os.path.realpath(root)
        if real == root_real or real.startswith(root_real + os.sep):
            break
    else:
        raise HTTPException(status_code=403, detail="Chemin de fichier non autorisé")
    if not os.path.isfile(real):
        raise HTTPException(status_code=404, detail="Fichier introuvable")
    return real


def _run_indexing(document_id: int, path: str, mime_type: str) -> int:
    try:
        return process_document(document_id, path, mime_type)
    finally:
        search_engine.cache.clear()


def _index(request: ProcessRequest, background_tasks: BackgroundTasks, label: str):
    path = _safe_path(request.file_path)
    if request.background:
        background_tasks.add_task(_run_indexing, request.document_id, path, request.mime_type)
        return {"message": f"{label} lancée", "status": "INDEXING", "background": True}
    try:
        created = _run_indexing(request.document_id, path, request.mime_type)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    return {"message": f"{label} terminée", "status": "READY", "chunks_created": created}


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    db_ok = check_db()
    ollama_ok = check_ollama()
    return {
        "status": "OK" if db_ok else "DEGRADED",
        "service": "python-ai",
        "database": db_ok,
        "ollama": ollama_ok,
        "embed_model": config.EMBED_MODEL,
        "chat_model": config.CHAT_MODEL,
    }


@app.post("/api/documents/process")
def process_document_endpoint(request: ProcessRequest, background_tasks: BackgroundTasks):
    return _index(request, background_tasks, "Indexation")


@app.post("/api/documents/reindex")
def reindex_document_endpoint(request: ProcessRequest, background_tasks: BackgroundTasks):
    return _index(request, background_tasks, "Réindexation")


@app.delete("/api/documents/{document_id}")
def delete_document_chunks(document_id: int):
    deleted = delete_chunks(document_id)
    search_engine.cache.clear()
    return {"message": "Chunks supprimés", "deleted": deleted}


@app.get("/api/documents/{document_id}/chunks")
def get_document_chunks(document_id: int):
    return {"chunks": fetch_chunks(document_id)}


@app.post("/api/search")
def search(request: SearchRequest):
    mode = request.mode if request.mode in ("normal", "semantic") else "normal"
    try:
        return search_engine.search(
            request.query, request.limit or 20, mode=mode,
            document_ids=request.document_ids,
        )
    except Exception as exc:
        logger.exception("Erreur de recherche")
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/api/ask")
def ask(request: AskRequest):
    try:
        return search_engine.ask(
            request.question, request.limit or 20, document_ids=request.document_ids
        )
    except Exception as exc:
        logger.exception("Erreur RAG")
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/api/cache/clear")
def clear_cache():
    search_engine.cache.clear()
    return {"message": "Cache vidé"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="0.0.0.0", port=config.PORT,
                reload=os.getenv("RELOAD", "false").lower() == "true")
