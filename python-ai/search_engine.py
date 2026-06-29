import re
from models import Document
from embedding_engine import get_embedding


class SearchEngine:
    @staticmethod
    def hybrid_search(query, limit=30, document_id=None, document_ids=None):
        """
        Combine recherche exacte par mots-clés et recherche vectorielle.
        Les correspondances littérales passent en premier, puis les résultats
        sémantiques complètent la liste.
        """
        results = []
        seen_ids = set()
        keywords = re.findall(r"\b\w{3,}\b", query.lower())

        allowed_ids = [document_id] if document_id else document_ids

        if keywords:
            for row in Document.force_keyword_search(keywords, limit * 3, allowed_ids):
                if document_id and row["document_id"] != document_id:
                    continue
                if row["id"] in seen_ids:
                    continue
                row["similarity"] = max(float(row.get("similarity", 0.0)), 1.0)
                seen_ids.add(row["id"])
                results.append(row)

        embedding = get_embedding(query)
        for row in Document.semantic_search(embedding, limit * 2, allowed_ids):
            if document_id and row["document_id"] != document_id:
                continue
            if row["id"] in seen_ids:
                continue
            seen_ids.add(row["id"])
            results.append(row)

        results.sort(key=lambda item: item.get("similarity", 0), reverse=True)
        return results[:limit]
