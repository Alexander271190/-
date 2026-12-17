const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();
r.use(authenticate, requireRole(['superadmin']));

r.get('/', async (req, res) => res.json(await db.query('SELECT id,login,name,role,active,created_at FROM users ORDER BY id ASC')));

r.post('/', async (req, res) => {
  const { login, name, password, role, active } = req.body || {};
  if (!login || !name || !password) return res.status(400).json({ error: 'Логин, имя и пароль обязательны' });
  if (password.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });
  const exists = await db.query('SELECT id FROM users WHERE login=?', [login.toLowerCase().trim()]);
  if (exists.length) return res.status(409).json({ error: 'Пользователь уже существует' });
  const h = await bcrypt.hash(password, 10);
  const ins = await db.query('INSERT INTO users (login,password_hash,name,role,active) VALUES (?,?,?,?,?)',
    [login.toLowerCase().trim(), h, name.trim(), role === 'superadmin' ? 'superadmin' : 'admin', active ? 1 : 0]);
  await logAction(req.user, 'Создание пользователя', login);
  res.json({ id: ins.insertId });
});

r.put('/:id', async (req, res) => {
  const { name, password, role, active } = req.body || {};
  const rows = await db.query('SELECT * FROM users WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найден' });
  const u = rows[0];
  if (u.id === req.user.id && active === false) return res.status(400).json({ error: 'Нельзя отключить себя' });
  if (u.role === 'superadmin' && (role !== 'superadmin' || !active)) {
    const c = await db.query("SELECT COUNT(*) c FROM users WHERE role='superadmin' AND active=1 AND id<>?", [u.id]);
    if (Number(c[0].c) === 0) return res.status(400).json({ error: 'Нельзя отключить последнего суперадмина' });
  }
  let ph = null;
  if (password) {
    if (password.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });
    ph = await bcrypt.hash(password, 10);
  }
  await db.query('UPDATE users SET name=?, role=?, active=?, password_hash=COALESCE(?, password_hash) WHERE id=?',
    [name || u.name, role === 'superadmin' ? 'superadmin' : 'admin', active ? 1 : 0, ph, u.id]);
  await logAction(req.user, 'Изменение пользователя', u.login);
  res.json({ ok: true });
});

r.delete('/:id', async (req, res) => {
  const rows = await db.query('SELECT * FROM users WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найден' });
  const u = rows[0];
  if (u.id === req.user.id) return res.status(400).json({ error: 'Нельзя удалить себя' });
  if (u.role === 'superadmin') {
    const c = await db.query("SELECT COUNT(*) c FROM users WHERE role='superadmin'");
    if (Number(c[0].c) <= 1) return res.status(400).json({ error: 'Нельзя удалить последнего суперадмина' });
  }
  await db.query('DELETE FROM users WHERE id=?', [u.id]);
  await logAction(req.user, 'Удаление пользователя', u.login);
  res.json({ ok: true });
});
module.exports = r;
