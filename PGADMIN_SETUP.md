# Guide de Configuration pgAdmin

## 📋 Prérequis
- PostgreSQL installé (version 12 ou supérieure)
- pgAdmin 4 installé
- Extension pgvector installée dans PostgreSQL

## 🔧 Étape 1: Installation de pgvector

### Sur Windows avec PostgreSQL installé:
```bash
# Ouvrir SQL Shell (psql) en tant qu'administrateur
psql -U postgres

# Exécuter la commande suivante
CREATE EXTENSION IF NOT EXISTS vector;
```

### Vérification:
```sql
SELECT * FROM pg_extension WHERE extname = 'vector';
```

## 🚀 Étape 2: Configuration pgAdmin

### 2.1 Connexion au serveur PostgreSQL
1. Ouvrir pgAdmin 4
2. Cliquez sur "Add New Server"
3. Remplissez les informations:
   - **Name**: Semantic Search DB
   - **Host**: localhost
   - **Port**: 5432
   - **Maintenance database**: postgres
   - **Username**: postgres (ou votre utilisateur)
   - **Password**: votre mot de passe PostgreSQL

### 2.2 Création de la base de données
1. Cliquez droit sur "Databases" → "Create" → "Database"
2. Nommez-la: `semantic_search`
3. Cliquez sur "Save"

### 2.3 Activation de pgvector sur la nouvelle base
1. Sélectionnez la base `semantic_search`
2. Cliquez sur "Tools" → "Query Tool"
3. Exécutez:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

## 📊 Étape 3: Vérification des tables

Le système crée automatiquement ces tables via les scripts Python et Node.js:

### Tables créées par Python (python-ai/database.py):
- `chunks` - Stocke les fragments de documents avec embeddings vectoriels
- Index: `idx_chunks_document_id`, `idx_chunks_content_trgm`

### Tables créées par Node.js (backend/src/config/db.js):
- `users` - Utilisateurs de l'application
- `documents` - Métadonnées des documents uploadés
- `conversations` - Historique des conversations chatbot
- Index: `idx_documents_user_created_at`, `idx_conversations_user_created_at`

## 🔍 Étape 4: Vérification manuelle

### Vérifier les tables:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

### Vérifier les extensions:
```sql
SELECT extname, extversion 
FROM pg_extension 
WHERE extname IN ('vector', 'pg_trgm');
```

### Vérifier la dimension des vecteurs:
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'chunks' 
AND column_name = 'embedding';
```

## ⚙️ Étape 5: Configuration des variables d'environnement

Dans votre fichier `.env` (backend et python-ai):

```env
# Backend (.env)
DATABASE_URL=postgresql://postgres:votre_mot_de_passe@localhost:5432/semantic_search
PYTHON_API_URL=http://localhost:8000

# Python AI (.env)
DATABASE_URL=postgresql://postgres:votre_mot_de_passe@localhost:5432/semantic_search
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=nomic-embed-text
OLLAMA_CHAT_MODEL=llama3.2
```

## 🐛 Étape 6: Dépannage courant

### Erreur: "extension vector does not exist"
```sql
-- Installer pgvector si ce n'est pas déjà fait
-- Sur Windows, télécharger depuis: https://github.com/pgvector/pgvector/releases
-- Ou utiliser Docker:
docker run --name pgvector -e POSTGRES_PASSWORD=password -p 5432:5432 -d pgvector/pgvector:pg16
```

### Erreur: "connection refused"
- Vérifiez que PostgreSQL tourne (Services Windows → postgresql-x64-xx)
- Vérifiez le port (défaut: 5432)
- Vérifiez firewall

### Erreur: "peer authentication failed"
- Modifier `pg_hba.conf` pour utiliser `md5` au lieu de `peer`
- Ou spécifier le mot de passe dans DATABASE_URL

### Vérifier les connexions actives:
```sql
SELECT pid, usename, application_name, state 
FROM pg_stat_activity 
WHERE datname = 'semantic_search';
```

## 📈 Étape 7: Monitoring et Performance

### Taille de la base de données:
```sql
SELECT pg_size_pretty(pg_database_size('semantic_search'));
```

### Taille de la table chunks:
```sql
SELECT pg_size_pretty(pg_total_relation_size('chunks'));
```

### Nombre de chunks par document:
```sql
SELECT document_id, COUNT(*) as chunk_count 
FROM chunks 
GROUP BY document_id 
ORDER BY chunk_count DESC;
```

### Statistiques des embeddings:
```sql
SELECT 
    COUNT(*) as total_chunks,
    AVG(array_length(embedding, 1)) as avg_dimension
FROM chunks;
```

## ✅ Checklist avant de démarrer

- [ ] PostgreSQL installé et en cours d'exécution
- [ ] pgvector installé et activé
- [ ] Base de données `semantic_search` créée
- [ ] Extensions `vector` et `pg_trgm` activées
- [ ] Variables d'environnement configurées
- [ ] Connexion testée depuis pgAdmin
- [ ] Firewall autorise le port 5432

## 🔍 Comment voir toutes les colonnes dans pgAdmin

### Méthode 1: Via l'interface graphique
1. Ouvrir pgAdmin et connectez-vous à votre serveur
2. Naviguez vers: `Databases` → `semantic_search` → `Schemas` → `public` → `Tables`
3. Cliquez droit sur la table souhaitée (ex: `documents`, `chunks`)
4. Sélectionnez: **"View/Edit Data"** → **"All Rows"**
5. Une grille de données s'ouvrira avec toutes les colonnes visibles
6. Faites défiler horizontalement pour voir toutes les colonnes

### Méthode 2: Via le Query Tool (recommandé)
1. Cliquez droit sur la table
2. Sélectionnez: **"Query Tool"**
3. Tapez la commande:
```sql
SELECT * FROM documents;
-- ou pour les chunks:
SELECT * FROM chunks;
-- ou pour les conversations:
SELECT * FROM conversations;
```
4. Cliquez sur le bouton **"Execute"** (▶)
5. Les résultats s'affichent avec toutes les colonnes

### Méthode 3: Voir la structure des colonnes uniquement
1. Cliquez droit sur la table
2. Sélectionnez: **"Properties"**
3. Allez dans l'onglet **"Columns"**
4. Vous verrez toutes les colonnes avec leurs types de données

### Colonnes importantes à vérifier:

**Table `documents`:**
- `id` - Identifiant unique
- `filename` - Nom du fichier stocké
- `original_name` - Nom original du fichier
- `file_size` - Taille en octets
- `mime_type` - Type MIME
- `status` - INDEXING, READY, ERROR
- `user_id` - ID de l'utilisateur
- `created_at` - Date de création
- `updated_at` - Date de mise à jour

**Table `chunks`:**
- `id` - Identifiant unique
- `document_id` - ID du document parent
- `content` - Contenu du chunk
- `content_hash` - Hash du contenu
- `embedding` - Vecteur (dimension 768)
- `page_number` - Numéro de page (si PDF)
- `section` - Section (si DOCX)
- `chunk_index` - Index du chunk

## 🎯 Commandes utiles

### Reset complet (attention: supprime toutes les données):
```sql
DROP TABLE IF EXISTS chunks CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS users CASCADE;
```

### Backup de la base:
```bash
pg_dump -U postgres semantic_search > backup.sql
```

### Restore:
```bash
psql -U postgres semantic_search < backup.sql
```

## 📞 Support

Si vous rencontrez des erreurs:
1. Vérifiez les logs du backend (console)
2. Vérifiez les logs Python AI (console)
3. Consultez les requêtes dans pgAdmin Query Tool
4. Vérifiez que Ollama est démarré: `ollama list`
