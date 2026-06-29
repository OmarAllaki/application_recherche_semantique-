import json
from database import get_db_connection

class Document:
    @staticmethod
    def _document_filter(document_ids):
        if not document_ids:
            return "", []
        clean_ids = [int(doc_id) for doc_id in document_ids if doc_id]
        if not clean_ids:
            return "", []
        return " AND d.id = ANY(%s)", [clean_ids]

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
    def semantic_search(embedding, limit=30, document_ids=None):
        conn = get_db_connection()
        cur = conn.cursor()
        filter_sql, filter_params = Document._document_filter(document_ids)
        cur.execute(f"""
            SELECT c.id, c.content, c.metadata, c.document_id, d.title, d.description,
                   1 - (c.embedding <=> %s::vector) AS similarity
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE d.status = 'indexed'
              {filter_sql}
            ORDER BY c.embedding <=> %s::vector
            LIMIT %s
        """, [embedding, *filter_params, embedding, limit])
        results = cur.fetchall()
        cur.close()
        conn.close()
        return results

    @staticmethod
    def force_keyword_search(keywords, limit=30, document_ids=None):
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
        filter_sql, filter_params = Document._document_filter(document_ids)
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
              {filter_sql}
              AND ({where_clause})
            ORDER BY c.id
            LIMIT %s
        """
        params = [*filter_params, *params, limit]
        
        cur.execute(sql, params)
        results = cur.fetchall()
        cur.close()
        conn.close()
        
        return results

    @staticmethod
    def get_all_chunks(document_id=None, limit=100, document_ids=None):
        """
        Récupère tous les chunks d'un document
        """
        conn = get_db_connection()
        cur = conn.cursor()
        if document_id:
            document_ids = [document_id]
        filter_sql, filter_params = Document._document_filter(document_ids)
        cur.execute(f"""
            SELECT c.id, c.content, c.metadata, c.document_id, d.title, d.description,
                   1.0 AS similarity
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE d.status = 'indexed'
              {filter_sql}
            ORDER BY c.id
            LIMIT %s
        """, [*filter_params, limit])
        results = cur.fetchall()
        cur.close()
        conn.close()
        return results

# Exporter la classe
__all__ = ['Document']
