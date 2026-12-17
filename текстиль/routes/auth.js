const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, signToken } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { getAllSettings } = require('../utils/settings-cache');
const r = express.Router();

r.post('/login', async (req, res) => {
  const { login, password } = req.body || {};
  if (!login || !password) return res.status(400).json({ error: 'Логин и пароль обязательны' });
  const rows = await db.query('SELECT * FROM users WHERE login=? AND active=1', [String(login).toLowerCase().trim()]);
  if (!rows.length) return res.status(401).json({ error: 'Неверный логин или пароль' });
  const u = rows[0];
  if (!(await bcrypt.compare(password, u.password_hash))) return res.status(401).json({ error: 'Неверный логин или пароль' });
  const token = signToken(u);
  await logAction({ id: u.id, login: u.login, name: u.name }, 'Вход в панель', u.login);
  const s = await getAllSettings();
  res.json({ token, user: { id: u.id, login: u.login, name: u.name, role: u.role }, permissions: u.role === 'superadmin' ? null : (s.permissions || {}) });
});

r.get('/verify', authenticate, async (req, res) => {
  const s = await getAllSettings();
  res.json({ user: req.user, permissions: req.user.role === 'superadmin' ? null : (s.permissions || {}) });
});

r.post('/change-password', authenticate, async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });
  const rows = await db.query('SELECT * FROM users WHERE id=?', [req.user.id]);
  if (!rows.length) return res.status(404).json({ error: 'Пользователь не найден' });
  if (!(await bcrypt.compare(oldPassword || '', rows[0].password_hash))) return res.status(400).json({ error: 'Старый пароль неверный' });
  const h = await bcrypt.hash(newPassword, 10);
  await db.query('UPDATE users SET password_hash=? WHERE id=?', [h, req.user.id]);
  await logAction(req.user, 'Смена пароля', req.user.login);
  res.json({ ok: true });
});
module.exports = r;
