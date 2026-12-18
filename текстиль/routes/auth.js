const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, signToken } = require('../middleware/auth');
const { getPermissionsForUser } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');
const r = express.Router();
const rateLimit = require('express-rate-limit');
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10, skipSuccessfulRequests: true,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Слишком много попыток входа. Повторите через 15 минут.' }
});


r.post('/login', loginLimiter, async (req, res) => {
  const { login, password } = req.body || {};
  if (!login || !password) return res.status(400).json({ error: 'Логин и пароль обязательны' });
  const rows = await db.query('SELECT * FROM users WHERE login=? AND active=1', [String(login).toLowerCase().trim()]);
  if (!rows.length) return res.status(401).json({ error: 'Неверный логин или пароль' });
  const u = rows[0];
  if (!(await bcrypt.compare(password, u.password_hash))) return res.status(401).json({ error: 'Неверный логин или пароль' });

  await db.query('UPDATE users SET last_login=NOW(), last_ip=? WHERE id=?', [req.ip, u.id]);

  const token = signToken(u);
  await logAction({ id: u.id, login: u.login, name: u.name }, 'Вход в панель', u.login, req.ip);

  const perms = u.role === 'superadmin' ? null : [...(await getPermissionsForUser(u))];
  res.json({
    token,
    user: { id: u.id, login: u.login, name: u.name, role: u.role },
    permissions: perms
  });
});

r.get('/verify', authenticate, async (req, res) => {
  const perms = req.user.role === 'superadmin' ? null : [...req.permissions];
  res.json({
    user: {
      id: req.user.id,
      login: req.user.login,
      name: req.user.name,
      role: req.user.role
    },
    permissions: perms
  });
});

r.post('/change-password', authenticate, async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });
  const rows = await db.query('SELECT * FROM users WHERE id=?', [req.user.id]);
  if (!rows.length) return res.status(404).json({ error: 'Пользователь не найден' });
  if (!(await bcrypt.compare(oldPassword || '', rows[0].password_hash))) {
    return res.status(400).json({ error: 'Старый пароль неверный' });
  }
  const h = await bcrypt.hash(newPassword, 10);
  await db.query('UPDATE users SET password_hash=? WHERE id=?', [h, req.user.id]);
  await logAction(req.user, 'Смена пароля', req.user.login, req.ip);
  res.json({ ok: true });
});

module.exports = r;
