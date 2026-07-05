const { Pool } = require("pg");

const pool = new Pool({

    connectionString: process.env.DATABASE_URL

});

async function initSchema() {
    // Créer les extensions
    try {
        await pool.query(`CREATE EXTENSION IF NOT EXISTS vector`);
    } catch (e) {
        console.log("⚠️ Extension vector non disponible, utilisation sans vecteurs");
    }
    await pool.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            email VARCHAR(255) NOT NULL UNIQUE,
            password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS documents (
            id SERIAL PRIMARY KEY,
            filename TEXT NOT NULL,
            original_name TEXT NOT NULL,
            file_size BIGINT,
            mime_type TEXT,
            status VARCHAR(30) DEFAULT 'INDEXING',
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS conversations (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            sources_count INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS chunks (
            id SERIAL PRIMARY KEY,
            document_id INT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
            content TEXT,
            content_hash TEXT,
            embedding VECTOR(768),
            page_number INT,
            section TEXT,
            chunk_index INT
        )
    `);

    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_documents_user_created_at
        ON documents(user_id, created_at DESC)
    `);

    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_conversations_user_created_at
        ON conversations(user_id, created_at DESC)
    `);

    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_chunks_document_id
        ON chunks(document_id)
    `);

    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_chunks_content_trgm
        ON chunks USING gin (content gin_trgm_ops)
    `);
}

async function connectDB() {

    try {

        await pool.query("SELECT NOW()");
        await initSchema();

        console.log("✅ PostgreSQL Connected");

    }

    catch (err) {

        console.error("❌ PostgreSQL Connection Error:", err.message);

        process.exit(1);

    }

}

module.exports = connectDB;

module.exports.pool = pool;
