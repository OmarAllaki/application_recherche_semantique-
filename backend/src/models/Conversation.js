const { pool } = require("../config/db");

class Conversation {
    static async create({ user_id, question, answer, sources_count = 0 }) {
        const { rows } = await pool.query(
            `INSERT INTO conversations (user_id, question, answer, sources_count)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [user_id, question, answer, sources_count]
        );
        return rows[0];
    }

    static async findAllByUser(userId, { limit = 200, offset = 0 } = {}) {
        const { rows } = await pool.query(
            `SELECT * FROM conversations
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );
        return rows;
    }

    static async countByUser(userId) {
        const { rows } = await pool.query(
            "SELECT COUNT(*)::int AS total FROM conversations WHERE user_id = $1",
            [userId]
        );
        return rows[0]?.total ?? 0;
    }
}

module.exports = Conversation;
