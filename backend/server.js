require("dotenv").config();

const fs = require("fs");
const config = require("./src/config");

if (!config.jwtSecret) {
    console.error("JWT_SECRET is not defined. Copy .env.example to .env and set it.");
    process.exit(1);
}

const app = require("./src/app");
const connectDB = require("./src/config/db");
const { pool } = require("./src/config/db");

fs.mkdirSync(config.uploadDir, { recursive: true });

(async () => {
    try {
        await connectDB();
    } catch (err) {
        console.error("Unable to connect to PostgreSQL:", err.message);
        process.exit(1);
    }

    const server = app.listen(config.port, () => {
        console.log(`Server running on port ${config.port} (${config.env})`);
        console.log(`Uploads: ${config.uploadDir} | Dataset: ${config.datasetDir}`);
    });

    // Les requêtes RAG peuvent être longues : on évite que Node coupe la connexion
    server.requestTimeout = 0;
    server.headersTimeout = 65_000;
    server.keepAliveTimeout = 61_000;

    const shutdown = (signal) => {
        console.log(`${signal} received, shutting down...`);
        server.close(async () => {
            await pool.end().catch(() => null);
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10_000).unref();
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
})();
