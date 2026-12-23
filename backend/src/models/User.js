const { pool } = require("../config/db");

const PUBLIC_FIELDS = "id, name, email, created_at";

class User {
    static async create(name, email, password) {
        const { rows } = await pool.query(
            `INSERT INTO users (name, email, password)
             VALUES ($1, $2, $3)
             RETURNING ${PUBLIC_FIELDS}`,
            [name, email, password]
        );
        return rows[0];
    }

    static async findByEmail(email) {
        const { rows } = await pool.query(
            "SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
            [email]
        );
        return rows[0];
    }

    static async findById(id) {
        const { rows } = await pool.query(
            `SELECT ${PUBLIC_FIELDS} FROM users WHERE id = $1`,
            [id]
        );
        return rows[0];
    }

    static async updatePassword(email, passwordHash) {
        const { rows } = await pool.query(
            `UPDATE users SET password = $1 WHERE LOWER(email) = LOWER($2)
             RETURNING id, name, email`,
            [passwordHash, email]
        );
        return rows[0];
    }

    static async delete(id) {
        await pool.query("DELETE FROM users WHERE id = $1", [id]);
    }

    static async findAll() {
        const { rows } = await pool.query(
            `SELECT ${PUBLIC_FIELDS} FROM users ORDER BY created_at DESC`
        );
        return rows;
    }
}

module.exports = User;
