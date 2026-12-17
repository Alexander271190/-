const jwt = require('jsonwebtoken');
const db = require('../db');
const { getAllSettings } = require('../utils/settings-cache');
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function signToken(u) {
  return jwt.sign({ id: u.id, login: u.login, role: u.role, name: u.name }, JWT_SECRET, { expiresIn: process.env.JWT_TTL || '12h' });
}

async function authenticate(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    const t = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!t) return res.status(401).json({ error: 'Требуется авторизация' });
    const p = jwt.verify(t, JWT_SECRET);
    const rows = await db.query('SELECT id,login,name,role,active FROM users WHERE id=?', [p.id]);
    if (!rows.length || !rows[0].active) return res.status(401).json({ error: 'Пользователь неактивен' });
    req.user = rows[0];
    next();
  } catch (e) { res.status(401).json({ error: 'Неверный или просроченный токен' }); }
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Требуется авторизация' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Недостаточно прав' });
    next();
  };
}

function requirePermission(perm) {
  return async (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Требуется авторизация' });
    if (req.user.role === 'superadmin') return next();
    const s = await getAllSettings();
    const p = s.permissions || {};
    if (p[perm] === false) return res.status(403).json({ error: 'Действие отключено суперадмином' });
    next();
  };
}

module.exports = { authenticate, requireRole, requirePermission, signToken };
