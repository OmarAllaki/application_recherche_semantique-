const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const PROJECT_ROOT = path.resolve(ROOT, "..");

function int(value, fallback) {
    const n = parseInt(value, 10);
    return Number.isFinite(n) ? n : fallback;
}

function resolveDatasetDir() {
    if (process.env.DATASET_DIR) return path.resolve(process.env.DATASET_DIR);
    for (const candidate of [
        path.join(ROOT, "documents_pdf"),
        path.join(PROJECT_ROOT, "documents_pdf"),
    ]) {
        try {
            if (fs.readdirSync(candidate).some((f) => f.toLowerCase().endsWith(".pdf"))) {
                return candidate;
            }
        } catch {
            /* try next */
        }
    }
    return path.join(PROJECT_ROOT, "documents_pdf");
}

const config = {
    env: process.env.NODE_ENV || "development",
    port: int(process.env.PORT, 5000),
    databaseUrl:
        process.env.DATABASE_URL ||
        "postgresql://user:password@localhost:5433/semantic_search",
    dbPoolMax: int(process.env.DB_POOL_MAX, 20),
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
    pythonApiUrl: (process.env.PYTHON_API_URL || "http://localhost:8000").replace(/\/$/, ""),
    corsOrigins: (process.env.CORS_ORIGINS || "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean),
    uploadDir: path.resolve(process.env.UPLOAD_DIR || path.join(ROOT, "uploads")),
    datasetDir: resolveDatasetDir(),
    maxUploadMb: int(process.env.MAX_UPLOAD_MB, 20),
    allowDatasetFileDelete: process.env.ALLOW_DATASET_FILE_DELETE === "true",
};

config.isProduction = config.env === "production";

module.exports = config;
