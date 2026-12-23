const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");

const config = require("../config");
const Document = require("../models/Document");
const { pool } = require("../config/db");
const { python, pythonError } = require("../services/pythonClient");
const asyncHandler = require("../utils/asyncHandler");

const INDEX_TIMEOUT = 15 * 60 * 1000;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const notFound = (res, message = "Document introuvable") =>
    res.status(404).json({ success: false, message });

/** Nom de fichier sûr dans le dataset (anti path-traversal). */
function datasetPath(filename) {
    const safe = path.basename(String(filename || ""));
    if (!safe || !safe.toLowerCase().endsWith(".pdf")) return null;
    return path.join(config.datasetDir, safe);
}

function uploadPath(filename) {
    return path.join(config.uploadDir, path.basename(filename));
}

function isDatasetFile(filename) {
    const p = datasetPath(filename);
    return Boolean(p && fs.existsSync(p));
}

function resolveFilePath(document) {
    return isDatasetFile(document.filename)
        ? datasetPath(document.filename)
        : uploadPath(document.filename);
}

/** Lance l'indexation côté Python. background=true : réponse immédiate (202). */
async function triggerIndexing(document, filePath, { background = true, reindex = false } = {}) {
    const endpoint = reindex ? "/api/documents/reindex" : "/api/documents/process";
    await python.post(
        endpoint,
        {
            document_id: document.id,
            file_path: filePath,
            mime_type: document.mime_type || "application/pdf",
            background,
        },
        { timeout: background ? 30_000 : INDEX_TIMEOUT }
    );
}

// Cache court de la liste du dataset (évite un readdir + stat de 1000 fichiers à chaque appel)
let datasetCache = { at: 0, files: [] };
const DATASET_CACHE_MS = 60_000;

async function listDatasetFiles() {
    if (Date.now() - datasetCache.at < DATASET_CACHE_MS) return datasetCache.files;
    let names = [];
    try {
        names = await fsp.readdir(config.datasetDir);
    } catch {
        datasetCache = { at: Date.now(), files: [] };
        return [];
    }
    const pdfs = names.filter((n) => n.toLowerCase().endsWith(".pdf"));
    const files = await Promise.all(
        pdfs.map(async (filename) => {
            const stats = await fsp.stat(path.join(config.datasetDir, filename));
            return { filename, size: stats.size, birthtime: stats.birthtime, mtime: stats.mtime };
        })
    );
    // Tri naturel : doc2 avant doc10
    files.sort((a, b) => a.filename.localeCompare(b.filename, undefined, { numeric: true }));
    datasetCache = { at: Date.now(), files };
    return files;
}

// ---------------------------------------------------------------------------
// Documents uploadés
// ---------------------------------------------------------------------------
exports.upload = asyncHandler(async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: "Aucun fichier" });
    }

    const existing = await Document.findByOriginalNameAndUser(req.file.originalname, req.user.id);
    if (existing) {
        await fsp.unlink(req.file.path).catch(() => null);
        return res.status(409).json({
            success: false,
            message: "Un document avec ce nom existe déjà",
            existingDocument: existing,
        });
    }

    const document = await Document.create({
        filename: req.file.filename,
        original_name: req.file.originalname,
        file_size: req.file.size,
        mime_type: req.file.mimetype,
        user_id: req.user.id,
    });

    try {
        await triggerIndexing(document, uploadPath(document.filename));
    } catch (err) {
        await Document.updateStatus(document.id, "ERROR").catch(() => null);
        return res.status(502).json({
            success: false,
            message: `Document enregistré mais indexation impossible : ${pythonError(err)}`,
            document: { ...document, status: "ERROR" },
        });
    }

    res.status(201).json({ success: true, document });
});

exports.getDashboardStats = asyncHandler(async (req, res) => {
    const [documents, conversations] = await Promise.all([
        Document.countByUser(req.user.id),
        pool.query("SELECT COUNT(*)::int AS total FROM conversations WHERE user_id = $1", [
            req.user.id,
        ]),
    ]);
    res.json({ documents, conversations: conversations.rows[0]?.total ?? 0 });
});

exports.getDocuments = asyncHandler(async (req, res) => {
    res.json(await Document.findAll(req.user.id));
});

exports.updateDocument = asyncHandler(async (req, res) => {
    const name = String(req.body.original_name || "").trim();
    if (!name) {
        return res.status(400).json({ success: false, message: "Le nom du document est obligatoire" });
    }
    if (name.length > 255) {
        return res.status(400).json({ success: false, message: "Nom trop long (255 max)" });
    }
    const updated = await Document.rename(req.params.id, req.user.id, name);
    if (!updated) return notFound(res);
    res.json({ success: true, document: updated });
});

exports.reindexDocument = asyncHandler(async (req, res) => {
    const document = await Document.findByIdForUser(req.params.id, req.user.id);
    if (!document) return notFound(res);

    const updated = await Document.updateStatus(document.id, "INDEXING");
    try {
        await triggerIndexing(document, resolveFilePath(document), { reindex: true });
    } catch (err) {
        await Document.updateStatus(document.id, "ERROR").catch(() => null);
        return res.status(502).json({ success: false, message: pythonError(err) });
    }
    res.status(202).json({ success: true, document: updated });
});

