const { Pool } = require('pg');
const axios = require('axios');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const pgPool = new Pool({ connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search' });

async function ask(req, res) {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: "Question requise." });

    const tempQueryFile = path.join(__dirname, '../ai', 'temp_query.txt');

    try {
        fs.writeFileSync(tempQueryFile, query, 'utf8');
        const embedding = JSON.parse(execSync(`python ./ai/vectorizer.py "${tempQueryFile}"`, { encoding: 'utf-8' }));

        const { rows } = await pgPool.query(`
            SELECT c.content, d.filename AS source_name 
            FROM chunks c
            JOIN documents d ON c.document_id::text = d.id::text
            ORDER BY c.embedding <=> $1::vector 
            LIMIT 3
        `, [JSON.stringify(embedding)]);

        const context = rows.map(r => `Source: ${r.source_name}\nContenu: ${r.content}`).join("\n\n");
        
        const response = await axios.post('http://localhost:11434/api/generate', {
            model: 'llama3',
            prompt: `Utilise uniquement ces sources pour répondre : ${context}. Question : ${query}.`,
            stream: false
        });

        res.json({ answer: response.data.response, sources: rows });
    } catch (err) {
        res.status(500).json({ error: "Erreur de traitement", details: err.message });
    } finally {
        if (fs.existsSync(tempQueryFile)) fs.unlinkSync(tempQueryFile);
    }
}

module.exports = { ask };