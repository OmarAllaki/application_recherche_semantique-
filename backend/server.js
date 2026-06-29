const app = require('./src/app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Backend Node.js running on port ${PORT}`);
  console.log(`📡 API: http://localhost:${PORT}/api`);
});