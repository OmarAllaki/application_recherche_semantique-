"""Génération d'embeddings via Ollama.

- Utilise l'endpoint batch `/api/embed` (plusieurs textes par requête) : beaucoup
  plus rapide que l'ancien `/api/embeddings` appelé texte par texte.
- Bascule automatiquement sur `/api/embeddings` pour les vieilles versions d'Ollama.
- Les embeddings de requêtes sont mis en cache (LRU) : une même recherche
  répétée ne recalcule pas le vecteur.
"""
import logging
import threading
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from typing import List, Optional

import requests
from requests.adapters import HTTPAdapter

import config

logger = logging.getLogger("python-ai.embeddings")


def _make_session() -> requests.Session:
    session = requests.Session()
    adapter = HTTPAdapter(pool_connections=16, pool_maxsize=32)
    session.mount("http://", adapter)
    session.mount("https://", adapter)
    return session


class EmbeddingEngine:
    def __init__(self, host: str = config.OLLAMA_HOST, model: str = config.EMBED_MODEL):
        self.host = host
        self.model = model
        self.session = _make_session()
        self._batch_supported: Optional[bool] = None
        self._lock = threading.Lock()
        self.dimension: Optional[int] = None

    # ------------------------------------------------------------------ #
    def _embed_batch_native(self, texts: List[str]) -> List[List[float]]:
        resp = self.session.post(
            f"{self.host}/api/embed",
            json={"model": self.model, "input": texts, "truncate": True},
            timeout=config.EMBED_TIMEOUT,
        )
        if resp.status_code == 404 and "model" not in resp.text.lower():
            raise NotImplementedError("/api/embed indisponible")
        resp.raise_for_status()
        embeddings = resp.json().get("embeddings") or []
        if len(embeddings) != len(texts):
            raise ValueError("Nombre d'embeddings inattendu")
        return embeddings

    def _embed_single_legacy(self, text: str) -> List[float]:
        resp = self.session.post(
            f"{self.host}/api/embeddings",
            json={"model": self.model, "prompt": text},
            timeout=config.EMBED_TIMEOUT,
        )
        resp.raise_for_status()
        emb = resp.json().get("embedding")
        if not emb:
            raise ValueError("Aucun vecteur retourné")
        return emb

    def _embed_many(self, texts: List[str]) -> List[List[float]]:
        if self._batch_supported is not False:
            try:
                result = self._embed_batch_native(texts)
                self._batch_supported = True
                return result
            except NotImplementedError:
                logger.info("Ollama ancien : bascule sur /api/embeddings")
                self._batch_supported = False
        return [self._embed_single_legacy(t) for t in texts]

    # ------------------------------------------------------------------ #
    def embed(self, text: str) -> Optional[List[float]]:
        """Embedding d'un texte (avec cache LRU). Retourne None si Ollama indisponible."""
        try:
            return list(_cached_embed(self, text))
        except Exception as exc:
            logger.warning("Erreur embedding : %s", exc)
            return None

    def embed_batch(self, texts: List[str], batch_size: int = config.EMBED_BATCH_SIZE,
                    max_workers: int = config.EMBED_WORKERS) -> List[Optional[List[float]]]:
        """Embeddings d'une liste de textes, par lots, en parallèle."""
        if not texts:
            return []

        batches = [
            (start, texts[start:start + batch_size])
            for start in range(0, len(texts), batch_size)
        ]
        results: List[Optional[List[float]]] = [None] * len(texts)

        def run(item):
            start, batch = item
            try:
                return start, self._embed_many(batch)
            except Exception as exc:
                logger.warning("Lot %s en échec (%s), tentative unitaire", start, exc)
                out = []
                for t in batch:
                    try:
                        out.append(self._embed_many([t])[0])
                    except Exception:
                        out.append(None)
                return start, out

        done = 0
        with ThreadPoolExecutor(max_workers=max(1, max_workers)) as pool:
            for start, embs in pool.map(run, batches):
                for offset, emb in enumerate(embs):
                    results[start + offset] = emb
                done += len(embs)
                logger.info("Embeddings : %s/%s", done, len(texts))

        first = next((e for e in results if e), None)
        if first and self.dimension is None:
            self.dimension = len(first)
        return results


@lru_cache(maxsize=1024)
def _cached_embed(engine: EmbeddingEngine, text: str) -> tuple:
    return tuple(engine._embed_many([text])[0])


embedding_engine = EmbeddingEngine()


def test_ollama() -> bool:
    vec = embedding_engine.embed("health check")
    if vec:
        embedding_engine.dimension = len(vec)
        logger.info("Ollama embeddings OK (dimension %s)", len(vec))
        return True
    logger.warning("Ollama indisponible à %s", config.OLLAMA_HOST)
    return False


def check_ollama() -> bool:
    try:
        r = embedding_engine.session.get(f"{config.OLLAMA_HOST}/api/tags", timeout=3)
        return r.ok
    except Exception:
        return False
