# Semantic Search AI — Plateforme RAG & Recherche Sémantique

[![CI](https://github.com/OmarAllaki/application_recherche_semantique-/actions/workflows/ci.yml/badge.svg)](https://github.com/OmarAllaki/application_recherche_semantique-/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![PostgreSQL + pgvector](https://img.shields.io/badge/PostgreSQL_16-pgvector_HNSW-336791)](https://github.com/pgvector/pgvector)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED)](docker-compose.yml)

Plateforme complète de **recherche documentaire hybride** (mots-clés + sémantique vectorielle) et d'**assistant RAG** (*Retrieval-Augmented Generation*), propulsée par **PostgreSQL + pgvector**, **FastAPI**, **Ollama**, **Node.js / Express** et **React / Vite**.

Importez vos fichiers **PDF, DOCX ou TXT** (ou exploitez un corpus dans `documents_pdf/`), indexez-les automatiquement en arrière-plan, recherchez par le sens et posez vos questions en langage naturel avec citations des sources.

---

## ✨ Fonctionnalités clés

- **Authentification JWT sécurisée** — inscription, connexion, réinitialisation de mot de passe, isolation stricte des documents par utilisateur.
- **Ingestion & indexation asynchrone** — upload par glisser-déposer (PDF, DOCX, TXT jusqu'à 20 Mo), découpage intelligent en passages, vectorisation par lots (`/api/embed`) et suivi d'état en temps réel (`INDEXING` → `READY`).
- **Recherche hybride haute performance** :
  - **Mode lexical** : recherche plein texte PostgreSQL (`tsvector` + `ts_rank_cd` avec index GIN) et repli trigrammes (`pg_trgm`).
  - **Mode sémantique** : similarité cosinus sur embeddings 768 dimensions via index **HNSW** (`pgvector`), accompagnée de synthèses IA par document.
- **Chatbot RAG hybride (RRF)** — fusion *Reciprocal Rank Fusion* (sémantique + lexical), génération parallèle des réponses globale et par document via Ollama, surlignage sécurisé anti-XSS des passages sources.
- **Explorateur de documents & dataset** — aperçu PDF intégré, inspection des chunks extraits, renommage, réindexation, support d'un dossier dataset (`documents_pdf/`).
- **Tableau de bord analytique** — statistiques d'indexation, tendances, historique des conversations et thème clair / sombre.

---

## 🏗️ Architecture

```
┌────────────────────┐        ┌──────────────────────┐        ┌────────────────────────┐
│      Frontend      │  /api  │       Backend        │  HTTP  │       Python AI        │
│ React 19 + Vite 8  │───────▶│  Node.js / Express 5 │───────▶│   FastAPI + PyMuPDF    │
│ Nginx (prod gzip)  │        │ Auth JWT · RateLimit │        │ Batch Embed · RRF RAG  │
└────────────────────┘        └──────────┬───────────┘        └───────────┬────────────┘
                                         │                                │
                                         ▼                                ▼
                              ┌──────────────────────┐        ┌────────────────────────┐
                              │  PostgreSQL 16       │◀───────│        Ollama          │
                              │  pgvector (HNSW)     │        │   nomic-embed-text     │
                              │  FTS GIN + pg_trgm   │        │   llama3 (LLM local)   │
                              └──────────────────────┘        └────────────────────────┘
```

| Service | Stack technique | Port |
|---|---|---|
| `frontend` | React 19, Vite 8, Tailwind CSS v4, React Router 7, Chart.js, Nginx | `5173` |
| `backend` | Node.js 20, Express 5, `pg` (pool), JWT, Helmet, Rate-Limit, Compression, Multer | `5000` |
| `python-ai` | Python 3.12, FastAPI, `psycopg2` (`ThreadedConnectionPool`), `pgvector`, PyMuPDF, `python-docx` | `8000` |
| `postgres` | PostgreSQL 16 + `pgvector` (HNSW) + `pg_trgm` + Full-Text `tsvector` | `5433` |
| `ollama` | Ollama (`nomic-embed-text` + `llama3`, téléchargés automatiquement par `ollama-init`) | `11434` |

---

## ⚡ Optimisations de performance & sécurité

- **Index HNSW pgvector** (`idx_chunks_embedding_hnsw`) : recherche vectorielle approximative en `O(log n)` au lieu d'un scan séquentiel complet.
- **Full-Text Search PostgreSQL** (`content_tsv` stocké + index GIN + `ts_rank_cd`) : recherche par mots-clés instantanée et classée par pertinence.
- **Embeddings en batch natif** (`/api/embed` d'Ollama) + `requests.Session` keep-alive + cache LRU des vecteurs de requêtes.
- **Génération LLM parallélisée** : la réponse globale et les synthèses par document sont générées simultanément via un pool de threads dédié, avec modèle maintenu chaud (`keep_alive: 30m`) et cache TTL des résultats.
- **Upload non-bloquant** : l'API répond immédiatement pendant que l'indexation tourne en tâche de fond, avec rafraîchissement automatique du statut côté interface.
- **Code-splitting React** (`React.lazy` + chunks dédiés `react`, `charts`, `icons`, `vendor`) et compression Gzip/Nginx.
- **Durcissement sécurité** : isolation multi-utilisateurs des recherches, validation `express-validator`, limitation de débit (`express-rate-limit`), protection anti-XSS sur les surlignages HTML et anti *path-traversal* sur les fichiers.

---

## 🚀 Démarrage rapide avec Docker (recommandé)

Toute la stack — **PostgreSQL + pgvector**, **Ollama** (avec téléchargement automatique des modèles), **Backend**, **Python AI** et **Frontend Nginx** — démarre en une seule commande :

```bash
cp .env.example .env   # optionnel : personnalisez JWT_SECRET et les ports
docker compose up --build -d
```

Suivez le téléchargement initial des modèles Ollama au premier lancement :

```bash
docker compose logs -f ollama-init
```

Accès aux services :
- **Application Web** : http://localhost:5173
- **API Backend & Healthcheck** : http://localhost:5000/api/health
- **Service Python AI (Swagger)** : http://localhost:8000/docs

---

## 🛠️ Installation manuelle (développement local)

### Prérequis
- **Node.js** >= 20
- **Python** >= 3.11
- **PostgreSQL 16** avec l'extension `pgvector` (ou via `docker compose up -d postgres`)
- **Ollama** installé localement avec les modèles :
  ```bash
  ollama pull nomic-embed-text
  ollama pull llama3
  ```

### 1. Base de données PostgreSQL
Le schéma complet ([schema.sql](backend/src/config/schema.sql)) est créé et migré automatiquement au démarrage du backend.

```bash
docker compose up -d postgres
```

### 2. Backend (`backend/`)
```bash
cd backend
cp .env.example .env   # configurez JWT_SECRET et DATABASE_URL
npm install
npm run dev            # http://localhost:5000
```

### 3. Service IA (`python-ai/`)
```bash
cd python-ai
cp .env.example .env
python -m venv .venv
# Windows : .venv\Scripts\activate   |   Linux/macOS : source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

### 4. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (proxy /api -> localhost:5000)
```

---

## 📡 Référence API principale

Toutes les routes métier sont préfixées par `/api` et protégées par `Authorization: Bearer <token>`.

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | État de santé du backend, de PostgreSQL et du service IA / Ollama |
| `POST` | `/api/auth/register` | Création d'un compte utilisateur |
| `POST` | `/api/auth/login` | Authentification et obtention du token JWT |
| `GET` | `/api/auth/me` | Profil de l'utilisateur connecté |
| `POST` | `/api/auth/forgot-password` | Réinitialisation du mot de passe |
| `GET` | `/api/documents` | Liste des documents de l'utilisateur |
| `GET` | `/api/documents/stats` | Statistiques pour le tableau de bord |
| `POST` | `/api/documents/upload` | Upload d'un fichier (PDF/DOCX/TXT) + indexation asynchrone |
| `PATCH` | `/api/documents/:id` | Renommer un document |
| `POST` | `/api/documents/:id/reindex` | Relancer l'indexation d'un document |
| `GET` | `/api/documents/:id/content` | Chunks et texte intégral d'un document |
| `GET` | `/api/documents/:id/pdf` | Flux PDF du document |
| `DELETE` | `/api/documents/:id` | Supprimer un document et ses vecteurs |
| `GET` | `/api/documents/dataset` | Liste paginée/filtrable des PDF du dossier `documents_pdf/` |
| `POST` | `/api/documents/dataset/:filename/index` | Indexer un PDF du dataset |
| `POST` | `/api/search` | Recherche documentaire (`mode: "normal" \| "semantic"`) |
| `POST` | `/api/ask` | Question au chatbot RAG hybride avec sources |
| `GET` | `/api/conversations` | Historique des échanges RAG |

---

## 🧪 Qualité & Tests

```bash
# Backend : lint + suite de tests d'intégration API
cd backend && npm run lint && npm test

# Frontend : lint + build de production optimisé
cd frontend && npm run lint && npm run build
```

---

## 📁 Structure du projet

```text
.
├── .github/workflows/ci.yml   # Pipeline CI GitHub Actions (Backend, Frontend, Python AI)
├── backend/
│   ├── Dockerfile             # Image Node 20 Alpine multi-stage non-root
│   ├── server.js              # Point d'entrée + arrêt gracieux
│   ├── src/
│   │   ├── config/schema.sql  # Schéma PostgreSQL + index HNSW & GIN FTS
│   │   ├── controllers/       # Logique métier (auth, documents, search, ask...)
│   │   ├── middleware/        # Auth JWT, validation, upload Multer, erreurs
│   │   ├── models/            # Accès SQL paramétré (User, Document, Chunk, Conversation)
│   │   ├── routes/            # Définition des routes Express
│   │   └── services/          # Client HTTP keep-alive Python & isolation utilisateur
│   └── test/app.test.js       # Tests API automatisés (node:test)
├── python-ai/
│   ├── Dockerfile             # Image Python 3.12 Slim non-root + healthcheck
│   ├── app.py                 # API FastAPI + tâches d'arrière-plan + GZip
│   ├── config.py              # Configuration centralisée
│   ├── database.py            # Pool PostgreSQL thread-safe
│   ├── document_processor.py  # Extraction PDF/DOCX/TXT + insertion transactionnelle
│   ├── embedding_engine.py    # Embeddings batch Ollama + cache LRU
│   ├── vector_store.py        # Requêtes pgvector HNSW & Full-Text Search
│   ├── search_engine.py       # Recherche hybride RRF + cache TTL
│   └── rag_engine.py          # Génération LLM parallèle + fallback extractif
├── frontend/
│   ├── Dockerfile             # Build Vite + serveur Nginx Alpine
│   ├── nginx.conf             # Compression Gzip, cache immutable, reverse-proxy /api
│   └── src/                   # Interface React 19 (lazy-loading, Tailwind v4)
├── documents_pdf/             # Corpus PDF optionnel monté en lecture seule
└── docker-compose.yml         # Orchestration complète (Postgres, Ollama, Backend, AI, Web)
```

---

## 📄 Licence

Distribué sous licence [MIT](LICENSE).
