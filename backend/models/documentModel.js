const crypto = require('crypto');
const { pgPool } = require('../config/db'); 

const generateHash = (text) => {
    return crypto.createHash('sha256').update(text).digest('hex');
};

const upsertChunk = async (documentId, content, embedding) => {
    const contentHash = generateHash(content);
    
    const query = `
        INSERT INTO documents_chunks (document_id, content_hash, content, embedding)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (document_id, content_hash) 
        DO NOTHING;
    `;
    
    
    await pgPool.query(query, [documentId, contentHash, content, JSON.stringify(embedding)]);
};

module.exports = { upsertChunk };