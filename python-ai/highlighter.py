import re
from typing import List, Tuple


def extract_terms(query: str) -> List[str]:
    terms = re.findall(r"\w+", query.lower())
    return [t for t in terms if len(t) > 1]


def _find_best_window(text: str, terms: List[str], window: int = 220) -> Tuple[int, int]:
    lower = text.lower()
    best_pos = -1

    for term in terms:
        pos = lower.find(term)
        if pos != -1 and (best_pos == -1 or pos < best_pos):
            best_pos = pos

    if best_pos == -1:
        return 0, min(window, len(text))

    start = max(0, best_pos - 70)
    end = min(len(text), start + window)
    return start, end


def build_snippet(text: str, query: str, max_length: int = 220) -> dict:
    terms = extract_terms(query)
    clean = re.sub(r"\s+", " ", text.replace("\n", " ")).strip()

    if not clean:
        return {"snippet": "", "snippet_html": "", "highlights": terms}

    start, end = _find_best_window(clean, terms, max_length)
    snippet = clean[start:end]

    if start > 0:
        snippet = "..." + snippet
    if end < len(clean):
        snippet = snippet + "..."

    snippet_html = highlight_html(snippet, terms)

    return {
        "snippet": snippet,
        "snippet_html": snippet_html,
        "highlights": terms,
    }


def highlight_html(text: str, terms: List[str]) -> str:
    if not terms or not text:
        return text

    # Optimisation: traiter seulement les termes uniques et significatifs
    unique_terms = sorted(set(t.lower() for t in terms if len(t) > 2), key=len, reverse=True)
    
    if not unique_terms:
        return text

    highlighted = text
    for term in unique_terms[:5]:  # Limiter à 5 termes pour la performance
        pattern = re.compile(re.escape(term), re.IGNORECASE)
        highlighted = pattern.sub(
            lambda m: f'<mark class="search-highlight">{m.group()}</mark>',
            highlighted,
        )

    return highlighted
