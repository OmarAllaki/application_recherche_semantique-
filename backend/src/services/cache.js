const redis = require('ioredis');
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

let client = null;

try {
  client = new redis(REDIS_URL);
  client.on('connect', () => console.log('✅ Redis connecté'));
  client.on('error', (err) => console.error('❌ Redis erreur:', err.message));
} catch (e) {
  console.warn('⚠️ Redis non disponible, cache désactivé');
}

const get = async (key) => {
  if (!client) return null;
  try {
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch { return null; }
};

const set = async (key, value, ttl = 3600) => {
  if (!client) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttl);
  } catch { /* ignore */ }
};

const del = async (key) => {
  if (!client) return;
  try {
    await client.del(key);
  } catch { /* ignore */ }
};

module.exports = { get, set, del };