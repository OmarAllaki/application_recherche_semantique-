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
    format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
    transports: [
        new winston.transports.File({ filename: 'logs/worker-error.log', level: 'error' }),
        new winston.transports.Console({ format: winston.format.simple() })
    ]
});

const redisConnection = new Redis({ host: '127.0.0.1', port: 6379, maxRetriesPerRequest: null });
const pgPool = new Pool({ connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search' });

async function ensureSchema() {
    // Fix worker crash when schema isn't ready (ex: status column missing)
    await pgPool.query("ALTER TABLE documents ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending'");
    await pgPool.query("ALTER TABLE documents ADD COLUMN IF NOT EXISTS error_message text");
    await pgPool.query("ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_path text");

    // Ensure created_at exists because some queries might depend on it
    await pgPool.query("ALTER TABLE documents ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT NOW()");
}


function splitIntoChunks(text, chunkSize = 300) {
    const words = text.split(/\s+/);
    return Array.from({ length: Math.ceil(words.length / chunkSize) }, (_, i) => 
        words.slice(i * chunkSize, i * chunkSize + chunkSize).join(" ")
    );
}

// Ensure schema exists before starting jobs
ensureSchema().catch((e) => {
    logger.error(`ensureSchema failed: ${e.message}`);
});

const worker = new Worker('ingestion', async (job) => {
const { filePath, documentId } = job.data;
    const tempFile = path.join(__dirname, 'ai', `temp_${documentId}.txt`);

    // Debug: on log les infos de job (souvent la source de l'erreur d'indexation)
    console.log(`[ingestion] job=${job.id} documentId=${documentId} filePath=${filePath}`);

    try {
        const ext = path.extname(filePath).toLowerCase();
        let text = ext === '.pdf' ? (await pdf(fs.readFileSync(filePath))).text : 
                   ext === '.docx' ? (await mammoth.extractRawText({ path: filePath })).value : 
                   fs.readFileSync(filePath, 'utf8');

        const chunks = splitIntoChunks(text);
        for (const chunk of chunks) {
            const cleanChunk = chunk.replace(/\0/g, '').trim();
            if (!cleanChunk) continue;

            // Écriture pour éviter les problèmes d'arguments shell
            fs.writeFileSync(tempFile, cleanChunk, 'utf8');
            const output = execSync(`python ./ai/vectorizer.py "${tempFile}"`, { encoding: 'utf-8' });
            const embedding = JSON.parse(output);

            const hash = crypto.createHash('sha256').update(cleanChunk).digest('hex');

            await pgPool.query(`
                INSERT INTO chunks (document_id, content_hash, content, embedding)
                VALUES ($1::uuid, $2, $3, $4::vector)
                ON CONFLICT (document_id, content_hash) DO NOTHING
            `, [documentId, hash, cleanChunk, JSON.stringify(embedding)]);
        }
        await pgPool.query("UPDATE documents SET status = 'completed' WHERE id = $1::uuid", [documentId]);
    } catch (err) {
        logger.error(`Erreur sur ${documentId}: ${err.message}`);
        await pgPool.query("UPDATE documents SET status = 'failed' WHERE id = $1::uuid", [documentId]);
        throw err;
    } finally {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    }
}, { connection: redisConnection });