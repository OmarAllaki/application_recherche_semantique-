const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

const config = require("./config");
const { pool } = require("./config/db");
const { python } = require("./services/pythonClient");

const authRoutes = require("./routes/authRoutes");
const documentRoutes = require("./routes/documentRoutes");
const chunkRoutes = require("./routes/chunkRoutes");
const searchRoutes = require("./routes/searchRoutes");
const askRoutes = require("./routes/askRoutes");
const conversationRoutes = require("./routes/conversationRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "same-site" },
    })
);
app.use(
    cors(
        config.corsOrigins.length
            ? { origin: config.corsOrigins, credentials: true }
            : undefined
    )
);
app.use(compression());
app.use(morgan(config.isProduction ? "combined" : "dev"));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Limitation de débit : globale + stricte sur l'authentification
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
});
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Trop de tentatives, réessayez plus tard." },
});

app.get("/", (req, res) => {
    res.json({ success: true, message: "Semantic Search API", version: "2.0.0" });
});

app.get("/api/health", async (req, res) => {
    const [db, ai] = await Promise.all([
        pool.query("SELECT 1").then(() => true).catch(() => false),
        python.get("/api/health", { timeout: 3000 }).then((r) => r.data).catch(() => null),
    ]);
    res.status(db ? 200 : 503).json({
        status: db ? "OK" : "DOWN",
        database: db,
        ai: ai ? { status: ai.status, ollama: ai.ollama } : false,
        uptime: Math.round(process.uptime()),
    });
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/chunks", chunkRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/ask", askRoutes);
app.use("/api/conversations", conversationRoutes);

app.use("/api", (req, res) => {
    res.status(404).json({ success: false, message: "Route introuvable" });
});

app.use(errorHandler);

module.exports = app;
