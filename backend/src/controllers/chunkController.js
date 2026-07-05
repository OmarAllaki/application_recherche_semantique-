const Chunk = require("../models/Chunk");
const Document = require("../models/Document");
const { pool } = require("../config/db");

/**
 * Récupérer tous les chunks d'un document
 * Vérifie d'abord que le document appartient bien à l'utilisateur
 */
exports.getChunksByDocumentId = async (req, res) => {
    try {
        const { documentId } = req.params;
        const userId = req.user.id;

        // Vérifier que le document existe et appartient à l'utilisateur
        const document = await Document.findById(documentId);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document introuvable",
            });
        }
        if (document.user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Accès non autorisé à ce document",
            });
        }

        // Récupérer tous les chunks directement depuis la base
        const { rows } = await pool.query(
            `SELECT id, document_id, content, page_number, section, chunk_index 
             FROM chunks 
             WHERE document_id = $1 
             ORDER BY chunk_index ASC`,
            [documentId]
        );

        res.json({
            success: true,
            document_id: documentId,
            total: rows.length,
            chunks: rows,
        });
    } catch (err) {
        console.error("Erreur getChunksByDocumentId:", err);
        res.status(500).json({
            success: false,
            message: "Erreur serveur",
        });
    }
};

/**
 * Récupérer un chunk spécifique par son ID
 */
exports.getChunkById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Récupérer le chunk depuis la base
        const { rows } = await pool.query(
            `SELECT c.*, d.user_id 
             FROM chunks c 
             JOIN documents d ON c.document_id = d.id 
             WHERE c.id = $1`,
            [id]
        );
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Chunk introuvable",
            });
        }

        const chunk = rows[0];
        if (chunk.user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Accès non autorisé",
            });
        }

        res.json({
            success: true,
            chunk,
        });
    } catch (err) {
        console.error("Erreur getChunkById:", err);
        res.status(500).json({
            success: false,
            message: "Erreur serveur",
        });
    }
};

/**
 * Compter le nombre de chunks pour un document
 */
exports.countChunks = async (req, res) => {
    try {
        const { documentId } = req.params;
        const userId = req.user.id;

        const document = await Document.findById(documentId);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document introuvable",
            });
        }
        if (document.user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Accès non autorisé",
            });
        }

        // Compter directement depuis la base
        const { rows } = await pool.query(
            "SELECT COUNT(*) FROM chunks WHERE document_id = $1",
            [documentId]
        );
        const count = parseInt(rows[0].count);

        res.json({
            success: true,
            document_id: documentId,
            chunk_count: count,
        });
    } catch (err) {
        console.error("Erreur countChunks:", err);
        res.status(500).json({
            success: false,
            message: "Erreur serveur",
        });
    }
};

/**
 * Supprimer tous les chunks d'un document (utile pour réindexer)
 */
exports.deleteChunksByDocumentId = async (req, res) => {
    try {
        const { documentId } = req.params;
        const userId = req.user.id;

        const document = await Document.findById(documentId);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document introuvable",
            });
        }
        if (document.user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Accès non autorisé",
            });
        }

        await Chunk.removeByDocumentId(documentId);

        res.json({
            success: true,
            message: `Chunks du document ${documentId} supprimés avec succès`,
        });
    } catch (err) {
        console.error("Erreur deleteChunksByDocumentId:", err);
        res.status(500).json({
            success: false,
            message: "Erreur serveur",
        });
    }
};