const { pool } = require("../config/db");

class User {

    static async create(name, email, password) {
        const query = `
            INSERT INTO users (name, email, password)
            VALUES ($1, $2, $3)
            RETURNING id, name, email, created_at
        `;
        const values = [name, email, password];
        const { rows } = await pool.query(query, values);
        return rows[0];
    }

    static async findByEmail(email) {
        const { rows } = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );
        return rows[0];
    }

    static async findById(id) {
        const { rows } = await pool.query(
            "SELECT id, name, email, created_at FROM users WHERE id = $1",
            [id]
        );
        return rows[0];
    }

    static async updatePassword(email, passwordHash) {
        const { rows } = await pool.query(
            `UPDATE users SET password = $1 WHERE email = $2 
             RETURNING id, name, email`,
            [passwordHash, email]
        );
        return rows[0];
    }

    static async delete(id) {
        await pool.query("DELETE FROM users WHERE id = $1", [id]);
    }
}

module.exports = User;