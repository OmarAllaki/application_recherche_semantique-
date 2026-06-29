const pool = require('../config/db');
const bcrypt = require('bcryptjs');

const User = {
  async create({ email, password, fullName }) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, full_name) 
       VALUES ($1, $2, $3) 
       RETURNING id, email, full_name, role, created_at`,
      [email, hashedPassword, fullName]
    );
    return result.rows[0];
  },

  async findByEmail(email) {
    const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [email]);
    return result.rows[0] || null;
  },

  async findById(id) {
    const result = await pool.query(
      `SELECT id, email, full_name, role, created_at FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0] || null;
  },

  async comparePassword(password, hashedPassword) {
    return bcrypt.compare(password, hashedPassword);
  }
};

module.exports = User;