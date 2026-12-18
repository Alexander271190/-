const jwt = require('jsonwebtoken');
const db = require('../db');
const { getPermissionsForUser } = require('./rbac');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function signToken(u) {
  return jwt.sign(
    { id: u.id, login: u.login, role: u.role, name: u.name, tv: u.token_version || 0 },
    JWT_SECRET,
    { expiresIn: process.env.JWT_TTL || '12h' }
  );
}

async function authenticate(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    const t = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!t) return res.status(401).json({ error: 'Требуется авторизация' });
    const p = jwt.verify(t, JWT_SECRET);
    const rows = await db.query(
      'SELECT id,login,name,role,active,role_id,token_version FROM users WHERE id=?', [p.id]
    );
    if (!rows.length || !rows[0].active) return res.status(401).json({ error: 'Пользователь неактивен' });
    if ((rows[0].token_version || 0) !== (p.tv || 0)) {
      return res.status(401).json({ error: 'Сессия устарела' });
    }
    req.user = rows[0];
    req.permissions = await getPermissionsForUser(rows[0]);
    next();
  } catch (e) {
    res.status(401).json({ error: 'Неверный или просроченный токен' });
  }
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Требуется авторизация' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Недостаточно прав' });
    next();
  };
}

function requirePermission(key) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Требуется авторизация' });
    if (req.user.role === 'superadmin') return next();
    if (!req.permissions || !req.permissions.has(key)) {
      return res.status(403).json({ error: 'Действие отключено' });
    }
    next();
  };
}

module.exports = { authenticate, requireRole, requirePermission, signToken };
