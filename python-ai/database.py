import os
import psycopg2
from dotenv import load_dotenv
from pgvector.psycopg2 import register_vector

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

def get_connection():
    """Crée une nouvelle connexion à chaque appel pour éviter les problèmes de connexion fermée"""
    try:
        conn = psycopg2.connect(DATABASE_URL)
        conn.autocommit = False  # Gestion manuelle des transactions
        try:
            register_vector(conn)
        except Exception:
            pass  # pgvector pas disponible
        return conn
    except Exception as e:
        print(f"❌ Erreur connexion DB: {e}")
        raise

def init_db():
    """Initialise la base de données avec toutes les tables nécessaires"""
    conn = get_connection()
    cur = conn.cursor()
    
    try:
        # Extensions
        try:
            cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
        except Exception as e:
            print("⚠️ Extension vector non disponible")
        
        cur.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm;")
        
        # Table chunks
        cur.execute("""
            CREATE TABLE IF NOT EXISTS chunks (
                id SERIAL PRIMARY KEY,
                document_id INT,
                content TEXT,
                content_hash TEXT,
                embedding VECTOR(768),
                page_number INT,
                section TEXT,
                chunk_index INT
            );
        """)
        
        # Rendre la colonne embedding nullable si vector n'est pas disponible
        try:
            cur.execute("ALTER TABLE chunks ALTER COLUMN embedding DROP NOT NULL")
        except Exception:
            pass  # Déjà nullable ou pas applicable
        
        # Indexes
        cur.execute("""
            CREATE INDEX IF NOT EXISTS idx_chunks_document_id
            ON chunks(document_id);
        """)
        
        cur.execute("""
            CREATE INDEX IF NOT EXISTS idx_chunks_content_trgm
            ON chunks USING gin (content gin_trgm_ops);
        """)
        
        conn.commit()
        print("✅ Base de données initialisée")
        
    except Exception as e:
        conn.rollback()
        print(f"❌ Erreur init DB: {e}")
        raise
    finally:
        cur.close()
        conn.close()

def get_document_names(document_ids):
    if not document_ids:
        return {}

    unique_ids = sorted({int(doc_id) for doc_id in document_ids if doc_id is not None})
    if not unique_ids:
        return {}

    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT id, COALESCE(NULLIF(original_name, ''), filename) AS name
            FROM documents
            WHERE id = ANY(%s)
            """,
            (unique_ids,)
        )

        rows = cur.fetchall()
        return {row[0]: row[1] for row in rows}
    finally:
        cur.close()
        conn.close()
