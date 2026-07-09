const axios = require("axios");
const path = require("path");
const fs = require("fs");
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

exports.getDatasetDocuments = async (req, res) => {
    try {
        // Look for documents_pdf in backend directory
        const datasetPath = path.join(__dirname, "../../documents_pdf");
        
        console.log("📂 Dataset path:", datasetPath);
        console.log("📂 Path exists:", fs.existsSync(datasetPath));
        
        if (!fs.existsSync(datasetPath)) {
            console.log("❌ Dataset path does not exist");
            return res.json([]);
        }

        const allFiles = fs.readdirSync(datasetPath);
        console.log("📂 Total files in dataset:", allFiles.length);
        
        const files = allFiles.filter(file => 
            file.toLowerCase().endsWith('.pdf')
        );
        console.log("📂 PDF files:", files.length);

        // Limit to first 100 files to avoid performance issues
        const limitedFiles = files.slice(0, 100);

        const documents = limitedFiles.map(filename => {
            const filePath = path.join(datasetPath, filename);
            const stats = fs.statSync(filePath);
            
            return {
                id: filename,
                filename: filename,
                original_name: filename,
                file_size: stats.size,
                mime_type: 'application/pdf',
                created_at: stats.birthtime,
                updated_at: stats.mtime,
                status: 'READY',
                is_dataset: true
            };
        });

        console.log("✅ Returning dataset documents:", documents.length);
        res.json(documents);
    } catch (err) {
        console.error("❌ Erreur getDatasetDocuments:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.servePDF = async (req, res) => {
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

        const filePath = path.join(__dirname, "../../uploads", document.filename);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Fichier introuvable",
            });
        }

        res.sendFile(filePath);
    } catch (err) {
        console.error("❌ Erreur servePDF:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.serveDatasetPDF = async (req, res) => {
    try {
        const filename = req.params.filename;
        const datasetPath = path.join(__dirname, "../../documents_pdf");
        const filePath = path.join(datasetPath, filename);
        
        console.log("📂 Serving dataset PDF:", filePath);
        console.log("📂 File exists:", fs.existsSync(filePath));
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Fichier introuvable",
            });
        }

        res.sendFile(filePath);
    } catch (err) {
        console.error("❌ Erreur serveDatasetPDF:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.indexDatasetDocument = async (req, res) => {
    try {
        const { filename } = req.params;
        const datasetPath = path.join(__dirname, "../../documents_pdf");
        const filePath = path.join(datasetPath, filename);
        
        console.log("📂 Indexing dataset document:", filePath);
        console.log("📂 File exists:", fs.existsSync(filePath));
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Fichier introuvable",
            });
        }

        // Check if document already exists in database
        const existingDoc = await Document.findByOriginalNameAndUser(filename, req.user.id);
        if (existingDoc) {
            return res.json({
                success: true,
                document: existingDoc,
                message: "Document déjà indexé"
            });
        }

        // Create a new document entry in the database for the dataset file
        const stats = fs.statSync(filePath);
        
        const newDocument = await Document.create({
            user_id: req.user.id,
            filename: filename,
            original_name: filename,
            file_size: stats.size,
            mime_type: 'application/pdf',
            status: 'INDEXING'
        });

        // Trigger indexing process
        const { spawn } = require('child_process');
        const pythonProcess = spawn('python', [
            path.join(__dirname, '../../../python-ai/index_document.py'),
            newDocument.id,
            filePath,
            'application/pdf'
        ]);

        pythonProcess.on('error', (err) => {
            console.error("❌ Erreur processus Python:", err);
        });

        pythonProcess.stdout.on('data', (data) => {
            console.log("📝 Python output:", data.toString());
        });

        pythonProcess.stderr.on('data', (data) => {
            console.error("❌ Python error:", data.toString());
        });

        res.json({
            success: true,
            document: newDocument,
            message: "Document en cours d'indexation"
        });
    } catch (err) {
        console.error("❌ Erreur indexDatasetDocument:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

exports.deleteDatasetDocument = async (req, res) => {
    try {
        const { filename } = req.params;
        const datasetPath = path.join(__dirname, "../../documents_pdf");
        const filePath = path.join(datasetPath, filename);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Fichier introuvable",
            });
        }

        // Delete the file
        fs.unlinkSync(filePath);

        // Also delete from database if it exists
        await Document.deleteByFilename(filename);

        res.json({
            success: true,
            message: "Document supprimé avec succès"
        });
    } catch (err) {
        console.error("❌ Erreur deleteDatasetDocument:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};
