import os
import time
import pypdf
from models import Document
from chunking import chunk_document
from embedding_engine import get_embeddings_batch

def extract_text_from_pdf(file_path):
    text = ""
    try:
        with open(file_path, 'rb') as f:
            reader = pypdf.PdfReader(f)
            total = len(reader.pages)
            print(f"   📄 {total} pages détectées")
            for i, page in enumerate(reader.pages):
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
                if (i + 1) % 10 == 0:
                    print(f"   ⏳ Page {i+1}/{total}")
    except Exception as e:
        print(f"   ❌ Erreur PDF: {e}")
        raise
    return text

def extract_text(file_path, mime_type):
    ext = os.path.splitext(file_path)[1].lower()
    if mime_type == 'application/pdf' or ext == '.pdf':
        return extract_text_from_pdf(file_path)
    elif ext in ['.txt', '.md']:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            return f.read()
    else:
        raise ValueError(f"Format non supporté: {mime_type}")

def process_document(doc_id, file_path, mime_type):
    start = time.time()
    try:
        print(f"   📖 Extraction du texte...")
        text = extract_text(file_path, mime_type)
        
        if not text:
            raise ValueError("Texte vide")
        
        print(f"   📝 {len(text)} caractères extraits")
        print(f"   ✂️ Chunking...")
        
        chunks = chunk_document(text, max_chunk_size=2000, overlap=200)
        
        if not chunks:
            raise ValueError("Aucun chunk généré")
        
        print(f"   🧠 Génération des embeddings pour {len(chunks)} chunks...")
        embeddings = get_embeddings_batch(chunks)
        
        if len(embeddings) != len(chunks):
            print(f"   ⚠️ Embeddings: {len(embeddings)} vs chunks: {len(chunks)}")
        
        print(f"   💾 Insertion dans PostgreSQL...")
        Document.delete_chunks(doc_id)
        
        inserted = 0
        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            if embedding and len(embedding) > 0:
                Document.insert_chunk(doc_id, chunk, embedding, {"chunk_index": i, "total": len(chunks)})
                inserted += 1
        
        Document.update_status(doc_id, 'indexed')
        elapsed = time.time() - start
        print(f"   ✅ INDEXÉ en {elapsed:.2f}s ({inserted} chunks insérés)")
        return inserted
        
    except Exception as e:
        print(f"   ❌ ERREUR: {e}")
        import traceback
        traceback.print_exc()
        Document.update_status(doc_id, 'failed')
        raise