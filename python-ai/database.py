"""Accès PostgreSQL : pool de connexions thread-safe + helpers.

Le schéma (tables, index HNSW, full-text) est géré par le backend Node.js
(`backend/src/config/schema.sql`), source de vérité unique.
"""
import logging
import os
import threading
from contextlib import contextmanager
from typing import Dict, Iterable, Optional, Tuple

from psycopg2.pool import ThreadedConnectionPool

import config

logger = logging.getLogger("python-ai.db")

_pool: Optional[ThreadedConnectionPool] = None
_pool_lock = threading.Lock()
_registered: set = set()


def _get_pool() -> ThreadedConnectionPool:
    global _pool
    if _pool is None:
        with _pool_lock:
            if _pool is None:
                _pool = ThreadedConnectionPool(
                    config.DB_POOL_MIN, config.DB_POOL_MAX, config.DATABASE_URL
                )
    return _pool


def _register_vector(conn) -> None:
    if id(conn) in _registered:
        return
    try:
        from pgvector.psycopg2 import register_vector

        register_vector(conn)
        conn.commit()
    except Exception:  # pragma: no cover - pgvector indisponible
        conn.rollback()
    _registered.add(id(conn))


@contextmanager
def get_conn():
    """Emprunte une connexion du pool (commit auto si succès, rollback sinon)."""
    pool = _get_pool()
    conn = pool.getconn()
    broken = False
    try:
        _register_vector(conn)
        yield conn
        conn.commit()
    except Exception:
        try:
            conn.rollback()
        except Exception:
            broken = True
        raise
    finally:
        if conn.closed:
            broken = True
        if broken:
            _registered.discard(id(conn))
        pool.putconn(conn, close=broken)


@contextmanager
def get_cursor():
    with get_conn() as conn:
        cur = conn.cursor()
        try:
            yield cur
        finally:
            cur.close()


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.closeall()
        _pool = None
        _registered.clear()


def init_db() -> None:
    """Vérifie la connexion et la présence du schéma."""
    with get_cursor() as cur:
        cur.execute("SELECT to_regclass('public.chunks') IS NOT NULL")
        has_chunks = cur.fetchone()[0]
    if has_chunks:
        logger.info("PostgreSQL connecté (schéma présent)")
    else:
        logger.warning(
            "Table 'chunks' absente : démarrez le backend Node.js pour créer le schéma."
        )


def check_db() -> bool:
    try:
        with get_cursor() as cur:
            cur.execute("SELECT 1")
        return True
    except Exception:
        return False


def _unique_ids(document_ids: Iterable) -> list:
    return sorted({int(d) for d in (document_ids or []) if d is not None})


def get_document_names_with_meta(document_ids) -> Tuple[Dict[int, str], Dict[int, dict]]:
    """Retourne (names, meta) en une seule requête.

    meta[id] = {filename, original_name, is_dataset}
    """
    ids = _unique_ids(document_ids)
    if not ids:
        return {}, {}

    with get_cursor() as cur:
        cur.execute(
            "SELECT id, filename, original_name FROM documents WHERE id = ANY(%s)",
            (ids,),
        )
        rows = cur.fetchall()

    names: Dict[int, str] = {}
    meta: Dict[int, dict] = {}
    for doc_id, filename, original_name in rows:
        names[doc_id] = original_name or filename
        is_dataset = bool(filename) and os.path.exists(
            os.path.join(config.DATASET_DIR, os.path.basename(filename))
        )
        meta[doc_id] = {
            "filename": filename,
            "original_name": original_name,
            "is_dataset": is_dataset,
        }
    return names, meta


def get_document_names(document_ids) -> Dict[int, str]:
    return get_document_names_with_meta(document_ids)[0]


def set_document_status(document_id: int, status: str) -> None:
    with get_cursor() as cur:
        cur.execute(
            "UPDATE documents SET status = %s, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            (status, document_id),
        )


def delete_chunks(document_id: int) -> int:
    with get_cursor() as cur:
        cur.execute("DELETE FROM chunks WHERE document_id = %s", (document_id,))
        return cur.rowcount


def fetch_chunks(document_id: int) -> list:
    with get_cursor() as cur:
        cur.execute(
            """
            SELECT content, page_number, section, chunk_index
            FROM chunks WHERE document_id = %s ORDER BY chunk_index ASC
            """,
            (document_id,),
        )
        rows = cur.fetchall()
    return [
        {"content": r[0], "page_number": r[1], "section": r[2], "chunk_index": r[3]}
        for r in rows
    ]
