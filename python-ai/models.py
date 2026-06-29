import json
from database import get_db_connection

class Document:
    @staticmethod
    def get_by_id(doc_id):
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT * FROM documents WHERE id = %s", (doc_id,))
        doc = cur.fetchone()
        cur.close()
        conn.close()
        return doc

    @staticmethod
    def update_status(doc_id, status):
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("UPDATE documents SET status = %s, updated_at = NOW() WHERE id = %s", (status, doc_id))
        conn.commit()
        cur.close()
        conn.close()

    @staticmethod
    def delete_chunks(doc_id):
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("DELETE FROM chunks WHERE document_id = %s", (doc_id,))
        conn.commit()
        cur.close()
        conn.close()

    @staticmethod
    def insert_chunk(doc_id, content, embedding, metadata=None):
        conn = get_db_connection()
        cur = conn.cursor()
        if metadata is None:
            metadata = {}
        elif isinstance(metadata, dict):
            metadata = json.dumps(metadata)
        cur.execute("""
            INSERT INTO chunks (document_id, content, embedding, metadata)
            VALUES (%s, %s, %s, %s)
        """, (doc_id, content, embedding, metadata))
        conn.commit()
        cur.close()
        conn.close()

    @staticmethod
    def semantic_search(embedding, limit=30):
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("""
            SELECT c.id, c.content, c.metadata, c.document_id, d.title, d.description,
                   1 - (c.embedding <=> %s::vector) AS similarity
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE d.status = 'indexed'
            ORDER BY c.embedding <=> %s::vector
            LIMIT %s
        """, (embedding, embedding, limit))
        results = cur.fetchall()
        cur.close()
        conn.close()
        return results

    @staticmethod
    def force_keyword_search(keywords, limit=30):
        """
        FORCE la recherche par mots-clés
        """
        conn = get_db_connection()
        cur = conn.cursor()
        
        conditions = []
        params = []
        
        for kw in keywords:
            conditions.append("c.content ILIKE %s")
            params.append(f"%{kw}%")
        
        if not conditions:
            return []
        
        where_clause = " OR ".join(conditions)
        sql = f"""
            SELECT 
                c.id, 
                c.content, 
                c.metadata, 
                c.document_id, 
                d.title, 
                d.description,
                1.0 AS similarity
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE d.status = 'indexed'
              AND ({where_clause})
            ORDER BY c.id
            LIMIT %s
        """
        params.append(limit)
        
        cur.execute(sql, params)
        results = cur.fetchall()
        cur.close()
        conn.close()
        
        return results

    @staticmethod
    def get_all_chunks(document_id, limit=100):
        """
        Récupère tous les chunks d'un document
        """
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("""
            SELECT c.id, c.content, c.metadata, c.document_id, d.title, d.description,
                   1.0 AS similarity
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE c.document_id = %s
            ORDER BY c.id
            LIMIT %s
        """, (document_id, limit))
        results = cur.fetchall()
        cur.close()
        conn.close()
        return results

# Exporter la classe
__all__ = ['Document']