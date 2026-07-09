from langchain_text_splitters import RecursiveCharacterTextSplitter
import hashlib

# ✅ Configuration ultra-rapide pour les gros documents
CHUNK_SIZE = 8000          # Chunks plus grands = beaucoup moins d'appels à Ollama
CHUNK_OVERLAP = 800        # Chevauchement pour la cohérence


class ChunkingEngine:

    def __init__(self):
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=CHUNK_SIZE,
            chunk_overlap=CHUNK_OVERLAP,
            separators=[
                "\n\n",
                "\n",
                ". ",
                " ",
                ""
            ]
        )

    def hash_chunk(self, text: str):
        return hashlib.sha256(
            text.strip().encode("utf-8")
        ).hexdigest()

    def split_text(self, text, page=None, section=None):
        documents = self.splitter.create_documents([text])
        chunks = []
        for index, doc in enumerate(documents):
            content = doc.page_content.strip()
            chunks.append({
                "chunk_index": index,
                "content": content,
                "content_hash": self.hash_chunk(content),
                "page_number": page,
                "section": section,
                "token_count": len(content.split())
            })
        return chunks

    def split_pdf(self, pages):
        output = []
        global_index = 0
        for page in pages:
            chunks = self.split_text(
                page["text"],
                page=page["page"]
            )
            for c in chunks:
                c["chunk_index"] = global_index
                global_index += 1
                output.append(c)
        return output

    def split_docx(self, sections):
        output = []
        global_index = 0
        for sec in sections:
            chunks = self.split_text(
                sec["text"],
                section=sec["title"]
            )
            for c in chunks:
                c["chunk_index"] = global_index
                global_index += 1
                output.append(c)
        return output

    def split_txt(self, text):
        return self.split_text(text)


chunker = ChunkingEngine()