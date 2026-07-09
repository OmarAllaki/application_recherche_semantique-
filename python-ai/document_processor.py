import os
import fitz  # PyMuPDF
import docx
import traceback
import time
import hashlib
from typing import List, Dict
from psycopg2.extras import execute_values

from chunking import chunker
from embedding_engine import embedding_engine
from database import get_connection


# =========================================================
# 📄 READ FILES
# =========================================================

def read_pdf(file_path: str) -> List[Dict]:
    """Lit un fichier PDF et retourne les pages avec leur texte"""
    doc = fitz.open(file_path)
    pages = []
    for i, page in enumerate(doc):
        text = page.get_text()
        if text.strip():
            pages.append({
                "page": i + 1,
                "text": text
            })
    doc.close()
    return pages


def read_txt(file_path: str) -> str:
    """Lit un fichier texte avec différents encodages"""
    for encoding in ("utf-8", "latin-1", "cp1252"):
        try:
            with open(file_path, "r", encoding=encoding) as f:
                return f.read()
        except UnicodeDecodeError:
            continue

    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()


def read_docx(file_path: str) -> List[Dict]:
    """Lit un fichier DOCX et retourne les sections"""
    doc = docx.Document(file_path)
    sections = []
    for para in doc.paragraphs:
        if para.text.strip():
            sections.append({
                "title": "docx",
                "text": para.text
            })
    return sections


def clean_content(content: str) -> str:
    """Nettoie le contenu en supprimant les caractères de contrôle"""
    if not content:
        return ""
    # Supprimer les caractères de contrôle
    content = content.replace('\x00', '')
    content = content.replace('\x01', '')
    content = content.replace('\x02', '')
    content = content.replace('\x03', '')
    content = content.replace('\x04', '')
    content = content.replace('\x05', '')
    content = content.replace('\x06', '')
    content = content.replace('\x07', '')
    content = content.replace('\x08', '')
    content = content.replace('\x0b', '')
    content = content.replace('\x0c', '')
    content = content.replace('\x0e', '')
    content = content.replace('\x0f', '')
    return content.strip()


def compute_hash(content: str) -> str:
    """Calcule le hash SHA256 du contenu"""
    return hashlib.sha256(content.encode('utf-8')).hexdigest()


# =========================================================
# 🧠 PROCESS DOCUMENT (MAIN PIPELINE)
# =========================================================

def process_document(document_id: int, file_path: str, mime_type: str):
    """Traite un document: chunking + embeddings + insertion en base"""
    start_time = time.time()
    print(f"\n📄 Processing document {document_id}: {file_path}")
    
    conn = None
    try:
        # Créer une nouvelle connexion
        conn = get_connection()
        cur = conn.cursor()
        
        # Mettre à jour le statut
        cur.execute(
            "UPDATE documents SET status = 'INDEXING' WHERE id = %s",
            (document_id,)
        )
        conn.commit()
        
        # Lire le fichier selon son type
        if mime_type == "application/pdf":
            pages = read_pdf(file_path)
            chunks = chunker.split_pdf(pages)
        elif mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            sections = read_docx(file_path)
            chunks = chunker.split_docx(sections)
        else:
            text = read_txt(file_path)
            chunks = chunker.split_txt(text)

        print(f"🧩 Chunks générés: {len(chunks)}")

        if not chunks:
            raise ValueError("Aucun chunk généré, le document est peut-être vide.")

        # Filtrer et nettoyer les chunks
        valid_chunks = []
        for i, chunk in enumerate(chunks):
            content = clean_content(chunk.get("content", ""))
            
            if not content or len(content.strip()) < 10:
                print(f"⚠️ Chunk {i} trop court, ignoré.")
                continue
            
            chunk["content"] = content
            chunk["content_hash"] = compute_hash(content)
            valid_chunks.append(chunk)

        if not valid_chunks:
            raise ValueError("Aucun chunk valide à insérer.")

        print(f"✅ Chunks valides: {len(valid_chunks)}")

        # Supprimer les anciens chunks
        cur.execute("DELETE FROM chunks WHERE document_id = %s", (document_id,))
        conn.commit()

        # Générer les embeddings (avec fallback)
        print(f"⏳ Génération des embeddings...")
        texts = [c["content"] for c in valid_chunks]
        
        try:
            embeddings = embedding_engine.embed_batch(texts, batch_size=100)
            successful_embeddings = len([e for e in embeddings if e is not None])
            print(f"✅ Embeddings générés: {successful_embeddings}/{len(embeddings)}")
            
            if successful_embeddings == 0:
                print("⚠️ Aucun embedding généré, insertion sans embeddings")
                embeddings = [None] * len(valid_chunks)
        except Exception as e:
            print(f"⚠️ Erreur génération embeddings: {e}, insertion sans embeddings")
            embeddings = [None] * len(valid_chunks)

        # Préparer les valeurs pour insertion
        values_list = []
        for chunk, embedding in zip(valid_chunks, embeddings):
            values_list.append((
                document_id,
                chunk["content"],
                chunk["content_hash"],
                embedding,  # Peut être None
                chunk.get("page_number"),
                chunk.get("section"),
                chunk.get("chunk_index")
            ))

        # Insérer les chunks
        print(f"💾 Insertion des {len(values_list)} chunks en base...")
        execute_values(cur, """
            INSERT INTO chunks (
                document_id, content, content_hash, embedding,
                page_number, section, chunk_index
            ) VALUES %s
        """, values_list)

        # Mettre à jour le statut
        cur.execute(
            "UPDATE documents SET status = 'READY' WHERE id = %s",
            (document_id,)
        )
        conn.commit()
        
        inserted = len(values_list)
        print(f"✅ Document traité avec succès: {inserted} chunks insérés")

        elapsed = time.time() - start_time
        print(f"⏱️ Temps total: {elapsed:.2f} secondes")

        return inserted

    except Exception as e:
        print(f"❌ ERREUR PROCESS DOCUMENT: {e}")
        traceback.print_exc()
        
        if conn:
            conn.rollback()
            try:
                cur = conn.cursor()
                cur.execute(
                    "UPDATE documents SET status = 'ERROR' WHERE id = %s",
                    (document_id,)
                )
                conn.commit()
            except Exception:
                pass
        
        raise

    finally:
        if conn:
            conn.close()
