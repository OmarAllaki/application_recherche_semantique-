require('dotenv').config();
const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const { Queue } = require('bullmq');
const Redis = require('ioredis');
const { execSync } = require('child_process');
const { generateAnswer } = require('./ai/summarizer'); 

const app = express();
app.use(express.json());
const upload = multer({ dest: 'uploads/' });

const pgPool = new Pool({
    connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search'
});
const mongoClient = new MongoClient('mongodb://localhost:27017');
const redisConnection = new Redis({ host: '127.0.0.1', port: 6379, maxRetriesPerRequest: null });
const ingestionQueue = new Queue('ingestion', { connection: redisConnection });

let db;
async function init() {
    try {
        await mongoClient.connect();
        db = mongoClient.db('semantic_db');
        await pgPool.query('SELECT 1');
        console.log('Connecté à PostgreSQL (5433), MongoDB et Redis');
    } catch (err) { console.error(' Erreur de connexion:', err); }
}
init();


app.get('/api/ask', async (req, res) => {
    try {
        const question = req.query.q;
        if (!question) return res.status(400).json({ error: "La question est requise" });

        
        const safeQuery = question.replace(/"/g, '\\"');
        const output = execSync(`python ./ai/search.py "${safeQuery}"`, { encoding: 'utf-8' });
        const queryVector = JSON.parse(output);

        const sql = `
            SELECT content FROM document_chunks 
            ORDER BY embedding <=> $1 
            LIMIT 3;
        `;
        const result = await pgPool.query(sql, [JSON.stringify(queryVector)]);
        const context = result.rows.map(r => r.content).join("\n\n");

        const answer = await generateAnswer(question, context);

        res.json({
            question,
            answer,
            sources: result.rows
        });
    } catch (err) {
        console.error("Erreur RAG :", err);
        res.status(500).json({ error: 'Erreur lors de la génération de la réponse' });
    }
});


app.get('/api/search', async (req, res) => {
    try {
        const query = req.query.q;
        if (!query) return res.status(400).json({ error: "La question est requise" });
        const safeQuery = query.replace(/"/g, '\\"');
        const output = execSync(`python ./ai/search.py "${safeQuery}"`, { encoding: 'utf-8' });
        const queryVector = JSON.parse(output);
        const sql = `SELECT content, 1 - (embedding <=> $1) AS similarity FROM document_chunks ORDER BY similarity DESC LIMIT 3;`;
        const result = await pgPool.query(sql, [JSON.stringify(queryVector)]);
        res.json({ question: query, results: result.rows });
    } catch (err) { res.status(500).json({ error: 'Erreur recherche' }); }
});


app.post('/api/documents', upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Aucun fichier' });
    const documentId = uuidv4();
    try {
        await db.collection('raw_documents').insertOne({ document_id: documentId, filename: req.file.originalname, status: 'pending', created_at: new Date() });
        await pgPool.query('INSERT INTO documents (id, filename, mime_type, byte_size, mongo_raw_id) VALUES ($1, $2, $3, $4, $5)',
            [documentId, req.file.originalname, req.file.mimetype, req.file.size, documentId]);
        
        await ingestionQueue.add('process-document', { documentId, filePath: req.file.path }, {
            jobId: documentId, attempts: 3, backoff: { type: 'exponential', delay: 5000 }
        });
        res.status(202).json({ id: documentId, status: 'pending' });
    } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});


app.get('/api/documents/:id/status', async (req, res) => {
    try {
        const job = await ingestionQueue.getJob(req.params.id);
        const state = job ? await job.getState() : 'not_found';
        res.json({ status: state });
    } catch (err) { res.status(500).json({ error: 'Erreur statut' }); }
});

app.get('/api/documents', async (req, res) => {
    const { rows } = await pgPool.query('SELECT * FROM documents');
    res.json(rows);
});

app.delete('/api/documents/:id', async (req, res) => {
    await pgPool.query('DELETE FROM documents WHERE id = $1', [req.params.id]);
    await db.collection('raw_documents').deleteOne({ document_id: req.params.id });
    res.json({ message: "Suppression réussie" });
});

app.listen(3000, () => console.log(' API RAG prête sur le port 3000'));