// backend/controllers/documentController.js
const Document = require('../models/documentModel');
const { pgPool } = require('../config/db'); 
const db = require('../config/mongo'); 

/**
 * Upload et indexation initiale d'un document
 */
exports.uploadDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "Aucun fichier fourni." });
        }

        // Enregistrement des métadonnées du fichier
        await Document.saveFileMetadata(req.file);
        
        const { documentId, chunks } = req.body; 

        if (!documentId || !chunks || !Array.isArray(chunks)) {
            return res.status(400).json({ error: "Données de chunks invalides." });
        }

        // Indexation des chunks
        for (const chunk of chunks) {
            await Document.upsertChunk(documentId, chunk.text, chunk.embedding);
        }

        res.status(201).json({ 
            message: "Succès : Métadonnées et chunks indexés.",
            documentId 
        });
    } catch (err) {
        console.error("[Upload Error]:", err);
        res.status(500).json({ error: "Erreur lors du traitement du document." });
    }
};

/**
 * Suppression complète d'un document (SQL + NoSQL)
 */
exports.deleteDocument = async (req, res) => {
    const { id } = req.params;

    if (!id) return res.status(400).json({ error: "ID de document requis." });

    try {
        // 1. Suppression des chunks vectoriels (PostgreSQL)
        const chunksRes = await pgPool.query('DELETE FROM documents_chunks WHERE document_id = $1', [id]);
        
        // 2. Suppression de la référence du document (PostgreSQL)
        const docRes = await pgPool.query('DELETE FROM documents WHERE id = $1', [id]);
        
        // 3. Suppression du contenu brut (MongoDB)
        const mongoRes = await db.collection('raw_documents').deleteOne({ document_id: id });

        // Vérification si le document existait
        if (docRes.rowCount === 0) {
            return res.status(404).json({ message: "Document non trouvé." });
        }

        res.status(200).json({ 
            message: "Document, chunks et données brutes supprimés avec succès.",
            details: {
                chunksDeleted: chunksRes.rowCount,
                mongoDeleted: mongoRes.deletedCount
            }
        });
    } catch (err) {
        console.error("[Delete Error]:", err);
        res.status(500).json({ error: "Erreur lors de la suppression serveur." });
    }
};

/**
 * Récupération de la liste des documents (pour le tableau frontend)
 */
exports.getDocuments = async (req, res) => {
    try {
        const { rows } = await pgPool.query('SELECT * FROM documents ORDER BY created_at DESC');
        res.status(200).json(rows);
    } catch (err) {
        console.error("[Fetch Error]:", err);
        res.status(500).json({ error: "Erreur lors de la récupération des documents." });
    }
};