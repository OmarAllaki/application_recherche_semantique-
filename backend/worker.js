const { Worker } = require('bullmq');
const Redis = require('ioredis');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const { Pool } = require('pg');
const { execSync } = require('child_process');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/worker-error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/worker-combined.log' }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});


if (!fs.existsSync('logs')) fs.mkdirSync('logs');

const redisConnection = new Redis({ host: '127.0.0.1', port: 6379, maxRetriesPerRequest: null });
const pgPool = new Pool({ connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search' });


function splitIntoChunks(text, chunkSize = 300) {
    const words = text.split(/\s+/);
    return Array.from({ length: Math.ceil(words.length / chunkSize) }, (_, i) => 
        words.slice(i * chunkSize, i * chunkSize + chunkSize).join(" ")
    );
}

function getEmbeddingViaPython(text) {
    const tempFilePath = path.join(__dirname, 'ai', `chunk_${crypto.randomBytes(8).toString('hex')}.txt`);
    fs.writeFileSync(tempFilePath, text, 'utf-8');
    try {
        const output = execSync(`python ./ai/vectorizer.py "${tempFilePath}"`, { encoding: 'utf-8' });
        return JSON.parse(output);
    } finally {
        if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
    }
}

const retryOperation = async (fn, retries = 3) => {
    for (let i = 0; i < retries; i++) {
        try { return await fn(); }
        catch (err) { 
            if (i === retries - 1) throw err; 
            await new Promise(r => setTimeout(r, 1000 * (i + 1))); 
        }
    }
};


const worker = new Worker('ingestion', async (job) => {
    const { filePath, documentId } = job.data;
    logger.info(`Traitement lancé : ${documentId}`);

    try {
        await pgPool.query("UPDATE documents SET status = 'processing' WHERE id = $1", [documentId]);

        // Extraction avec limite de sécurité
        if (!fs.existsSync(filePath)) throw new Error("Fichier introuvable");
        const stats = fs.statSync(filePath);
        if (stats.size > 50 * 1024 * 1024) throw new Error("Fichier trop volumineux (>50Mo)");

        const ext = path.extname(filePath).toLowerCase();
        let textContent = ext === '.pdf' ? (await pdf(fs.readFileSync(filePath))).text : 
                          ext === '.docx' ? (await mammoth.extractRawText({ path: filePath })).value : 
                          fs.readFileSync(filePath, 'utf8');

        const chunks = splitIntoChunks(textContent);
        for (const chunk of chunks) {
            const cleanChunk = chunk.replace(/\0/g, '');
            const contentHash = crypto.createHash('sha256').update(cleanChunk).digest('hex');
            
            const embedding = await retryOperation(() => getEmbeddingViaPython(cleanChunk));

            await pgPool.query(`
                INSERT INTO document_chunks (document_id, content_hash, content, embedding)
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (document_id, content_hash) DO NOTHING
            `, [documentId, contentHash, cleanChunk, JSON.stringify(embedding)]);
        }

        await pgPool.query("UPDATE documents SET status = 'completed' WHERE id = $1", [documentId]);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        logger.info(`Succès total : ${documentId}`);
        
    } catch (err) {
        logger.error(`Échec sur ${documentId}: ${err.message}`);
        await pgPool.query("UPDATE documents SET status = 'failed', error_message = $1 WHERE id = $2", [err.message, documentId]);
        throw err;
    }
}, { 
    connection: redisConnection, 
    concurrency: 2, 
    lockDuration: 300000 
});

logger.info("Worker démarré...");