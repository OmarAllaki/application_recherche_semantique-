const Document = require('../models/documentModel');
const { pgPool } = require('../config/db'); 
const db = require('../config/mongo');      

exports.uploadDocument = async (req, res) => {
    try {
        
        await Document.saveFileMetadata(req.file);
        const { documentId, chunks } = req.body; 

        for (const chunk of chunks) {
            await Document.upsertChunk(documentId, chunk.text, chunk.embedding);
        }

        res.status(201).json({ message: "Succès : Métadonnées et chunks indexés." });
    } catch (err) {
        console.error("Erreur lors de l'upload/indexation :", err);
        res.status(500).json({ error: "Erreur lors de l'enregistrement" });
    }
};

exports.deleteDocument = async (req, res) => {
    const { id } = req.params;
    try {
        await pgPool.query('DELETE FROM documents_chunks WHERE document_id = $1', [id]);
        await pgPool.query('DELETE FROM documents WHERE id = $1', [id]);
        
        await db.collection('raw_documents').deleteOne({ document_id: id });
        
        res.status(200).json({ message: "Document et ses chunks supprimés avec succès" });
    } catch (err) {
        console.error("Erreur lors de la suppression :", err);
        res.status(500).json({ error: "Erreur lors de la suppression" });
    }
};