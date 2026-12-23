-- =====================================================================
-- Schéma PostgreSQL de Semantic Search AI (idempotent)
-- Exécuté automatiquement au démarrage du backend.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ---------------------------------------------------------------------
-- Utilisateurs
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    TEXT NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- Documents
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documents (
    id             SERIAL PRIMARY KEY,
    filename       TEXT NOT NULL,
    original_name  TEXT NOT NULL,
    file_size      BIGINT,
    mime_type      TEXT,
    status         VARCHAR(30) DEFAULT 'INDEXING',
    user_id        INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_documents_user_created_at
    ON documents (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_user_status
    ON documents (user_id, status);
CREATE INDEX IF NOT EXISTS idx_documents_user_original_name
    ON documents (user_id, original_name);
CREATE INDEX IF NOT EXISTS idx_documents_filename
    ON documents (filename);

-- ---------------------------------------------------------------------
-- Conversations (historique du chatbot)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
    id             SERIAL PRIMARY KEY,
    user_id        INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question       TEXT NOT NULL,
    answer         TEXT NOT NULL,
    sources_count  INT DEFAULT 0,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_created_at
    ON conversations (user_id, created_at DESC);

-- ---------------------------------------------------------------------
-- Chunks (passages indexés + embeddings 768d nomic-embed-text)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chunks (
    id            SERIAL PRIMARY KEY,
    document_id   INT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    content       TEXT,
    content_hash  TEXT,
    embedding     VECTOR(768),
    page_number   INT,
    section       TEXT,
    chunk_index   INT
);

-- Colonne full-text générée automatiquement (recherche lexicale classée)
ALTER TABLE chunks
    ADD COLUMN IF NOT EXISTS content_tsv tsvector
    GENERATED ALWAYS AS (to_tsvector('simple', coalesce(content, ''))) STORED;

CREATE INDEX IF NOT EXISTS idx_chunks_document_chunk
    ON chunks (document_id, chunk_index);
CREATE INDEX IF NOT EXISTS idx_chunks_content_tsv
    ON chunks USING gin (content_tsv);
CREATE INDEX IF NOT EXISTS idx_chunks_content_trgm
    ON chunks USING gin (content gin_trgm_ops);

-- Index ANN HNSW (distance cosinus) : recherche vectorielle en O(log n)
CREATE INDEX IF NOT EXISTS idx_chunks_embedding_hnsw
    ON chunks USING hnsw (embedding vector_cosine_ops);

ANALYZE chunks;
