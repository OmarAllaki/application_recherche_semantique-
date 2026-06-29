const path = require('path');
const { callPythonAPI } = require('../services/pythonBridge');
const pool = require('../config/db');

const getSearchTerms = (query) => query
  .split(/\s+/)
  .map((word) => word.trim())
  .filter((word) => word.length > 2);

const toFileUrl = (filePath) => {
  if (!filePath) return null;
  return `/uploads/${encodeURIComponent(path.basename(filePath))}`;
};

const enrichChunkRows = async (rows, userId) => {
  if (!rows.length) return [];

  const ids = [...new Set(rows.map((row) => row.document_id).filter(Boolean))];
  if (!ids.length) return [];

  const docs = await pool.query(
    `SELECT id, title, description, file_name, file_path, mime_type, size_bytes, created_at, status
     FROM documents
     WHERE user_id = $1 AND id = ANY($2::int[])`,
    [userId, ids]
  );

  const docMap = new Map(docs.rows.map((doc) => [doc.id, doc]));

  return rows
    .filter((row) => docMap.has(row.document_id))
    .map((row) => {
      const doc = docMap.get(row.document_id);
      return {
        ...row,
        title: doc.title,
        description: doc.description,
        file_name: doc.file_name,
        file_url: toFileUrl(doc.file_path),
        mime_type: doc.mime_type,
        size_bytes: doc.size_bytes,
        created_at: doc.created_at,
        status: doc.status,
        is_pdf: doc.mime_type === 'application/pdf'
      };
    });
};

exports.documentSearch = async (req, res, next) => {
  try {
    const { query, limit = 30 } = req.body;
    if (!query) {
      return res.status(400).json({ message: 'La requête est requise' });
    }

    const userId = req.user.id;
    const searchTerms = getSearchTerms(query);
    if (searchTerms.length === 0) {
      return res.status(400).json({ message: 'La requête doit contenir au moins 3 caractères' });
    }

    const conditions = searchTerms.map((term, i) =>
      `(d.title ILIKE $${i + 1} OR d.file_name ILIKE $${i + 1} OR d.description ILIKE $${i + 1})`
    ).join(' OR ');

    const params = searchTerms.map((term) => `%${term}%`);
    const sqlQuery = `
      SELECT
        d.id AS document_id,
        d.title,
        d.description,
        d.file_name,
        d.file_path,
        d.mime_type,
        d.size_bytes,
        d.created_at,
        d.status,
        COUNT(c.id) AS paragraph_count,
        (
          SELECT c2.content
          FROM chunks c2
          WHERE c2.document_id = d.id
          ORDER BY c2.id
          LIMIT 1
        ) AS content
      FROM documents d
      LEFT JOIN chunks c ON c.document_id = d.id
      WHERE d.user_id = $${params.length + 1}
        AND (${conditions})
      GROUP BY d.id
      ORDER BY
        CASE WHEN d.status = 'indexed' THEN 0 ELSE 1 END,
        d.created_at DESC
      LIMIT $${params.length + 2}
    `;

    params.push(userId, parseInt(limit, 10));
    const result = await pool.query(sqlQuery, params);

    res.json({
      results: result.rows.map((row) => ({
        ...row,
        file_url: toFileUrl(row.file_path),
        is_pdf: row.mime_type === 'application/pdf'
      })),
      query,
      mode: 'documents',
      documentCount: result.rows.length
    });
  } catch (error) {
    next(error);
  }
};

exports.semanticSearch = async (req, res, next) => {
  try {
    const { query, limit = 30 } = req.body;
    if (!query) {
      return res.status(400).json({ message: 'La requête est requise' });
    }

    const result = await callPythonAPI('/api/search', {
      query,
      limit: parseInt(limit, 10)
    });

    const enriched = await enrichChunkRows(result.results || [], req.user.id);
    const documentCount = new Set(enriched.map((row) => row.document_id)).size;

    res.json({
      results: enriched,
      query,
      mode: 'semantic',
      documentCount
    });
  } catch (error) {
    next(error);
  }
};

exports.exactSearch = async (req, res, next) => {
  try {
    const { query, limit = 50 } = req.body;
    if (!query) {
      return res.status(400).json({ message: 'La requête est requise' });
    }

    const userId = req.user.id;
    const searchTerms = getSearchTerms(query);
    if (searchTerms.length === 0) {
      return res.status(400).json({ message: 'La requête doit contenir au moins 3 caractères' });
    }

    const conditions = searchTerms.map((term, i) =>
      `(c.content ILIKE $${i + 1} OR d.title ILIKE $${i + 1} OR d.file_name ILIKE $${i + 1})`
    ).join(' OR ');

    const params = searchTerms.map((term) => `%${term}%`);
    const sqlQuery = `
      SELECT
        c.id,
        c.content,
        c.metadata,
        c.document_id,
        d.title,
        d.description,
        d.file_name,
        d.file_path,
        d.mime_type,
        d.size_bytes,
        d.created_at,
        d.status,
        COUNT(*) OVER (PARTITION BY d.id) AS match_count,
        1.0 AS similarity
      FROM chunks c
      JOIN documents d ON d.id = c.document_id
      WHERE d.user_id = $${params.length + 1}
        AND d.status = 'indexed'
        AND (${conditions})
      ORDER BY d.created_at DESC, c.id ASC
      LIMIT $${params.length + 2}
    `;

    params.push(userId, parseInt(limit, 10));
    const result = await pool.query(sqlQuery, params);
    const documentCount = new Set(result.rows.map((row) => row.document_id)).size;

    res.json({
      results: result.rows.map((row) => ({
        ...row,
        file_url: toFileUrl(row.file_path),
        is_pdf: row.mime_type === 'application/pdf'
      })),
      query,
      mode: 'exact',
      documentCount
    });
  } catch (error) {
    next(error);
  }
};
