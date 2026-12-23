# Semantic Search AI — Plateforme RAG & Recherche Sémantique

[![CI](https://github.com/OmarAllaki/application_recherche_semantique-/actions/workflows/ci.yml/badge.svg)](https://github.com/OmarAllaki/application_recherche_semantique-/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![PostgreSQL + pgvector](https://img.shields.io/badge/PostgreSQL_15-pgvector_HNSW-336791)](https://github.com/pgvector/pgvector)
[![Docker + GPU](https://img.shields.io/badge/Docker_Compose-Ollama_GPU-2496ED)](docker-compose.yml)

Plateforme complète de **recherche documentaire hybride** (mots-clés + sémantique vectorielle) et d'**assistant RAG** (*Retrieval-Augmented Generation*), propulsée par **PostgreSQL + pgvector (HNSW)**, **FastAPI**, **Ollama (accélération GPU CUDA)**, **Node.js / Express** et **React 19 / Vite 8**.

Importez vos fichiers **PDF, DOCX ou TXT** (ou exploitez un corpus dans `documents_pdf/`), indexez-les automatiquement en arrière-plan, recherchez par le sens en quelques millisecondes et posez vos questions en langage naturel avec citations précises des sources.

---

## 🖼️ Aperçu des interfaces

### 1. Tableau de bord analytique (Mode clair & Mode sombre)
Suivi en temps réel depuis PostgreSQL : documents indexés, vecteurs `pgvector` HNSW (768d), activité quotidienne du chatbot RAG, volume documentaire et répartition par format.

| Mode clair | Mode sombre |
|---|---|
| ![Dashboard clair](docs/screenshots/02-dashboard-light.png) | ![Dashboard sombre](docs/screenshots/03-dashboard-dark.png) |

---

### 2. Recherche hybride : Lexicale (Full-Text GIN) & Sémantique (`pgvector` HNSW + RAG)
Bascule instantanée entre la recherche plein texte PostgreSQL (`tsvector` + `ts_rank_cd`, ~50 ms) et la recherche vectorielle cosinus HNSW accompagnée d'une synthèse IA par document.

| Recherche lexicale Full-Text (~59 ms) | Recherche sémantique HNSW + Synthèse RAG |
|---|---|
| ![Recherche lexicale](docs/screenshots/06-search-lexical.png) | ![Recherche sémantique](docs/screenshots/07-search-semantic.png) |

---

### 3. Assistant Chatbot RAG Hybride (Fusion RRF + Ollama GPU) & Historique
Dialogue en langage naturel sur l'ensemble du corpus ou sur une sélection ciblée de documents, avec score de similarité des extraits sources, copie en un clic et historique filtrable.

| Chatbot RAG sourcé | Historique des échanges RAG |
|---|---|
| ![Chatbot RAG](docs/screenshots/08-chatbot-rag.png) | ![Historique RAG](docs/screenshots/09-history.png) |

---

### 4. Gestion documentaire, Corpus Dataset & Import Drag-and-Drop
Bibliothèque des documents vectorisés (renommage, réindexation, inspection des chunks, lecture PDF), exploration paginée du dataset PDF et upload asynchrone.

| Bibliothèque & Corpus Dataset | Import & Indexation Drag-and-Drop |
|---|---|
| ![Gestion documentaire](docs/screenshots/04-documents.png) | ![Upload de documents](docs/screenshots/05-upload.png) |

<details>
<summary><strong>🔐 Voir l'interface d'authentification (Connexion JWT)</strong></summary>
<br />

![Connexion](docs/screenshots/01-login.png)

</details>

---

## ✨ Fonctionnalités clés

- **Authentification JWT sécurisée** — inscription, connexion, réinitialisation de mot de passe et isolation stricte des documents par utilisateur.
- **Ingestion & indexation asynchrone** — upload par glisser-déposer (PDF, DOCX, TXT jusqu'à 20 Mo), découpage intelligent en passages, vectorisation par lots (`/api/embed`) et suivi d'état en temps réel (`INDEXING` → `READY`).
- **Recherche hybride haute performance** :
  - **Mode lexical** : recherche plein texte PostgreSQL (`tsvector` + `ts_rank_cd` avec index GIN) et repli trigrammes (`pg_trgm`).
  - **Mode sémantique** : similarité cosinus sur embeddings 768 dimensions via index **HNSW** (`pgvector`), accompagnée de synthèses IA par document.
- **Chatbot RAG hybride (RRF)** — fusion *Reciprocal Rank Fusion* (sémantique + lexical), génération accélérée sur GPU via Ollama (`phi3` / `llama3`), surlignage sécurisé anti-XSS des passages sources.
- **Explorateur de documents & dataset** — aperçu PDF intégré, inspection des chunks extraits, recherche instantanée, pagination sur le dossier `documents_pdf/`.
- **Tableau de bord analytique temps réel** — requêtes d'agrégation PostgreSQL (`generate_series`), état de santé live des services et thème clair / sombre.

---

## 🏗️ Architecture

```text
┌────────────────────┐        ┌──────────────────────┐        ┌────────────────────────┐
│      Frontend      │  /api  │       Backend        │  HTTP  │       Python AI        │
│ React 19 + Vite 8  │───────▶│  Node.js / Express 5 │───────▶│   FastAPI + PyMuPDF    │
│ Nginx (prod gzip)  │        │ Auth JWT · RateLimit │        │ Batch Embed · RRF RAG  │
└────────────────────┘        └──────────┬───────────┘        └───────────┬────────────┘
                                         │                                │
                                         ▼                                ▼
                              ┌──────────────────────┐        ┌────────────────────────┐
                              │  PostgreSQL 15       │◀───────│     Ollama (GPU)       │
                              │  pgvector (HNSW)     │        │   nomic-embed-text     │
                              │  FTS GIN + pg_trgm   │        │   phi3 / llama3        │
                              └──────────────────────┘        └────────────────────────┘
```

| Service | Stack technique | Port |
|---|---|---|
| `frontend` | React 19, Vite 8, Tailwind CSS v4, React Router 7, Chart.js, Nginx | `5173` |
| `backend` | Node.js 20, Express 5, `pg` (pool), JWT, Helmet, Rate-Limit, Compression, Multer | `5000` |
| `python-ai` | Python 3.12, FastAPI, `psycopg2` (`ThreadedConnectionPool`), `pgvector`, PyMuPDF, `python-docx` | `8000` |
| `postgres` | PostgreSQL 15 + `pgvector` (HNSW) + `pg_trgm` + Full-Text `tsvector` | `5433` |
| `ollama` | Ollama avec GPU NVIDIA (`nomic-embed-text` + `phi3`, initialisés automatiquement) | `11434` |

---

## ⚡ Optimisations de performance & sécurité

- **Index HNSW pgvector** (`idx_chunks_embedding_hnsw`) : recherche vectorielle approximative en `O(log n)` au lieu d'un scan séquentiel complet.
- **Full-Text Search PostgreSQL** (`content_tsv` stocké + index GIN + `ts_rank_cd`) : recherche lexicale instantanée (~50 ms).
- **Accélération GPU CUDA dans Docker** (`gpus: all`, `OLLAMA_FLASH_ATTENTION=1`, modèle compact `phi3` tenant à 100 % en VRAM 6 Go) + cache TTL des réponses RAG et cache LRU des embeddings de requêtes.
- **Embeddings en batch natif** (`/api/embed` d'Ollama) + sessions HTTP `keep-alive`.
- **Upload non-bloquant** : l'API répond immédiatement pendant que l'indexation tourne en tâche de fond, avec rafraîchissement automatique du statut côté interface.
- **Code-splitting React** (`React.lazy` + chunks dédiés `react`, `charts`, `icons`, `vendor`) et compression Gzip/Nginx.
- **Durcissement sécurité** : isolation multi-utilisateurs des recherches, validation `express-validator`, limitation de débit (`express-rate-limit`), protection anti-XSS sur les surlignages HTML et anti *path-traversal* sur les fichiers.

---

## 🚀 Démarrage rapide avec Docker (recommandé)

Toute la stack — **PostgreSQL + pgvector**, **Ollama GPU**, **Backend**, **Python AI** et **Frontend Nginx** — démarre en une seule commande :

```bash
cp .env.example .env   # optionnel : personnalisez JWT_SECRET, OLLAMA_CHAT_MODEL et les ports
docker compose up --build -d
```

> **Note sans GPU NVIDIA** : si votre machine n'a pas de carte NVIDIA, commentez simplement la ligne `gpus: all` du service `ollama` dans `docker-compose.yml` pour exécuter Ollama sur CPU.

Accès aux services :
- **Application Web** : http://localhost:5173
- **API Backend & Healthcheck** : http://localhost:5000/api/health
- **Service Python AI (Swagger)** : http://localhost:8000/docs

---

## 🛠️ Installation manuelle (développement local)

### 1. Base de données PostgreSQL
Le schéma complet ([schema.sql](backend/src/config/schema.sql)) est créé et migré automatiquement au démarrage du backend.

```bash
docker compose up -d postgres
```

### 2. Backend (`backend/`)
```bash
cd backend
cp .env.example .env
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
| `GET` | `/api/documents/stats` | Statistiques analytiques temps réel pour le Dashboard |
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
| `DELETE` | `/api/conversations/:id` | Supprimer un échange de l'historique |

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
├── docs/screenshots/          # Captures haute définition des interfaces de l'application
├── backend/                   # API Node.js 20 / Express 5 + schéma PostgreSQL HNSW/FTS
├── python-ai/                 # Microservice FastAPI RAG + pgvector + Ollama GPU
├── frontend/                  # Interface React 19 + Vite 8 + Tailwind v4 + Nginx
├── documents_pdf/             # Corpus PDF monté en lecture seule
└── docker-compose.yml         # Orchestration complète (Postgres, Ollama GPU, Backend, AI, Web)
```

---

## 📄 Licence

Distribué sous licence [MIT](LICENSE).
