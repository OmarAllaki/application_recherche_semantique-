import html
import re
from typing import List, Tuple


def extract_terms(query: str) -> List[str]:
    terms = re.findall(r"\w+", query.lower())
    return [t for t in terms if len(t) > 1]


def _find_best_window(text: str, terms: List[str], window: int = 220) -> Tuple[int, int]:
    lower = text.lower()
    positions = [p for p in (lower.find(t) for t in terms) if p != -1]
    if not positions:
        return 0, min(window, len(text))
    start = max(0, min(positions) - 70)
    return start, min(len(text), start + window)


def build_snippet(text: str, query: str, max_length: int = 220) -> dict:
    terms = extract_terms(query)
    clean = re.sub(r"\s+", " ", text or "").strip()

    if not clean:
        return {"snippet": "", "snippet_html": "", "highlights": terms}

    start, end = _find_best_window(clean, terms, max_length)
    snippet = clean[start:end]
    if start > 0:
        snippet = "..." + snippet
    if end < len(clean):
        snippet += "..."

    return {
        "snippet": snippet,
        "snippet_html": highlight_html(snippet, terms),
        "highlights": terms,
    }


def highlight_html(text: str, terms: List[str]) -> str:
    """Échappe le texte (anti-XSS) puis entoure les termes de <mark>."""
    if not text:
        return ""
    escaped = html.escape(text, quote=False)

    unique_terms = sorted({t.lower() for t in (terms or []) if len(t) > 2},
                          key=len, reverse=True)[:8]
    if not unique_terms:
        return escaped

    pattern = re.compile("|".join(re.escape(t) for t in unique_terms), re.IGNORECASE)
    return pattern.sub(lambda m: f'<mark class="search-highlight">{m.group()}</mark>', escaped)
