module.exports = {
  apps: [
    {
      name: "api-server",
      script: "server.js",
      watch: true,
      env: { NODE_ENV: "development" }
    },
    {
      name: "worker-ingestion",
      script: "worker.js",
      watch: true,
      env: { NODE_ENV: "development" }
    }
  ]
};