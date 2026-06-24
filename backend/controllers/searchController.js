const { Pool } = require('pg');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const Redis = require('ioredis');
const crypto = require('crypto');

const pgPool = new Pool({ connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search' });
const cache = new Redis({ host: '127.0.0.1', port: 6379 });

async function search(req, res, next) {
    const { query, topK = 3, filterDocId } = req.body;
    if (!query) return res.status(400).json({ error: "La propriété 'query' est manquante." });

    const tempQueryFile = path.join(__dirname, '../ai', 'temp_search.txt');
    
    try {
        // Vectorisation via fichier
        fs.writeFileSync(tempQueryFile, query, 'utf8');
        const output = execSync(`python ./ai/vectorizer.py "${tempQueryFile}"`, { encoding: 'utf-8' });
        const embedding = JSON.parse(output);

        // Recherche dans PostgreSQL avec PGVector
        let sql = `
            SELECT c.content, d.filename AS source_name, 1 - (c.embedding <=> $1::vector) AS similarity 
            FROM chunks c
            JOIN documents d ON c.document_id::text = d.id::text
            WHERE 1 - (c.embedding <=> $1::vector) > 0.5
        `;
        
        const queryParams = [JSON.stringify(embedding)];
        
        if (filterDocId) {
            sql += ` AND c.document_id::uuid = $2`;
            queryParams.push(filterDocId);
        }

        sql += ` ORDER BY similarity DESC LIMIT $${queryParams.length + 1}`;
        queryParams.push(topK);

        const { rows } = await pgPool.query(sql, queryParams);
        res.json({ results: rows });

    } catch (err) {
        console.error(err);
        // Toujours renvoyer une erreur 500 explicite
        res.status(500).json({ error: "Erreur lors de la recherche", details: err.message });
    } finally {
        if (fs.existsSync(tempQueryFile)) fs.unlinkSync(tempQueryFile);
    }
}

module.exports = { search };