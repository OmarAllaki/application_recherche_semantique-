const http = require("http");
const axios = require("axios");
const config = require("../config");

/**
 * Client HTTP vers le service IA Python (connexions keep-alive réutilisées).
 */
const python = axios.create({
    baseURL: config.pythonApiUrl,
    httpAgent: new http.Agent({ keepAlive: true, maxSockets: 50 }),
    timeout: 120_000,
});

function pythonError(err) {
    return err.response?.data?.detail || err.message || "Service IA indisponible";
}

module.exports = { python, pythonError };
