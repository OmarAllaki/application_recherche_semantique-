import os
from typing import List

import requests
from dotenv import load_dotenv

load_dotenv()

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
CHAT_MODEL = os.getenv("OLLAMA_CHAT_MODEL", os.getenv("LLM_MODEL", "llama3.2"))


def _extractive_fallback(question: str, context: str) -> str:
    if not context.strip():
        return "Je n'ai trouvé aucun passage exploitable dans les documents indexés."

    segments = [segment.strip() for segment in context.split("\n") if segment.strip()]
    question_terms = {term.lower() for term in question.split() if len(term) > 2}

    if question_terms:
        ranked = sorted(
            segments,
            key=lambda segment: sum(
                1 for term in question_terms if term in segment.lower()
            ),
            reverse=True,
        )
        best = ranked[0]
    else:
        best = segments[0]

    return (
        "Le modèle de génération n'est pas disponible pour le moment. "
        f"Voici le passage le plus pertinent trouvé dans vos documents : {best[:500]}"
    )


class RAGEngine:

    def __init__(self, embedder, vector_store, llm):

        """
        embedder: module qui transforme texte → vecteur
        vector_store: pgvector / FAISS / autre
        llm: modèle de génération (OpenAI, Ollama, etc.)
        """

        self.embedder = embedder
        self.vector_store = vector_store
        self.llm = llm

    # -----------------------
    # INDEXATION
    # -----------------------
    def index_chunks(self, chunks: List[dict]):

        vectors = []

        for chunk in chunks:

            embedding = self.embedder.embed(chunk["content"])

            vectors.append({
                "embedding": embedding,
                "metadata": chunk
            })

        self.vector_store.upsert(vectors)

        return len(vectors)

    # -----------------------
    # RETRIEVAL
    # -----------------------
    def retrieve(self, query: str, top_k: int = 5):

        query_vector = self.embedder.embed(query)

        results = self.vector_store.search(
            query_vector,
            top_k=top_k
        )

        return results

    # -----------------------
    # GENERATION (RAG)
    # -----------------------
    def generate_answer(self, query: str, top_k: int = 5):

        docs = self.retrieve(query, top_k=top_k)

        context = "\n\n".join(
            [d["metadata"]["content"] for d in docs]
        )

        prompt = f"""
Tu es un assistant IA. Répond uniquement avec le contexte.

CONTEXTE:
{context}

QUESTION:
{query}

Réponse:
"""

        response = self.llm.generate(prompt)

        return {
            "answer": response,
            "sources": [
                d["metadata"] for d in docs
            ]
        }


def generate_answer(question: str, context: str) -> str:
    if not context.strip():
        return "Je n'ai trouvé aucun contexte pertinent dans vos documents."

    # Truncate context if too long to avoid timeout
    max_context_length = 8000
    if len(context) > max_context_length:
        context = context[:max_context_length] + "..."

    prompt = f"""Tu es un assistant IA spécialisé dans la recherche documentaire.
Réponds uniquement en te basant sur le contexte fourni ci-dessous.
Si la réponse n'est pas dans le contexte, dis-le clairement en français.
Réponds de façon concise, structurée et utile. Utilise des puces si nécessaire.

CONTEXTE:
{context}

QUESTION:
{question}

Réponse:"""

    try:
        response = requests.post(
            f"{OLLAMA_HOST}/api/generate",
            json={
                "model": CHAT_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.2,
                    "top_p": 0.9,
                    "num_predict": 400,
                    "num_ctx": 4096
                }
            },
            timeout=60,
        )
        response.raise_for_status()
        answer = response.json().get("response", "").strip()
        return answer or _extractive_fallback(question, context)
    except Exception as e:
        print(f"⚠️ Erreur LLM: {e}")
        return _extractive_fallback(question, context)
