const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const config = require("./index");

const pool = new Pool({
    connectionString: config.databaseUrl,
    max: config.dbPoolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
});

pool.on("error", (err) => {
    console.error("PostgreSQL pool error:", err.message);
});

async function initSchema() {
    const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    await pool.query(sql);
}

async function connectDB({ retries = 10, delayMs = 3000 } = {}) {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            await pool.query("SELECT 1");
            await initSchema();
            console.log("PostgreSQL connected, schema up to date");
            return;
        } catch (err) {
            console.error(`PostgreSQL not ready (${attempt}/${retries}): ${err.message}`);
            if (attempt === retries) throw err;
            await new Promise((r) => setTimeout(r, delayMs));
        }
    }
}

module.exports = connectDB;
module.exports.pool = pool;
module.exports.initSchema = initSchema;
