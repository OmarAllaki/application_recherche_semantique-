"""Configuration centralisée du service IA (lue depuis les variables d'environnement)."""
import os

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)


def _int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, default))
    except (TypeError, ValueError):
        return default


def _first_existing(*paths: str) -> str:
    for p in paths:
        if p and os.path.isdir(p):
            return os.path.abspath(p)
    return os.path.abspath(paths[0])


# --- Base de données -------------------------------------------------------
DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql://user:password@localhost:5433/semantic_search"
)
DB_POOL_MIN = _int("DB_POOL_MIN", 1)
DB_POOL_MAX = _int("DB_POOL_MAX", 10)

# --- Ollama ----------------------------------------------------------------
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434").rstrip("/")
EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", os.getenv("OLLAMA_MODEL", "nomic-embed-text"))
CHAT_MODEL = os.getenv("OLLAMA_CHAT_MODEL", os.getenv("LLM_MODEL", "llama3"))
EMBED_BATCH_SIZE = _int("EMBED_BATCH_SIZE", 32)
EMBED_WORKERS = _int("EMBED_WORKERS", 4)
EMBED_TIMEOUT = _int("EMBED_TIMEOUT", 120)
LLM_TIMEOUT = _int("LLM_TIMEOUT", 60)
LLM_CONCURRENCY = _int("LLM_CONCURRENCY", 4)
LLM_MAX_CONTEXT_CHARS = _int("LLM_MAX_CONTEXT_CHARS", 6000)
LLM_NUM_PREDICT = _int("LLM_NUM_PREDICT", 256)
LLM_NUM_CTX = _int("LLM_NUM_CTX", 4096)

# --- Chunking --------------------------------------------------------------
CHUNK_SIZE = _int("CHUNK_SIZE", 2000)
CHUNK_OVERLAP = _int("CHUNK_OVERLAP", 200)

# --- Indexation ------------------------------------------------------------
INDEX_CONCURRENCY = _int("INDEX_CONCURRENCY", 2)

# --- Cache -----------------------------------------------------------------
SEARCH_CACHE_TTL = _int("SEARCH_CACHE_TTL", 300)
SEARCH_CACHE_SIZE = _int("SEARCH_CACHE_SIZE", 256)

# --- Fichiers --------------------------------------------------------------
UPLOAD_DIR = _first_existing(
    os.getenv("UPLOAD_DIR", ""),
    os.path.join(PROJECT_DIR, "backend", "uploads"),
)
DATASET_DIR = _first_existing(
    os.getenv("DATASET_DIR", ""),
    os.path.join(PROJECT_DIR, "backend", "documents_pdf"),
    os.path.join(PROJECT_DIR, "documents_pdf"),
)
ALLOWED_ROOTS = [UPLOAD_DIR, DATASET_DIR]

PORT = _int("PORT", 8000)
