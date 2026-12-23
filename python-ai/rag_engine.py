"""Génération de réponses (RAG) via le LLM Ollama."""
import logging
from concurrent.futures import ThreadPoolExecutor
from typing import List, Sequence, Tuple

import requests
from requests.adapters import HTTPAdapter

import config

logger = logging.getLogger("python-ai.rag")

_session = requests.Session()
_session.mount("http://", HTTPAdapter(pool_connections=8, pool_maxsize=16))
_session.mount("https://", HTTPAdapter(pool_connections=8, pool_maxsize=16))

# Pool partagé pour paralléliser les appels au LLM (réponses par document, etc.)
_llm_pool = ThreadPoolExecutor(max_workers=max(1, config.LLM_CONCURRENCY),
                               thread_name_prefix="llm")

PROMPT_TEMPLATE = """Tu es un assistant IA spécialisé dans la recherche documentaire.
Réponds uniquement en te basant sur le contexte fourni ci-dessous.
Si la réponse n'est pas dans le contexte, dis-le clairement.
Réponds en français, de façon concise, précise et structurée.

CONTEXTE:
{context}

QUESTION:
{question}

Réponse:"""


def _extractive_fallback(question: str, context: str) -> str:
    if not context.strip():
        return "Je n'ai trouvé aucun passage exploitable dans les documents indexés."

    segments = [s.strip() for s in context.split("\n") if s.strip()]
    terms = {t.lower() for t in question.split() if len(t) > 2}
    best = (
        max(segments, key=lambda s: sum(1 for t in terms if t in s.lower()))
        if terms else segments[0]
    )
    return (
        "Le modèle de génération n'est pas disponible pour le moment. "
        f"Voici le passage le plus pertinent trouvé dans vos documents : {best[:500]}"
    )


def generate_answer(question: str, context: str) -> str:
    if not context or not context.strip():
        return "Je n'ai trouvé aucun contexte pertinent dans vos documents."

    if len(context) > config.LLM_MAX_CONTEXT_CHARS:
        context = context[: config.LLM_MAX_CONTEXT_CHARS] + "..."

    try:
        response = _session.post(
            f"{config.OLLAMA_HOST}/api/generate",
            json={
                "model": config.CHAT_MODEL,
                "prompt": PROMPT_TEMPLATE.format(context=context, question=question),
                "stream": False,
                "keep_alive": "30m",
                "options": {
                    "temperature": 0.1,
                    "top_p": 0.8,
                    "num_predict": config.LLM_NUM_PREDICT,
                    "num_ctx": config.LLM_NUM_CTX,
                },
            },
            timeout=config.LLM_TIMEOUT,
        )
        response.raise_for_status()
        answer = response.json().get("response", "").strip()
        return answer or _extractive_fallback(question, context)
    except Exception as exc:
        logger.warning("Erreur LLM : %s", exc)
        return _extractive_fallback(question, context)


def generate_many(jobs: Sequence[Tuple[str, str]]) -> List[str]:
    """Génère plusieurs réponses (question, contexte) en parallèle."""
    if not jobs:
        return []
    futures = [_llm_pool.submit(generate_answer, q, c) for q, c in jobs]
    return [f.result() for f in futures]
