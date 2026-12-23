"""Moteur de recherche : lexical, sémantique, hybride (RRF) + réponses par document."""
import hashlib
import json
import logging
import threading
import time
from collections import OrderedDict, defaultdict
from typing import Any, Dict, List, Optional

import config
from database import get_document_names_with_meta
from highlighter import build_snippet, extract_terms, highlight_html
from rag_engine import generate_answer

logger = logging.getLogger("python-ai.search")


class TTLCache:
    """Petit cache LRU thread-safe avec expiration."""

    def __init__(self, maxsize: int, ttl: int):
        self.maxsize = maxsize
        self.ttl = ttl
        self._data: "OrderedDict[str, tuple]" = OrderedDict()
        self._lock = threading.Lock()

    @staticmethod
    def make_key(*parts: Any) -> str:
        raw = json.dumps(parts, sort_keys=True, default=str)
        return hashlib.sha1(raw.encode("utf-8")).hexdigest()

    def get(self, key: str):
        if self.ttl <= 0:
            return None
        with self._lock:
            item = self._data.get(key)
            if not item:
                return None
            expires, value = item
            if expires < time.time():
                self._data.pop(key, None)
                return None
            self._data.move_to_end(key)
            return value

    def set(self, key: str, value) -> None:
        if self.ttl <= 0:
            return
        with self._lock:
            self._data[key] = (time.time() + self.ttl, value)
            self._data.move_to_end(key)
            while len(self._data) > self.maxsize:
                self._data.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._data.clear()


def _doc_id(r: dict):
    return r.get("document_id") or (r.get("metadata") or {}).get("document_id")


def _content(r: dict) -> str:
    return (r.get("metadata") or {}).get("content") or r.get("content") or ""


def _key(r: dict):
    return r.get("id") or (r.get("metadata") or {}).get("content_hash") or id(r)


