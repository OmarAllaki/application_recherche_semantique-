const { pool } = require("../config/db");

class Document {
    static async create(data) {
        // Vérification explicite de user_id
        if (!data.user_id) {
            throw new Error("user_id est requis pour créer un document");
        }

        const query = `
            INSERT INTO documents (
                filename, original_name, file_size, 
                mime_type, user_id, status
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;
        const values = [
            data.filename,
            data.original_name,
            data.file_size,
            data.mime_type,
            data.user_id,
            "INDEXING"
        ];

        const { rows } = await pool.query(query, values);
        return rows[0];
    }

    static async findAll(userId) {
        if (!userId) {
            throw new Error("userId est requis");
        }

        const { rows } = await pool.query(
            `SELECT * FROM documents 
             WHERE user_id = $1 
             ORDER BY created_at DESC`,
            [userId]
        );
        return rows;
    }

    static async countByUser(userId) {
        const { rows } = await pool.query(
            `SELECT 
                COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status = 'READY')::int AS ready,
                COUNT(*) FILTER (WHERE status = 'INDEXING')::int AS indexing,
                COUNT(*) FILTER (WHERE status = 'ERROR')::int AS error
             FROM documents
             WHERE user_id = $1`,
            [userId]
        );

        return rows[0] || { total: 0, ready: 0, indexing: 0, error: 0 };
    }

    static async findById(id) {
        const { rows } = await pool.query(
            "SELECT * FROM documents WHERE id = $1",
            [id]
        );
        return rows[0];
    }

    static async findByIdForUser(id, userId) {
        const { rows } = await pool.query(
            "SELECT * FROM documents WHERE id = $1 AND user_id = $2",
            [id, userId]
        );
        return rows[0];
    }

    static async findByOriginalNameAndUser(originalName, userId) {
        const { rows } = await pool.query(
            "SELECT * FROM documents WHERE original_name = $1 AND user_id = $2",
            [originalName, userId]
        );
        return rows[0];
    }

    static async updateStatus(id, status) {
        const { rows } = await pool.query(
            `UPDATE documents 
             SET status = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2 
             RETURNING *`,
            [status, id]
        );
        return rows[0];
    }

    static async rename(id, userId, originalName) {
        const { rows } = await pool.query(
            `UPDATE documents
             SET original_name = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2 AND user_id = $3
             RETURNING *`,
            [originalName, id, userId]
        );
        return rows[0];
    }

    static async remove(id, userId) {
        const { rows } = await pool.query(
            "DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING *",
            [id, userId]
        );
        return rows[0];
    }

    static async deleteByFilename(filename) {
        const { rows } = await pool.query(
            "DELETE FROM documents WHERE filename = $1 RETURNING *",
            [filename]
        );
        return rows[0];
    }
}

module.exports = Document;
