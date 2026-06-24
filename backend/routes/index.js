const express = require('express');
const router = express.Router();

const { indexDocuments } = require('../controllers/indexController');

// Re-index all pending (keep existing behavior)
router.post('/documents/index', indexDocuments);

// Re-index a single document
router.post('/documents/:id/index', async (req, res) => {
  try {
    const { id } = req.params;
    const pgPool = req.app.locals.pgPool;

    if (!pgPool) return res.status(500).json({ error: 'PG pool not initialized' });

    const { rows } = await pgPool.query(
      'SELECT id, file_path FROM documents WHERE id = $1::uuid',
      [id]
    );

    if (!rows.length) return res.status(404).json({ error: 'Document non trouvé' });

    const filePath = rows[0].file_path;
    if (!filePath) return res.status(400).json({ error: 'file_path manquant pour ce document' });

    const { Queue } = require('bullmq');
    const Redis = require('ioredis');

    const redisConnection = new Redis({ host: '127.0.0.1', port: 6379, maxRetriesPerRequest: null });
    const ingestionQueue = new Queue('ingestion', { connection: redisConnection });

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

module.exports = router;

