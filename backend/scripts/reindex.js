const { Queue } = require('bullmq');
const Redis = require('ioredis');
const { Pool } = require('pg');

const redisConnection = new Redis({ host: '127.0.0.1', port: 6379 });
const pgPool = new Pool({ connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search' });
const queue = new Queue('ingestion', { connection: redisConnection });

async function reindexFailed() {
    console.log("Recherche des documents en échec...");
    
    
    const { rows } = await pgPool.query("SELECT id, file_path FROM documents WHERE status = 'failed'");
    
    for (const doc of rows) {
        console.log(`Ré-ingestion du document : ${doc.id}`);
        
        
        await queue.add('ingestion', { 
            filePath: doc.file_path, 
            documentId: doc.id 
        });
        
        
        await pgPool.query("UPDATE documents SET status = 'pending', error_message = NULL WHERE id = $1", [doc.id]);
    }
    
    console.log(` ${rows.length} documents remis en file d'attente.`);
    process.exit();
}

reindexFailed();