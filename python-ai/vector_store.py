from typing import List, Optional
from database import get_connection

class VectorStore:
    def _vector_literal(self, vector: List[float]) -> str:
        return "[" + ",".join(str(v) for v in vector) + "]"

    def search(
        self,
        query_vector: List[float],
        top_k: int = 10,
        document_ids: Optional[List[int]] = None,
    ):
        conn = get_connection()
        cur = conn.cursor()
        vector = self._vector_literal(query_vector)

        if document_ids:
            cur.execute("""
                SELECT id, content, content_hash, page_number, section,
                       chunk_index, document_id,
                       1 - (embedding <=> %s::vector) AS score
                FROM chunks
                WHERE document_id = ANY(%s)
                ORDER BY embedding <=> %s::vector
                LIMIT %s
            """, (vector, document_ids, vector, top_k))
        else:
            cur.execute("""
                SELECT id, content, content_hash, page_number, section,
                       chunk_index, document_id,
                       1 - (embedding <=> %s::vector) AS score
                FROM chunks
                ORDER BY embedding <=> %s::vector
                LIMIT %s
            """, (vector, vector, top_k))

        rows = cur.fetchall()
        cur.close()

        results = []
        for row in rows:
            score = float(row[7] or 0)
            results.append({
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
                }
            })
        return results

    def lexical_search(self, query: str, top_k: int = 10, document_ids: Optional[List[int]] = None):
        import re
        terms = [t for t in re.findall(r"\w+", query.lower()) if len(t) > 1]
        if not terms:
            terms = [query.lower()]

        conn = get_connection()
        cur = conn.cursor()

        conditions = " OR ".join(["content ILIKE %s"] * len(terms))
        patterns = [f"%{term}%" for term in terms]
        params = patterns.copy()

        if document_ids:
            sql = f"""
                SELECT id, content, content_hash, page_number, section,
                       chunk_index, document_id
                FROM chunks
                WHERE {conditions} AND document_id = ANY(%s)
                ORDER BY chunk_index ASC
                LIMIT %s
            """
            params.append(document_ids)
            params.append(top_k * 3)
        else:
            sql = f"""
                SELECT id, content, content_hash, page_number, section,
                       chunk_index, document_id
                FROM chunks
                WHERE {conditions}
                ORDER BY chunk_index ASC
                LIMIT %s
            """
            params.append(top_k * 3)

        cur.execute(sql, params)
        rows = cur.fetchall()
        cur.close()

        results = []
        for row in rows:
            content_lower = (row[1] or "").lower()
            match_count = sum(1 for term in terms if term in content_lower)
            score = match_count / len(terms) if terms else 0

            results.append({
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
                }
            })

        results.sort(key=lambda r: r["score"], reverse=True)
        return results[:top_k]

vector_store = VectorStore()
