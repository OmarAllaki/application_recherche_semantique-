const { Queue } = require('bullmq');
const Redis = require('ioredis');

// Enqueue reindex job for a given document (or all pending)
// This is kept simple for now: backend will re-trigger ingestion worker jobs.

const redisConnection = new Redis({ host: '127.0.0.1', port: 6379, maxRetriesPerRequest: null });
const ingestionQueue = new Queue('ingestion', { connection: redisConnection });

async function triggerReindexAll({ pgPool, db, force = false }) {
  const { rows } = await pgPool.query(`
    SELECT id, file_path
    FROM documents
    WHERE (status = 'pending' OR $1::boolean = true)
      AND file_path IS NOT NULL
  `, [force]);

  const items = rows.map(r => ({ documentId: r.id, filePath: r.file_path }));
  for (const { documentId, filePath } of items) {
    await ingestionQueue.add(
      'process-document',
      { documentId, force, filePath },
      { jobId: `reindex-${documentId}` }
    );
  }
  return items.length;
}


// Route handler
async function indexDocuments(req, res) {
  try {
    // Lazily import to avoid circulars; server.js owns the connections.
    const pgPool = req.app.locals.pgPool;
    const db = req.app.locals.db;

    if (!pgPool) return res.status(500).json({ error: 'PG pool not initialized' });

    const force = req.query.force === 'true';
    const count = await triggerReindexAll({ pgPool, db, force });

    // Debug: send minimal info back so frontend error displays useful details.
    // (Avoids another "same error" without knowing filePath issues.)
    res.status(202).json({
      message: 'Indexation re-queuee.',
      documentsQueued: count,
      // Note: triggerReindexAll only queues where file_path IS NOT NULL
    });
  } catch (err) {
    console.error('[Index Error]', err);
    res.status(500).json({ error: 'Erreur lors du lancement de l\'indexation', details: err.message });
  }
}

module.exports = { indexDocuments };

