const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.NODE_ENV = "test";

const app = require("../src/app");
const { pool } = require("../src/config/db");

let server;
let base;

before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, resolve);
    });
    base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end().catch(() => null);
});

test("GET / returns API info", async () => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
});

test("protected routes require a token", async () => {
    for (const path of ["/api/documents", "/api/conversations", "/api/auth/users"]) {
        const res = await fetch(`${base}${path}`);
        assert.equal(res.status, 401, path);
    }
});

test("invalid token is rejected", async () => {
    const res = await fetch(`${base}/api/documents`, {
        headers: { Authorization: "Bearer not-a-valid-token" },
    });
    assert.equal(res.status, 401);
});

test("login validates the payload before hitting the database", async () => {
    const res = await fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "not-an-email", password: "" }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
});

test("unknown API routes return JSON 404", async () => {
    const res = await fetch(`${base}/api/does-not-exist`);
    assert.equal(res.status, 404);
    assert.equal((await res.json()).success, false);
});

test("security headers are set and x-powered-by is hidden", async () => {
    const res = await fetch(`${base}/`);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.ok(res.headers.get("x-content-type-options"));
});
