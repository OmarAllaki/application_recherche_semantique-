const { pool } = require("../config/db");

class Chunk {

    // Récupérer tous les chunks d'un document
    static async findByDocumentId(documentId) {
        const { rows } = await pool.query(
            `SELECT * FROM chunks 
             WHERE document_id = $1 
             ORDER BY chunk_index ASC`,
            [documentId]
        );
        return rows;
    }

    // Récupérer les N premiers chunks d'un document
    static async findTopByDocumentId(documentId, limit = 10) {
        const { rows } = await pool.query(
            `SELECT * FROM chunks 
             WHERE document_id = $1 
             ORDER BY chunk_index ASC 
             LIMIT $2`,
            [documentId, limit]
        );
        return rows;
    }

    // Supprimer tous les chunks d'un document
    static async removeByDocumentId(documentId) {
        await pool.query(
            "DELETE FROM chunks WHERE document_id = $1",
            [documentId]
        );
    }

    // Compter le nombre de chunks par document
    static async countByDocumentId(documentId) {
        const { rows } = await pool.query(
            "SELECT COUNT(*) FROM chunks WHERE document_id = $1",
            [documentId]
        );
        return parseInt(rows[0].count);
    }

    // Récupérer un chunk par son hash (pour éviter les doublons)
    static async findByHash(contentHash) {
        const { rows } = await pool.query(
            "SELECT * FROM chunks WHERE content_hash = $1",
            [contentHash]
        );
        return rows[0];
    }

    // Bulk insert utilisé par le service Python (pas directement par Node)
    // mais on garde une méthode générique si besoin
    static async createMany(chunks) {
        if (!chunks.length) return [];
        
        const placeholders = chunks.map((_, i) => 
            `($${i * 7 + 1}, $${i * 7 + 2}, $${i * 7 + 3}, $${i * 7 + 4}, $${i * 7 + 5}, $${i * 7 + 6}, $${i * 7 + 7})`
        ).join(", ");

        const values = chunks.flatMap(c => [
            c.document_id,
            c.content,
            c.content_hash,
            c.embedding,
            c.page_number || null,
            c.section || null,
            c.chunk_index
        ]);

        const query = `
            INSERT INTO chunks (
                document_id, content, content_hash, 
                embedding, page_number, section, chunk_index
            )
            VALUES ${placeholders}
            RETURNING *
        `;

        const { rows } = await pool.query(query, values);
        return rows;
    }
}

module.exports = Chunk;