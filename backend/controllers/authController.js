const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { Pool } = require('pg');

const pgPool = new Pool({ connectionString: 'postgres://user:password@127.0.0.1:5433/semantic_search' });

function signToken(user) {
  const payload = { id: user.id, email: user.email, name: user.name };
  return jwt.sign(payload, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};

    if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });

    const existing = await pgPool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) return res.status(409).json({ error: 'Email deja utilise.' });

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(String(password), saltRounds);

    const { rows } = await pgPool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name || null, email, passwordHash]
    );

    const user = rows[0];
    const token = signToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });

    const { rows } = await pgPool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (rows.length === 0) return res.status(401).json({ error: 'Identifiants invalides.' });

    const user = rows[0];
    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Identifiants invalides.' });

    const token = signToken({ id: user.id, email: user.email, name: user.name });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'Email requis.' });

    const { rows } = await pgPool.query('SELECT id, email FROM users WHERE email = $1', [email]);
    if (rows.length === 0) {
      // pour prototype: ne pas révéler l’existence
      return res.json({ message: 'Token cree pour cet email (prototype).' , resetToken: null});
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await pgPool.query(
      `INSERT INTO password_resets (user_id, token, expires_at, used)
       VALUES ($1, $2, $3, false)
       ON CONFLICT (token)
       DO UPDATE SET expires_at = EXCLUDED.expires_at, used = false, user_id = EXCLUDED.user_id`,
      [rows[0].id, resetToken, expiresAt]
    );

    // Prototype: token renvoyé au frontend (pas d’email)
    res.json({ message: 'Token de reinitialisation cree.', resetToken });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body || {};
    if (!token || !password) return res.status(400).json({ error: 'Token et nouveau mot de passe requis.' });

    const { rows } = await pgPool.query(
      `SELECT pr.*, u.email
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.token = $1
       LIMIT 1`,
      [token]
    );

    if (rows.length === 0) return res.status(400).json({ error: 'Token invalide.' });

    const pr = rows[0];
    if (pr.used) return res.status(400).json({ error: 'Token deja utilise.' });
    if (new Date(pr.expires_at) < new Date()) return res.status(400).json({ error: 'Token expire.' });

    const passwordHash = await bcrypt.hash(String(password), 10);

    await pgPool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, pr.user_id]);
    await pgPool.query('UPDATE password_resets SET used = true WHERE token = $1', [token]);

    res.json({ message: 'Mot de passe mis a jour.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, forgotPassword, resetPassword };

