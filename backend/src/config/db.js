const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
});

pool.on('connect', () => console.log('✅ PostgreSQL connecté'));
pool.on('error', (err) => console.error('❌ PostgreSQL erreur:', err.message));

module.exports = pool;