exports.deleteDocument = asyncHandler(async (req, res) => {
    const document = await Document.findByIdForUser(req.params.id, req.user.id);
    if (!document) return notFound(res);

    await python.delete(`/api/documents/${document.id}`, { timeout: 10_000 }).catch(() => null);
    await Document.remove(document.id, req.user.id);

    // Supprime le fichier uploadé (jamais les fichiers du dataset)
    if (!isDatasetFile(document.filename)) {
        await fsp.unlink(uploadPath(document.filename)).catch(() => null);
    }
    res.json({ success: true });
});

exports.getDocumentContent = asyncHandler(async (req, res) => {
    // L'identifiant peut être un id numérique ou un filename (documents du dataset)
    const rawId = req.params.id;
    const document =
        (await Document.findByIdForUser(rawId, req.user.id)) ||
        (await Document.findByFilenameForUser(rawId, req.user.id));
    if (!document) return notFound(res);

    const { rows: chunks } = await pool.query(
        `SELECT content, page_number, section, chunk_index
         FROM chunks WHERE document_id = $1 ORDER BY chunk_index ASC`,
        [document.id]
    );

    res.json({
        success: true,
        document,
        chunks,
        content: chunks.map((c) => c.content || "").join("\n\n"),
        is_dataset: document.mime_type === "application/pdf" && isDatasetFile(document.filename),
        document_filename: document.filename,
    });
});

exports.servePDF = asyncHandler(async (req, res) => {
    const document = await Document.findByIdForUser(req.params.id, req.user.id);
    if (!document) return notFound(res);

    const filePath = resolveFilePath(document);
    if (!fs.existsSync(filePath)) return notFound(res, "Fichier introuvable");

    res.set("Cache-Control", "private, max-age=3600");
    res.sendFile(filePath);
});

// ---------------------------------------------------------------------------
// Dataset (dossier documents_pdf)
// ---------------------------------------------------------------------------
exports.getDatasetDocuments = asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 5000);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const q = String(req.query.q || "").toLowerCase().trim();

    let files = await listDatasetFiles();
    if (q) files = files.filter((f) => f.filename.toLowerCase().includes(q));
    const page = files.slice(offset, offset + limit);

    // Statut d'indexation de chaque fichier pour l'utilisateur courant
    const { rows } = await pool.query(
        `SELECT id, filename, status FROM documents WHERE user_id = $1 AND filename = ANY($2::text[])`,
        [req.user.id, page.map((f) => f.filename)]
    );
    const indexed = new Map(rows.map((r) => [r.filename, r]));

    res.set("X-Total-Count", String(files.length));
    res.json(
        page.map((f) => ({
            id: f.filename,
            filename: f.filename,
            original_name: f.filename,
            file_size: f.size,
            mime_type: "application/pdf",
            created_at: f.birthtime,
            updated_at: f.mtime,
            status: "READY",
            is_dataset: true,
            document_id: indexed.get(f.filename)?.id ?? null,
            indexed_status: indexed.get(f.filename)?.status ?? null,
        }))
    );
});

exports.serveDatasetPDF = asyncHandler(async (req, res) => {
    const filePath = datasetPath(req.params.filename);
    if (!filePath || !fs.existsSync(filePath)) return notFound(res, "Fichier introuvable");
    res.set("Cache-Control", "private, max-age=86400");
    res.sendFile(filePath);
});

exports.indexDatasetDocument = asyncHandler(async (req, res) => {
    const filePath = datasetPath(req.params.filename);
    if (!filePath || !fs.existsSync(filePath)) return notFound(res, "Fichier introuvable");
    const filename = path.basename(filePath);

    let document = await Document.findByOriginalNameAndUser(filename, req.user.id);
    if (document && document.status === "READY" && req.query.force !== "true") {
        return res.json({ success: true, document, message: "Document déjà indexé" });
    }

    if (document) {
        document = await Document.updateStatus(document.id, "INDEXING");
    } else {
        const stats = await fsp.stat(filePath);
        document = await Document.create({
            user_id: req.user.id,
            filename,
            original_name: filename,
            file_size: stats.size,
            mime_type: "application/pdf",
        });
    }

    try {
        await triggerIndexing(document, filePath, { background: false });
    } catch (err) {
        await Document.updateStatus(document.id, "ERROR").catch(() => null);
        return res.status(500).json({ success: false, message: pythonError(err) });
    }

    res.json({
        success: true,
        document: await Document.findById(document.id),
        message: "Document indexé avec succès",
    });
});

exports.deleteDatasetDocument = asyncHandler(async (req, res) => {
    const filePath = datasetPath(req.params.filename);
    if (!filePath) return notFound(res, "Fichier introuvable");
    const filename = path.basename(filePath);

    // Supprime l'indexation de l'utilisateur (chunks supprimés en cascade)
    const docs = await Document.findAllByFilenameForUser(filename, req.user.id);
    await Promise.all(
        docs.map((d) => python.delete(`/api/documents/${d.id}`, { timeout: 10_000 }).catch(() => null))
    );
    await Document.deleteByFilenameForUser(filename, req.user.id);

    // La suppression physique du fichier source est désactivée par défaut
    if (config.allowDatasetFileDelete && fs.existsSync(filePath)) {
        await fsp.unlink(filePath);
        await Document.deleteByFilename(filename);
        datasetCache.at = 0;
    }

    res.json({
        success: true,
        message: config.allowDatasetFileDelete
            ? "Document supprimé avec succès"
            : "Indexation du document supprimée",
    });
});