class SearchEngine:
    def __init__(self, vector_store, embedder):
        self.vector_store = vector_store
        self.embedder = embedder
        self.cache = TTLCache(config.SEARCH_CACHE_SIZE, config.SEARCH_CACHE_TTL)

    # ------------------------------------------------------------------ #
    # Briques de base
    # ------------------------------------------------------------------ #
    def semantic_search(self, query: str, top_k: int = 10, document_ids=None) -> List[dict]:
        query_vector = self.embedder.embed(query)
        if query_vector:
            try:
                return self.vector_store.search(query_vector, top_k=top_k,
                                                document_ids=document_ids)
            except Exception as exc:
                logger.warning("Recherche vectorielle en échec : %s", exc)
        logger.info("Repli sémantique -> lexical")
        return self.lexical_search(query, top_k, document_ids=document_ids)

    def lexical_search(self, query: str, top_k: int = 10, document_ids=None) -> List[dict]:
        return self.vector_store.lexical_search(query, top_k=top_k,
                                                document_ids=document_ids)

    def hybrid_search(self, query: str, top_k: int = 10, document_ids=None,
                      k: int = 60) -> List[dict]:
        """Fusion Reciprocal Rank Fusion (RRF) des résultats sémantiques et lexicaux.

        La RRF ne dépend pas de l'échelle des scores, ce qui la rend robuste
        pour combiner distance cosinus et rang full-text.
        """
        semantic = self.semantic_search(query, top_k, document_ids=document_ids)
        lexical = self.lexical_search(query, top_k, document_ids=document_ids)

        fused: Dict[Any, float] = defaultdict(float)
        by_key: Dict[Any, dict] = {}
        for results in (semantic, lexical):
            for rank, r in enumerate(results):
                key = _key(r)
                fused[key] += 1.0 / (k + rank + 1)
                by_key.setdefault(key, r)

        ordered = sorted(by_key.items(), key=lambda kv: fused[kv[0]], reverse=True)
        out = []
        for key, r in ordered[:top_k]:
            r = dict(r)
            r["similarity"] = r.get("similarity", r.get("score", 0))
            r["score"] = round(fused[key], 6)
            out.append(r)
        return out

    # ------------------------------------------------------------------ #
    # API publique
    # ------------------------------------------------------------------ #
    def search(self, query: str, top_k: int = 20, mode: str = "normal", document_ids=None):
        ids = sorted(document_ids) if document_ids else None
        cache_key = TTLCache.make_key("search", query.strip().lower(), top_k, mode, ids)
        cached = self.cache.get(cache_key)
        if cached is not None:
            return {**cached, "cached": True}

        if mode == "semantic":
            results = self.semantic_search(query, top_k, document_ids=ids)
        else:
            results = self.lexical_search(query, top_k, document_ids=ids)

        names, meta = get_document_names_with_meta([_doc_id(r) for r in results])
        formatted = self._format_results(query, results, mode, names, meta)
        answers = (
            self._build_document_answers(query, results, names, meta)
            if mode == "semantic" else []
        )

        payload = {
            "query": query,
            "mode": mode,
            "total": len(formatted),
            "results": formatted,
            "document_answers": answers,
        }
        self.cache.set(cache_key, payload)
        return payload

    def ask(self, question: str, limit: int = 20, document_ids=None) -> dict:
        ids = sorted(document_ids) if document_ids else None
        cache_key = TTLCache.make_key("ask", question.strip().lower(), limit, ids)
        cached = self.cache.get(cache_key)
        if cached is not None:
            return {**cached, "cached": True}

        results = self.hybrid_search(question, limit, document_ids=ids)
        if not results:
            return {
                "answer": "Je n'ai trouvé aucun contenu pertinent dans vos documents.",
                "answer_html": "",
                "sources": [],
                "document_answers": [],
            }

        terms = extract_terms(question)
        grouped = self._group_by_document(results)
        names, meta = get_document_names_with_meta(list(grouped.keys()))
        top_docs = list(grouped.items())[:2]

        # Un seul appel LLM global ultra-rapide + meilleur extrait par document
        global_ctx = "\n\n---\n\n".join(_content(r) for r in results[:6])
        answer = generate_answer(question, global_ctx)

        sources = [
            {
                "document_id": _doc_id(r),
                "document_title": names.get(_doc_id(r)),
                "similarity": r.get("similarity", 0),
                "page_number": (r.get("metadata") or {}).get("page_number"),
                "content": _content(r)[:200],
                "content_html": highlight_html(_content(r)[:200], terms),
            }
            for r in results[:10]
        ]

        document_answers = []
        for doc_id, chunks in top_docs:
            doc_meta = meta.get(doc_id, {})
            best_snippet = build_snippet(_content(chunks[0]), question, max_length=320)
            document_answers.append({
                "document_id": doc_id,
                "document_title": names.get(doc_id) or f"Document #{doc_id}",
                "document_filename": doc_meta.get("filename"),
                "is_dataset": bool(doc_meta.get("is_dataset")),
                "passage_count": len(chunks),
                "answer": best_snippet["snippet"],
                "answer_html": best_snippet["snippet_html"],
            })

        payload = {
            "answer": answer,
            "answer_html": highlight_html(answer, terms),
            "sources": sources,
            "document_answers": document_answers,
        }
        self.cache.set(cache_key, payload)
        return payload

    # ------------------------------------------------------------------ #
    # Helpers
    # ------------------------------------------------------------------ #
    @staticmethod
    def _group_by_document(results: List[dict]) -> "OrderedDict[int, List[dict]]":
        grouped: "OrderedDict[int, List[dict]]" = OrderedDict()
        for r in results:
            doc_id = _doc_id(r)
            if doc_id is not None:
                grouped.setdefault(doc_id, []).append(r)
        return grouped

    def _format_results(self, query: str, results: List[dict], mode: str,
                        names: Dict[int, str], meta_map: Dict[int, dict]) -> List[dict]:
        formatted = []
        for r in results:
            meta = r.get("metadata") or {}
            doc_id = _doc_id(r)
            snippet = build_snippet(_content(r), query)
            doc_meta = meta_map.get(doc_id, {})
            formatted.append({
                "title": names.get(doc_id) or self._generate_title(meta, doc_id),
                "snippet": snippet["snippet"],
                "snippet_html": snippet["snippet_html"],
                "highlights": snippet["highlights"],
                "page_number": meta.get("page_number"),
                "section": meta.get("section"),
                "score": round(float(r.get("score", 0)), 4),
                "chunk_index": meta.get("chunk_index"),
                "document_id": doc_id,
                "document_filename": doc_meta.get("filename"),
                "is_dataset": bool(doc_meta.get("is_dataset")),
                "mode": mode,
            })
        return formatted

    @staticmethod
    def _format_passage(query: str, r: dict) -> dict:
        snippet = build_snippet(_content(r), query)
        return {
            "snippet": snippet["snippet"],
            "snippet_html": snippet["snippet_html"],
            "page_number": (r.get("metadata") or {}).get("page_number"),
            "score": round(float(r.get("score", 0)), 4),
        }

    def _build_document_answers(self, query: str, results: List[dict],
                                names: Dict[int, str], meta: Dict[int, dict]) -> List[dict]:
        grouped = self._group_by_document(results)
        if not grouped:
            return []

        top_ids = sorted(
            grouped,
            key=lambda d: max(c.get("score", 0) for c in grouped[d]),
            reverse=True,
        )[:3]

        top_chunks = {}
        for doc_id in top_ids:
            chunks = sorted(grouped[doc_id], key=lambda c: c.get("score", 0), reverse=True)
            top_chunks[doc_id] = chunks[:4]

        terms = extract_terms(query)
        out = []
        for idx, doc_id in enumerate(top_ids):
            doc_meta = meta.get(doc_id, {})
            chunks_for_doc = top_chunks[doc_id]
            if idx == 0:
                ctx = "\n\n".join(_content(c) for c in chunks_for_doc[:3])
                answer = generate_answer(query, ctx)
                answer_html = highlight_html(answer, terms) if answer else ""
            else:
                best = build_snippet(_content(chunks_for_doc[0]), query, max_length=320)
                answer = best["snippet"]
                answer_html = best["snippet_html"]
            out.append({
                "document_id": doc_id,
                "document_title": names.get(doc_id) or f"Document #{doc_id}",
                "document_filename": doc_meta.get("filename"),
                "is_dataset": bool(doc_meta.get("is_dataset")),
                "passage_count": len(grouped[doc_id]),
                "answer": answer,
                "answer_html": answer_html,
                "passages": [self._format_passage(query, c) for c in chunks_for_doc],
            })
        return out

    @staticmethod
    def _generate_title(meta: Dict[str, Any], document_id=None) -> str:
        if document_id:
            return f"Document #{document_id}"
        if meta.get("section"):
            return meta["section"]
        if meta.get("page_number"):
            return f"Page {meta['page_number']}"
        return "Document"
