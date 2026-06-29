const { callPythonAPI } = require('../services/pythonBridge');
const pool = require('../config/db');

exports.semanticSearch = async (req, res, next) => {
  try {
    const { query, limit = 10 } = req.body;
    if (!query) {
      return res.status(400).json({ message: 'La requête est requise' });
    }
    const result = await callPythonAPI('/api/search', {
      query,
      limit: parseInt(limit)
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.exactSearch = async (req, res, next) => {
  try {
    const { query, limit = 20 } = req.body;
    if (!query) {
      return res.status(400).json({ message: 'La requête est requise' });
    }
    const userId = req.user.id;
    const searchTerms = query.split(' ').filter(w => w.length > 2);
    if (searchTerms.length === 0) {
      return res.status(400).json({ message: 'La requête doit contenir au moins 3 caractères' });
    }
    let conditions = searchTerms.map((term, i) => 
      `d.title ILIKE $${i + 1}`
    ).join(' OR ');
    let params = searchTerms.map(term => `%${term}%`);
    const sqlQuery = `
      SELECT DISTINCT 
        d.id as document_id,
        d.title, 
        d.description,
        d.file_name,
        d.size_bytes,
        d.created_at,
        d.status,
        (
          SELECT COUNT(*) 
          FROM chunks c 
          WHERE c.document_id = d.id 
          AND (${conditions.replace(/d\.title/g, 'c.content')})
        ) as match_count,
        (
          SELECT c.content 
          FROM chunks c 
          WHERE c.document_id = d.id 
          AND (${conditions.replace(/d\.title/g, 'c.content')})
          LIMIT 1
        ) as content
      FROM documents d
      WHERE d.user_id = $${params.length + 1}
        AND d.status = 'indexed'
        AND (${conditions})
      ORDER BY d.created_at DESC
      LIMIT $${params.length + 2}
    `;
    params.push(userId, parseInt(limit));
    const result = await pool.query(sqlQuery, params);
    res.json({ 
      results: result.rows,
      query,
      mode: 'exact'
    });
  } catch (error) {
    next(error);
  }
};