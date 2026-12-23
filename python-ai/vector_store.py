"""Accès aux chunks : recherche vectorielle (pgvector/HNSW) et plein texte (FTS)."""
import logging
import re
from typing import List, Optional

from database import get_cursor

logger = logging.getLogger("python-ai.vector_store")

_COLUMNS = "id, content, content_hash, page_number, section, chunk_index, document_id"


def _row_to_result(row, score: float) -> dict:
    return {
        "id": row[0],
        "score": score,
        "similarity": score,
        "content": row[1],
        "document_id": row[6],
        "metadata": {
            "content": row[1],
            "content_hash": row[2],
            "page_number": row[3],
            "section": row[4],
            "chunk_index": row[5],
            "document_id": row[6],
        },
    }


def _terms(query: str) -> List[str]:
    terms = [t for t in re.findall(r"\w+", query.lower()) if len(t) > 1]
    # dédoublonnage en conservant l'ordre
    return list(dict.fromkeys(terms))


class VectorStore:
    @staticmethod
    def _try_set(cur, statement: str) -> None:
        """Applique un paramètre de session sans casser la transaction s'il n'existe pas."""
        cur.execute("SAVEPOINT set_param")
        try:
            cur.execute(statement)
            cur.execute("RELEASE SAVEPOINT set_param")
        except Exception:
            cur.execute("ROLLBACK TO SAVEPOINT set_param")

    @staticmethod
    def _vector_literal(vector: List[float]) -> str:
        return "[" + ",".join(f"{v:.7g}" for v in vector) + "]"

    # ------------------------------------------------------------------ #
    # Recherche sémantique (distance cosinus, index HNSW)
    # ------------------------------------------------------------------ #
    def search(self, query_vector: List[float], top_k: int = 10,
               document_ids: Optional[List[int]] = None) -> List[dict]:
        if not query_vector:
            raise ValueError("Vecteur de requête vide")

        vector = self._vector_literal(query_vector)
        where = "embedding IS NOT NULL"
        params: list = [vector]
        if document_ids:
            where += " AND document_id = ANY(%s)"
            params.append(list(document_ids))
        params.extend([vector, top_k])

        with get_cursor() as cur:
            # Meilleur rappel de l'index HNSW + scan itératif si filtre (pgvector >= 0.8)
            self._try_set(cur, "SET LOCAL hnsw.ef_search = 100")
            if document_ids:
                self._try_set(cur, "SET LOCAL hnsw.iterative_scan = relaxed_order")
            cur.execute(
                f"""
                SELECT {_COLUMNS}, 1 - (embedding <=> %s::vector) AS score
                FROM chunks
                WHERE {where}
                ORDER BY embedding <=> %s::vector
                LIMIT %s
                """,
                params,
            )
            rows = cur.fetchall()

        return [_row_to_result(r, float(r[7] or 0)) for r in rows]

    # ------------------------------------------------------------------ #
    # Recherche lexicale : full-text PostgreSQL classé par ts_rank_cd,
    # repli sur ILIKE (index trigram) si rien n'est trouvé.
    # ------------------------------------------------------------------ #
    def lexical_search(self, query: str, top_k: int = 10,
                       document_ids: Optional[List[int]] = None) -> List[dict]:
        terms = _terms(query)
        if not terms:
            return []

        try:
            results = self._fts_search(terms, top_k, document_ids)
        except Exception as exc:  # colonne content_tsv absente (ancien schéma)
            logger.info("FTS indisponible (%s), repli ILIKE", exc)
            results = []

        if not results:
            results = self._ilike_search(terms, top_k, document_ids)
        return results

    def _fts_search(self, terms: List[str], top_k: int,
                    document_ids: Optional[List[int]]) -> List[dict]:
        # Termes déjà assainis (\w+) ; préfixe :* pour matcher les variantes
        tsquery = " | ".join(f"{t}:*" for t in terms)
        where = "content_tsv @@ q"
        params: list = [tsquery]
        if document_ids:
            where += " AND document_id = ANY(%s)"
            params.append(list(document_ids))
        params.append(top_k)

        with get_cursor() as cur:
            cur.execute(
                f"""
                SELECT {_COLUMNS}, ts_rank_cd(content_tsv, q, 32) AS rank
                FROM chunks, to_tsquery('simple', %s) AS q
                WHERE {where}
                ORDER BY rank DESC
                LIMIT %s
                """,
                params,
            )
            rows = cur.fetchall()

        return self._score_by_coverage(rows, terms)

    def _ilike_search(self, terms: List[str], top_k: int,
                      document_ids: Optional[List[int]]) -> List[dict]:
        conditions = " OR ".join(["content ILIKE %s"] * len(terms))
        params: list = [f"%{t}%" for t in terms]
        where = f"({conditions})"
        if document_ids:
            where += " AND document_id = ANY(%s)"
            params.append(list(document_ids))
        params.append(top_k * 3)

        with get_cursor() as cur:
            cur.execute(
                f"SELECT {_COLUMNS}, 0 FROM chunks WHERE {where} LIMIT %s", params
            )
            rows = cur.fetchall()

        return self._score_by_coverage(rows, terms)[:top_k]

    @staticmethod
    def _score_by_coverage(rows, terms: List[str]) -> List[dict]:
        """Score = part des termes présents (0..1), départagé par le rang SQL."""
        results = []
        for r in rows:
            content = (r[1] or "").lower()
            coverage = sum(1 for t in terms if t in content) / len(terms)
            rank = float(r[7] or 0)
            res = _row_to_result(r, round(coverage, 4))
            res["_rank"] = rank
            results.append(res)
        results.sort(key=lambda x: (x["score"], x["_rank"]), reverse=True)
        for res in results:
            res.pop("_rank", None)
        return results


vector_store = VectorStore()
