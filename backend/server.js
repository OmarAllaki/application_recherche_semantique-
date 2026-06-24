require('dotenv').config();
const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const { Queue } = require('bullmq');
const Redis = require('ioredis');
const cors = require('cors');

// Import des controllers et middlewares
const { search } = require('./controllers/searchController');
const { ask } = require('./controllers/askController');
const { indexDocuments } = require('./controllers/indexController');
const errorHandler = require('./middleware/errorHandler');


const app = express();
const upload = multer({ dest: 'uploads/' });

// Connexions
const pgPool = new Pool({ connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search' });
const mongoClient = new MongoClient('mongodb://localhost:27017');
const redisConnection = new Redis({ host: '127.0.0.1', port: 6379, maxRetriesPerRequest: null });
const ingestionQueue = new Queue('ingestion', { connection: redisConnection });

let db;
async function ensureSchema() {
    await pgPool.query("ALTER TABLE documents ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending'");
    await pgPool.query("ALTER TABLE documents ADD COLUMN IF NOT EXISTS error_message text");
    await pgPool.query("ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_path text");
}


async function init() {
    try {
        await mongoClient.connect();
        db = mongoClient.db('semantic_db');
        await pgPool.query('SELECT 1');
        await ensureSchema();
        console.log('✅ Connecté aux services (PG, Mongo, Redis)');
    } catch (err) { console.error('❌ Erreur de connexion:', err); }
}
init();

app.use(cors()); // Permet au frontend d'appeler le backend
app.use(express.json());

// --- ROUTES AUTH ---
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// --- ROUTES RAG ---
app.post('/api/search', search);
app.get('/api/ask', ask);

// Trigger re-indexation for pending documents
app.post('/api/documents/index', indexDocuments);

// Trigger re-indexation for a single document
app.post('/api/documents/:id/index', async (req, res) => {
    try {
        const { id } = req.params;
        const { rows } = await pgPool.query(
            'SELECT id, file_path FROM documents WHERE id = $1::uuid',
            [id]
        );

        const filePath = rows[0].file_path;

        if (!rows.length) return res.status(404).json({ error: 'Document non trouvé' });
        if (!filePath) return res.status(400).json({ error: 'file_path manquant pour ce document' });


        await ingestionQueue.add(
            'process-document',
            { documentId: id, force: true, filePath },
            { jobId: `reindex-${id}` }
        );

        return res.status(202).json({ message: 'Indexation relancée pour 1 document.' });
    } catch (err) {
        console.error('[Index single Error]', err);
        res.status(500).json({ error: 'Erreur lors de l\'indexation', details: err.message });
    }
});




// --- ROUTES DOCUMENTS (CRUD) ---

// 1. UPLOAD (Create)
app.post('/api/documents', upload.single('file'), async (req, res, next) => {
    try {
        if (!req.file) return res.status(400).json({ error: "Fichier requis" });
        const documentId = uuidv4();
        await db.collection('raw_documents').insertOne({ document_id: documentId, filename: req.file.originalname, status: 'pending', created_at: new Date() });
    // Stocke aussi le chemin local pour les re-indexations
    await pgPool.query(
            `INSERT INTO documents (id, filename, mime_type, byte_size, status, file_path)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [documentId, req.file.originalname, req.file.mimetype, req.file.size, 'pending', req.file.path]
        );
        
        await ingestionQueue.add('process-document', { documentId, filePath: req.file.path }, { jobId: documentId });

        res.status(202).json({ id: documentId, filename: req.file.originalname, status: 'pending' });
    } catch (err) { next(err); }
});

// 2. LISTER TOUT (Read)
app.get('/api/documents', async (req, res, next) => {
    try {
        const { rows } = await pgPool.query(`
            SELECT d.*, COUNT(c.*)::int AS chunk_count
            FROM documents d
            LEFT JOIN chunks c ON c.document_id::text = d.id::text
            GROUP BY d.id
            ORDER BY d.created_at DESC
        `);
        res.json(rows);
    } catch (err) { next(err); }
});

// 3. RÉCUPÉRER UN SEUL DOC (Read by ID)
app.get('/api/documents/:id', async (req, res, next) => {
    try {
        const { rows } = await pgPool.query(`
            SELECT d.*, COUNT(c.*)::int AS chunk_count
            FROM documents d
            LEFT JOIN chunks c ON c.document_id::text = d.id::text
            WHERE d.id = $1
            GROUP BY d.id
        `, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: "Document introuvable" });
        res.json(rows[0]);
    } catch (err) { next(err); }
});

// 4. MODIFIER LES METADONNEES (Update)
app.put('/api/documents/:id', async (req, res, next) => {
    try {
        const filename = String(req.body.filename || '').trim();
        if (!filename) return res.status(400).json({ error: "Le nom du fichier est requis" });

        const { rows } = await pgPool.query(
            'UPDATE documents SET filename = $1 WHERE id = $2 RETURNING *',
            [filename, req.params.id]
        );

        if (rows.length === 0) return res.status(404).json({ error: "Document non trouvé" });

        await db.collection('raw_documents').updateOne(
            { document_id: req.params.id },
            { $set: { filename, updated_at: new Date() } }
        );

        res.json(rows[0]);
    } catch (err) { next(err); }
});

// 4. SUPPRIMER (Delete)
app.delete('/api/documents/:id', async (req, res, next) => {
    try {
        // Suppression des chunks (dépendance)
        await pgPool.query('DELETE FROM chunks WHERE document_id::text = $1', [req.params.id]);
        // Suppression du document
        const result = await pgPool.query('DELETE FROM documents WHERE id = $1', [req.params.id]);
        // Suppression dans MongoDB
        await db.collection('raw_documents').deleteOne({ document_id: req.params.id });
        
        if (result.rowCount === 0) return res.status(404).json({ error: "Document non trouvé" });
        res.json({ message: "Document supprimé avec succès" });
    } catch (err) { next(err); }
});

// --- MONITORING ---
app.get('/health', async (req, res) => {
    const redisStatus = await redisConnection.ping();
    res.json({ status: 'ok', services: { redis: redisStatus, db: 'connected' } });
});

app.use(errorHandler);
app.listen(3000, () => console.log('🚀 Serveur API RAG prêt sur le port 3000'));
