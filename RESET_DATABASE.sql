-- ============================================================
-- 🗑️ SCRIPT DE SUPPRESSION COMPLÈTE DE LA BASE DE DONNÉES
-- ============================================================
-- ⚠️ ATTENTION: Ce script va supprimer TOUTES les données
-- ============================================================

-- Supprimer les tables dans l'ordre correct (à cause des foreign keys)
DROP TABLE IF EXISTS chunks CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Supprimer les extensions (optionnel - décommenter si nécessaire)
-- DROP EXTENSION IF EXISTS vector CASCADE;
-- DROP EXTENSION IF EXISTS pg_trgm CASCADE;

-- Message de confirmation
DO $$
BEGIN
    RAISE NOTICE '✅ Toutes les tables ont été supprimées avec succès';
END $$;
