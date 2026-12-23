"""Pipeline d'indexation : lecture -> chunking -> embeddings -> insertion PostgreSQL."""
import logging
import re
import threading
import time
from typing import Dict, List

import docx
import fitz  # PyMuPDF
from psycopg2.extras import execute_values

import config
from chunking import chunker
from database import get_conn, set_document_status
from embedding_engine import embedding_engine

logger = logging.getLogger("python-ai.processor")

DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")

# Limite le nombre d'indexations simultanées pour ne pas saturer Ollama / la RAM
_index_slots = threading.BoundedSemaphore(max(1, config.INDEX_CONCURRENCY))


# ---------------------------------------------------------------------------
# Lecture des fichiers
# ---------------------------------------------------------------------------
def read_pdf(file_path: str) -> List[Dict]:
    with fitz.open(file_path) as doc:
        return [
            {"page": i + 1, "text": text}
            for i, page in enumerate(doc)
            if (text := page.get_text()).strip()
        ]


def read_txt(file_path: str) -> str:
    for encoding in ("utf-8", "latin-1", "cp1252"):
        try:
            with open(file_path, "r", encoding=encoding) as f:
                return f.read()
        except UnicodeDecodeError:
            continue
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()


def read_docx(file_path: str) -> List[Dict]:
    document = docx.Document(file_path)
    return [{"title": "docx", "text": p.text} for p in document.paragraphs if p.text.strip()]


def _vector_literal(vector):
    if not vector:
        return None
    return "[" + ",".join(f"{v:.7g}" for v in vector) + "]"


def clean_content(content: str) -> str:
    return _CONTROL_CHARS.sub("", content or "").strip()


def extract_chunks(file_path: str, mime_type: str) -> List[Dict]:
    if mime_type == "application/pdf":
        return chunker.split_pdf(read_pdf(file_path))
    if mime_type == DOCX_MIME:
        return chunker.split_docx(read_docx(file_path))
    return chunker.split_txt(read_txt(file_path))


# ---------------------------------------------------------------------------
# Pipeline principal
# ---------------------------------------------------------------------------
def process_document(document_id: int, file_path: str, mime_type: str) -> int:
    with _index_slots:
        return _process(document_id, file_path, mime_type)


def _process(document_id: int, file_path: str, mime_type: str) -> int:
    start = time.time()
    logger.info("Indexation du document %s : %s", document_id, file_path)

    try:
        set_document_status(document_id, "INDEXING")

        valid_chunks = []
        for chunk in extract_chunks(file_path, mime_type):
            content = clean_content(chunk.get("content", ""))
            if len(content) < 10:
                continue
            chunk["content"] = content
            chunk["content_hash"] = chunker.hash_chunk(content)
            chunk["chunk_index"] = len(valid_chunks)
            valid_chunks.append(chunk)

        if not valid_chunks:
            raise ValueError("Aucun texte exploitable dans le document (PDF scanné ?)")

        logger.info("%s chunks valides, génération des embeddings...", len(valid_chunks))
        embeddings = embedding_engine.embed_batch([c["content"] for c in valid_chunks])
        ok = sum(1 for e in embeddings if e is not None)
        logger.info("Embeddings générés : %s/%s", ok, len(embeddings))

        rows = [
            (
                document_id, c["content"], c["content_hash"], _vector_literal(emb),
                c.get("page_number"), c.get("section"), c["chunk_index"],
            )
            for c, emb in zip(valid_chunks, embeddings)
        ]

        # Remplacement atomique des anciens chunks (une seule transaction)
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM chunks WHERE document_id = %s", (document_id,))
                execute_values(
                    cur,
                    """
                    INSERT INTO chunks (document_id, content, content_hash, embedding,
                                        page_number, section, chunk_index)
                    VALUES %s
                    """,
                    rows,
                    template="(%s, %s, %s, %s::vector, %s, %s, %s)",
                    page_size=500,
                )
                cur.execute(
                    "UPDATE documents SET status = 'READY', updated_at = CURRENT_TIMESTAMP "
                    "WHERE id = %s",
                    (document_id,),
                )

        logger.info("Document %s indexé : %s chunks en %.1fs",
                    document_id, len(rows), time.time() - start)
        return len(rows)

    except Exception:
        logger.exception("Échec de l'indexation du document %s", document_id)
        try:
            set_document_status(document_id, "ERROR")
        except Exception:
            pass
        raise
