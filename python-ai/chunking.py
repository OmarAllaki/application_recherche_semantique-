import hashlib

from langchain_text_splitters import RecursiveCharacterTextSplitter

import config


class ChunkingEngine:
    """Découpage des documents en passages (taille configurable via CHUNK_SIZE / CHUNK_OVERLAP).

    Des chunks de ~2000 caractères donnent des embeddings plus précis et des
    contextes plus courts pour le LLM (réponses plus rapides et plus pertinentes).
    """

    def __init__(self, chunk_size: int = config.CHUNK_SIZE,
                 chunk_overlap: int = config.CHUNK_OVERLAP):
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

    @staticmethod
    def hash_chunk(text: str) -> str:
        return hashlib.sha256(text.strip().encode("utf-8")).hexdigest()

    def split_text(self, text, page=None, section=None):
        chunks = []
        for index, piece in enumerate(self.splitter.split_text(text or "")):
            content = piece.strip()
            chunks.append({
                "chunk_index": index,
                "content": content,
                "content_hash": self.hash_chunk(content),
                "page_number": page,
                "section": section,
            })
        return chunks

    def _split_many(self, items, text_key, **kwargs_fn):
        output = []
        for item in items:
            for c in self.split_text(item[text_key], **{k: f(item) for k, f in kwargs_fn.items()}):
                c["chunk_index"] = len(output)
                output.append(c)
        return output

    def split_pdf(self, pages):
        return self._split_many(pages, "text", page=lambda p: p["page"])

    def split_docx(self, sections):
        return self._split_many(sections, "text", section=lambda s: s["title"])

    def split_txt(self, text):
        return self.split_text(text)


chunker = ChunkingEngine()
