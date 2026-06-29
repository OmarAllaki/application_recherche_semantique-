const pool = require('../config/db');

const Document = {
  async create({ userId, title, description, fileName, filePath, mimeType, size }) {
    const result = await pool.query(
      `INSERT INTO documents (user_id, title, description, file_name, file_path, mime_type, size_bytes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
       RETURNING id, title, description, file_path, status, created_at`,
      [userId, title, description, fileName, filePath, mimeType, size]
    );
    return result.rows[0];
  },

  async findById(id, userId) {
    const result = await pool.query(
      `SELECT * FROM documents WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    return result.rows[0] || null;
  },

  async findByUser(userId, limit = 50, offset = 0) {
    const result = await pool.query(
      `SELECT * FROM documents WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return result.rows;
  },

  async updateStatus(id, status) {
    await pool.query(
      `UPDATE documents SET status = $1, updated_at = NOW() WHERE id = $2`,
      [status, id]
    );
  },

  async delete(id, userId) {
    await pool.query(`DELETE FROM documents WHERE id = $1 AND user_id = $2`, [id, userId]);
  },

  async deleteChunks(id) {
    await pool.query(`DELETE FROM chunks WHERE document_id = $1`, [id]);
  },

  async getChunks(id) {
    const result = await pool.query(
      `SELECT id, content, metadata FROM chunks WHERE document_id = $1 ORDER BY id`,
      [id]
    );
    return result.rows;
  },

  async update(id, userId, { title, description }) {
    const result = await pool.query(
      `UPDATE documents SET title = COALESCE($1, title), description = COALESCE($2, description), updated_at = NOW()
       WHERE id = $3 AND user_id = $4
       RETURNING *`,
      [title, description, id, userId]
    );
    return result.rows[0] || null;
  }
};

module.exports = Document;