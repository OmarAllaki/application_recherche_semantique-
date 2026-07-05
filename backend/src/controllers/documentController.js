const axios = require("axios");
const path = require("path");
const Document = require("../models/Document");
const { pool } = require("../config/db");

const PYTHON_API = process.env.PYTHON_API_URL || "http://localhost:8000";

exports.upload = async (req, res) => {
    let document = null;
    try {
        console.log("📤 Début upload...");

        if (!req.user || !req.user.id) {
            return res.status(401).json({
                success: false,
                message: "Utilisateur non authentifié",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Aucun fichier",
            });
        }

        console.log(`📄 Fichier : ${req.file.originalname} (${req.file.size} octets)`);

        // Vérifier si un document avec le même nom existe déjà
        const existingDoc = await Document.findByOriginalNameAndUser(
            req.file.originalname,
            req.user.id
        );

        if (existingDoc) {
            return res.status(409).json({
                success: false,
                message: "Un document avec ce nom existe déjà",
                existingDocument: existingDoc
            });
        }

        document = await Document.create({
            filename: req.file.filename,
            original_name: req.file.originalname,
            file_size: req.file.size,
            mime_type: req.file.mimetype,
            user_id: req.user.id,
        });

        console.log(`📄 Document créé : ID ${document.id}`);

        const filePath = path.join(__dirname, "../../uploads", req.file.filename);

        await axios.post(
            `${PYTHON_API}/api/documents/process`,
            {
                document_id: document.id,
                file_path: filePath,
                mime_type: req.file.mimetype,
            },
            { timeout: 600000 }
        );

        console.log(`✅ Upload terminé avec succès`);

        res.status(201).json({
            success: true,
            document,
        });

    } catch (err) {
        console.error("❌ ERREUR UPLOAD :", err.message);
        if (err.code === 'ECONNABORTED') {
            console.error("⏱️ Le traitement a pris trop de temps (timeout)");
        }
        if (document?.id) {
            await Document.updateStatus(document.id, "ERROR").catch(() => null);
        }
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.getDashboardStats = async (req, res) => {
    try {
        const [documents, conversations] = await Promise.all([
            Document.countByUser(req.user.id),
            pool.query(
                "SELECT COUNT(*)::int AS total FROM conversations WHERE user_id = $1",
                [req.user.id]
            ),
        ]);

        res.json({
            documents,
            conversations: conversations.rows[0]?.total ?? 0,
        });
    } catch (err) {
        console.error("❌ Erreur getDashboardStats:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.getDocuments = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({
                success: false,
                message: "Utilisateur non authentifié",
            });
        }

        const docs = await Document.findAll(req.user.id);
        res.json(docs);
    } catch (err) {
        console.error("❌ Erreur getDocuments:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.updateDocument = async (req, res) => {
    try {
        const { original_name } = req.body;

        if (!original_name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Le nom du document est obligatoire",
            });
        }

        const updated = await Document.rename(
            req.params.id,
            req.user.id,
            original_name.trim()
        );

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "Document introuvable",
            });
        }

        res.json({
            success: true,
            document: updated,
        });
    } catch (err) {
        console.error("❌ Erreur updateDocument:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.reindexDocument = async (req, res) => {
    try {
        const document = await Document.findByIdForUser(req.params.id, req.user.id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document introuvable",
            });
        }

        const filePath = path.join(__dirname, "../../uploads", document.filename);
        await Document.updateStatus(document.id, "INDEXING");

        await axios.post(
            `${PYTHON_API}/api/documents/reindex`,
            {
                document_id: document.id,
                file_path: filePath,
                mime_type: document.mime_type,
            },
            { timeout: 600000 }
        );

        const refreshed = await Document.findById(document.id);

        res.json({
            success: true,
            document: refreshed,
        });
    } catch (err) {
        console.error("❌ Erreur reindexDocument:", err);
        await Document.updateStatus(req.params.id, "ERROR").catch(() => null);
        res.status(500).json({
            success: false,
            message: err.response?.data?.detail || err.message,
        });
    }
};

exports.deleteDocument = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({
                success: false,
                message: "Utilisateur non authentifié",
            });
        }

        const document = await Document.findByIdForUser(req.params.id, req.user.id);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document introuvable",
            });
        }

        await axios
            .delete(`${PYTHON_API}/api/documents/${document.id}`)
            .catch(() => null);

        await Document.remove(req.params.id, req.user.id);

        res.json({ success: true });
    } catch (err) {
        console.error("❌ Erreur deleteDocument:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.getDocumentContent = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({
                success: false,
                message: "Utilisateur non authentifié",
            });
        }

        const document = await Document.findByIdForUser(req.params.id, req.user.id);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document introuvable",
            });
        }

        // Récupérer les chunks depuis Python AI
        const chunksResponse = await axios.get(`${PYTHON_API}/api/documents/${document.id}/chunks`);
        
        res.json({
            success: true,
            document: document,
            chunks: chunksResponse.data.chunks || [],
        });
    } catch (err) {
        console.error("❌ Erreur getDocumentContent:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};
