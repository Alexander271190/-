const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, requireRole, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { invalidateRoleCache } = require('../middleware/rbac');
const r = express.Router();

// Кто может управлять пользователями: суперадмин или тот, у кого есть users.manage.
// requirePermission пропускает superadmin автоматически (Шаг 6).
r.use(authenticate, requirePermission('users.manage'));

// --- Список пользователей ---
r.get('/', async (req, res) => {
  res.json(await db.query(`
    SELECT u.id, u.login, u.name, u.role, u.role_id, r.slug AS role_slug,
           u.email, u.active, u.last_login, u.last_ip, u.created_at
    FROM users u LEFT JOIN roles r ON r.id = u.role_id
    ORDER BY u.id ASC
  `));
});

// --- Создание ---
r.post('/', async (req, res) => {
  const { login, name, password, role, role_id, email, active } = req.body || {};
  if (!login || !String(login).trim() || !name || !String(name).trim() || !password) {
    return res.status(400).json({ error: 'Логин, имя и пароль обязательны' });
  }
  if (password.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });

  // Определяем роль: по role_id или по slug в поле role
  let roleRow = null;
  if (role_id) {
    const rr = await db.query('SELECT * FROM roles WHERE id=?', [role_id]);
    if (!rr.length) return res.status(400).json({ error: 'Роль не найдена' });
    roleRow = rr[0];
  } else if (role) {
    const rr = await db.query('SELECT * FROM roles WHERE slug=?', [role]);
    if (!rr.length) return res.status(400).json({ error: 'Роль не найдена' });
    roleRow = rr[0];
  } else {
    // default — admin
    const rr = await db.query("SELECT * FROM roles WHERE slug='admin'");
    if (!rr.length) return res.status(400).json({ error: 'Роль admin не найдена — сначала запустите seed' });
    roleRow = rr[0];
  }

  const loginN = String(login).toLowerCase().trim();
  const exists = await db.query('SELECT id FROM users WHERE login=?', [loginN]);
  if (exists.length) return res.status(409).json({ error: 'Пользователь уже существует' });

  const h = await bcrypt.hash(password, 10);
  // users.role = slug роли (для requireRole), users.role_id = FK
  // ВНИМАНИЕ: требует, чтобы users.role был VARCHAR (см. миграцию)
  const ins = await db.query(
    'INSERT INTO users (login,password_hash,name,role,role_id,email,active) VALUES (?,?,?,?,?,?,?)',
    [loginN, h, String(name).trim(), roleRow.slug, roleRow.id,
     email ? String(email).trim() : null, active ? 1 : 0]
  );
  await logAction(req.user, 'Создание пользователя', loginN, req.ip);
  res.json({ id: ins.insertId });
});

// --- Обновление ---
r.put('/:id', async (req, res) => {
  const { name, password, role, role_id, email, active } = req.body || {};
  const rows = await db.query('SELECT * FROM users WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найден' });
  const u = rows[0];

  if (u.id === req.user.id && active === false) {
    return res.status(400).json({ error: 'Нельзя отключить себя' });
  }

  // Новая роль: по role_id или по slug
  let newRoleRow = null;
  if (role_id !== undefined && role_id !== null) {
    const rr = await db.query('SELECT * FROM roles WHERE id=?', [role_id]);
    if (!rr.length) return res.status(400).json({ error: 'Роль не найдена' });
    newRoleRow = rr[0];
  } else if (role) {
    const rr = await db.query('SELECT * FROM roles WHERE slug=?', [role]);
    if (!rr.length) return res.status(400).json({ error: 'Роль не найдена' });
    newRoleRow = rr[0];
  }

  // Защита последнего активного суперадмина
  const willBeSuper = newRoleRow ? newRoleRow.slug === 'superadmin' : u.role === 'superadmin';
  const willBeActive = active === undefined ? !!u.active : !!active;
  if (u.role === 'superadmin' && (!willBeSuper || !willBeActive)) {
    const c = await db.query(
      "SELECT COUNT(*) c FROM users WHERE role='superadmin' AND active=1 AND id<>?",
      [u.id]
    );
    if (Number(c[0].c) === 0) {
      return res.status(400).json({ error: 'Нельзя отключить последнего суперадмина' });
    }
  }

  let ph = null;
  if (password) {
    if (password.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });
    ph = await bcrypt.hash(password, 10);
  }

  const finalRoleSlug = newRoleRow ? newRoleRow.slug : u.role;
  const finalRoleId   = newRoleRow ? newRoleRow.id   : u.role_id;
  const finalEmail    = email !== undefined ? (email ? String(email).trim() : null) : u.email;

  await db.query(
    `UPDATE users SET name=?, role=?, role_id=?, email=?, active=?,
       password_hash=COALESCE(?, password_hash) WHERE id=?`,
    [name || u.name, finalRoleSlug, finalRoleId, finalEmail,
     willBeActive ? 1 : 0, ph, u.id]
  );
  await logAction(req.user, 'Изменение пользователя', u.login, req.ip);
  res.json({ ok: true });
});

// --- Удаление ---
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
  await logAction(req.user, 'Удаление пользователя', u.login, req.ip);
  res.json({ ok: true });
});

// --- Принудительный разлогин (Шаг 9) ---
r.post('/:id/force-logout', async (req, res) => {
  const rows = await db.query('SELECT * FROM users WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найден' });
  await db.query('UPDATE users SET token_version = token_version + 1 WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Принудительный выход', rows[0].login, req.ip);
  res.json({ ok: true });
});

// --- Аудит пользователя (Шаг 9) ---
r.get('/:id/audit', async (req, res) => {
  const lim = Math.min(200, Number(req.query.limit) || 50);
  res.json(await db.query(
    'SELECT * FROM audit_log WHERE user_id=? ORDER BY created_at DESC LIMIT ?',
    [req.params.id, lim]
  ));
});

module.exports = r;
