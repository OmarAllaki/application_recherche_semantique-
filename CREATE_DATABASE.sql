-- ============================================================
-- 🏗️ SCRIPT DE CRÉATION COMPLÈTE DE LA BASE DE DONNÉES
-- ============================================================
-- Ce script recrée toutes les tables nécessaires pour le projet
-- ============================================================

-- Activer les extensions PostgreSQL nécessaires
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================
-- TABLE: users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: documents
-- ============================================================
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
);

-- Index pour les documents
CREATE INDEX IF NOT EXISTS idx_documents_user_created_at
ON documents(user_id, created_at DESC);

-- ============================================================
-- TABLE: conversations
-- ============================================================
CREATE TABLE IF NOT EXISTS conversations (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sources_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index pour les conversations
CREATE INDEX IF NOT EXISTS idx_conversations_user_created_at
ON conversations(user_id, created_at DESC);

-- ============================================================
-- TABLE: chunks (avec pgvector pour les embeddings)
-- ============================================================
CREATE TABLE IF NOT EXISTS chunks (
    id SERIAL PRIMARY KEY,
    document_id INT,
    content TEXT,
    content_hash TEXT,
    embedding VECTOR(768),
    page_number INT,
    section TEXT,
    chunk_index INT
);

-- Index pour les chunks
CREATE INDEX IF NOT EXISTS idx_chunks_document_id
ON chunks(document_id);

-- Index pour la recherche plein texte (trigram)
CREATE INDEX IF NOT EXISTS idx_chunks_content_trgm
ON chunks
USING gin (content gin_trgm_ops);

-- ============================================================
-- CRÉATION D'UTILISATEUR PAR DÉFAUT
-- ============================================================
-- IMPORTANT: L'application a besoin d'au moins un utilisateur pour fonctionner
-- Email: admin@semantic-search.com
-- Mot de passe: admin123 (hash bcrypt généré)
INSERT INTO users (name, email, password) VALUES 
('Admin User', 'admin@semantic-search.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy')
ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- VALIDATION
-- ============================================================
DO $$
BEGIN
    RAISE NOTICE '✅ Base de données créée avec succès';
    RAISE NOTICE '📊 Tables créées: users, documents, conversations, chunks';
    RAISE NOTICE '🔍 Extensions activées: vector, pg_trgm';
    RAISE NOTICE '📈 Index créés pour optimiser les performances';
END $$;

-- Afficher les tables créées
SELECT 
    table_name,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_name IN ('users', 'documents', 'conversations', 'chunks')
ORDER BY table_name;
