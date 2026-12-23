const crypto = require("crypto");
const path = require("path");
const multer = require("multer");
const config = require("../config");

const ALLOWED_MIME = new Set([
    "application/pdf",
    "text/plain",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const ALLOWED_EXT = new Set([".pdf", ".txt", ".docx"]);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, config.uploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
    },
});

function fileFilter(req, file, cb) {
    // multer décode les noms en latin1 : on restaure l'UTF-8 (accents)
    file.originalname = Buffer.from(file.originalname, "latin1").toString("utf8");
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIME.has(file.mimetype) && ALLOWED_EXT.has(ext)) {
        return cb(null, true);
    }
    const err = new Error("Type de fichier non supporté (PDF, DOCX ou TXT uniquement)");
    err.status = 400;
    return cb(err);
}

module.exports = multer({
    storage,
    fileFilter,
    limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 },
});
