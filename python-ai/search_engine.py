from collections import defaultdict
from typing import Any, Dict, List, Optional

from database import get_document_names
from highlighter import build_snippet, extract_terms
from rag_engine import generate_answer


class SearchEngine:

    def __init__(self, vector_store, embedder, text_searcher=None):
        self.vector_store = vector_store
        self.embedder = embedder
        self.text_searcher = text_searcher

    def semantic_search(
        self,
        query: str,
        top_k: int = 10,
        document_ids=None,
    ):
        try:
            query_vector = self.embedder.embed(query)

            results = self.vector_store.search(
                query_vector=query_vector,
                top_k=top_k * 2,  # Fetch more results for better quality
                document_ids=document_ids,
            )
            # Return only top_k results
            results = results[:top_k]
        except Exception as exc:
            print(f"⚠️ Fallback sémantique -> lexicale : {exc}")
            results = self.lexical_search(
                query,
                top_k=top_k,
                document_ids=document_ids,
            )

        for r in results:
            r["score"] = r.get("score", 0.0)

        return results

    def lexical_search(
        self,
        query: str,
        top_k: int = 10,
        document_ids=None,
    ):
        if self.text_searcher:
            return self.text_searcher.search(query, top_k=top_k)

        if hasattr(self.vector_store, "lexical_search"):
            return self.vector_store.lexical_search(
                query,
                top_k=top_k,
                document_ids=document_ids,
            )

        return []

    def hybrid_search(
        self,
        query: str,
        top_k: int = 10,
        alpha: float = 0.7,
        document_ids=None,
    ):
        semantic = self.semantic_search(
            query,
            top_k,
            document_ids=document_ids,
        )
        lexical = self.lexical_search(
            query,
            top_k,
            document_ids=document_ids,
        )

        scores = {}

        for r in semantic:
            # Sécurité pour éviter les erreurs
            if "metadata" in r and "content_hash" in r["metadata"]:
                key = r["metadata"]["content_hash"]
                scores[key] = scores.get(key, 0) + alpha * r.get("score", 0)

        for r in lexical:
            if "metadata" in r and "content_hash" in r["metadata"]:
                key = r["metadata"]["content_hash"]
                scores[key] = scores.get(key, 0) + (1 - alpha) * r.get("score", 0.5)

        all_results = semantic + lexical
        unique = {}

        for r in all_results:
            if "metadata" in r and "content_hash" in r["metadata"]:
                key = r["metadata"]["content_hash"]
                if key not in unique:
                    unique[key] = r

        final_results = list(unique.values())
        final_results.sort(
            key=lambda x: scores.get(x["metadata"]["content_hash"], 0) if "metadata" in x and "content_hash" in x["metadata"] else 0,
            reverse=True,
        )

        for r in final_results:
            if "metadata" in r and "content_hash" in r["metadata"]:
                r["score"] = scores.get(r["metadata"]["content_hash"], r.get("score", 0))

        return final_results[:top_k]

    def search(self, query: str, top_k: int = 20, mode: str = "normal", document_ids=None):
        if mode == "semantic":
            return self.search_semantic(query, top_k, document_ids=document_ids)

        return self.search_normal(query, top_k, document_ids=document_ids)

    def search_normal(self, query: str, top_k: int = 20, document_ids=None):
        results = self.lexical_search(query, top_k, document_ids=document_ids)
        formatted = self._format_results(query, results, mode="normal")

        return {
            "query": query,
            "mode": "normal",
            "total": len(formatted),
            "results": formatted,
            "document_answers": [],
        }

    def search_semantic(self, query: str, top_k: int = 20, document_ids=None):
        results = self.semantic_search(query, top_k, document_ids=document_ids)
        formatted = self._format_results(query, results, mode="semantic")
        document_answers = self._build_document_answers(query, results)

        return {
            "query": query,
            "mode": "semantic",
            "total": len(formatted),
            "results": formatted,
            "document_answers": document_answers,
        }

    def _format_results(self, query: str, results: List[dict], mode: str):
        # Extraire les document_id en sécurité
        doc_ids = []
        for r in results:
            if "document_id" in r:
                doc_ids.append(r["document_id"])
            elif "metadata" in r and "document_id" in r["metadata"]:
                doc_ids.append(r["metadata"]["document_id"])
        
        doc_names = get_document_names(doc_ids)
        formatted = []

        for r in results:
            # Sécuriser l'accès aux métadonnées
            if "metadata" in r:
                meta = r["metadata"]
                doc_id = r.get("document_id") or meta.get("document_id")
                content = meta.get("content", r.get("content", ""))
            else:
                meta = {}
                doc_id = r.get("document_id")
                content = r.get("content", "")
            
            snippet_data = build_snippet(content, query)

            formatted.append({
                "title": doc_names.get(
                    doc_id,
                    self._generate_title(meta, doc_id),
                ),
                "snippet": snippet_data["snippet"],
                "snippet_html": snippet_data["snippet_html"],
                "highlights": snippet_data["highlights"],
                "page_number": meta.get("page_number"),
                "section": meta.get("section"),
                "score": round(float(r.get("score", 0)), 4),
                "chunk_index": meta.get("chunk_index"),
                "document_id": doc_id,
                "mode": mode,
            })

        return formatted

    def _format_single(self, query: str, result: dict) -> dict:
        if "metadata" in result:
            meta = result["metadata"]
            content = meta.get("content", result.get("content", ""))
        else:
            meta = {}
            content = result.get("content", "")
            
        snippet_data = build_snippet(content, query)

        return {
            "snippet": snippet_data["snippet"],
            "snippet_html": snippet_data["snippet_html"],
            "page_number": meta.get("page_number"),
            "score": round(float(result.get("score", 0)), 4),
        }

    def _build_document_answers(self, query: str, results: List[dict]):
        if not results:
            return []

        grouped: Dict[int, List[dict]] = defaultdict(list)

        for r in results:
            doc_id = r.get("document_id")
            if doc_id is None and "metadata" in r:
                doc_id = r["metadata"].get("document_id")
                
            if doc_id is not None:
                grouped[doc_id].append(r)

        if not grouped:
            return []

        doc_ids = list(grouped.keys())
        doc_names = get_document_names(doc_ids)

        answers = []

        for doc_id in sorted(
            grouped.keys(),
            key=lambda d: max(c.get("score", 0) for c in grouped[d]) if grouped[d] else 0,
            reverse=True,
        )[:5]:
            chunks = grouped[doc_id]
            chunks.sort(key=lambda c: c.get("score", 0), reverse=True)
            top_chunks = chunks[:4]
            
            # Sécuriser l'extraction du contexte
            contexts = []
            for c in top_chunks:
                if "metadata" in c:
                    contexts.append(c["metadata"].get("content", ""))
                else:
                    contexts.append(c.get("content", ""))
                    
            context = "\n\n".join(contexts)

            try:
                answer = generate_answer(query, context)
            except Exception as e:
                print(f"⚠️ Erreur génération réponse: {e}")
                answer = contexts[0][:300] if contexts else ""

            # Sécuriser le titre du document
            doc_title = doc_names.get(doc_id, f"Document #{doc_id}")

            answers.append({
                "document_id": doc_id,
                "document_title": doc_title,
                "passage_count": len(chunks),
                "answer": answer,
                "answer_html": self._highlight_answer(answer, query),
                "passages": [
                    self._format_single(query, c) for c in top_chunks
                ],
            })

        return answers

    def _highlight_answer(self, answer: str, query: str) -> str:
        if not answer:
            return ""
        terms = extract_terms(query)
        from highlighter import highlight_html
        return highlight_html(answer, terms)

    def _generate_title(self, meta: Dict[str, Any], document_id=None):
        if document_id:
            return f"Document #{document_id}"

        if meta.get("section"):
            return meta["section"]

        if meta.get("page_number"):
            return f"Page {meta['page_number']}"

        return "Document"
