const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { getAllPermissions, invalidateRoleCache } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');
const r = express.Router();
r.use(authenticate);

r.get('/permissions', requirePermission('users.manage'), async (req, res) => {
  res.json(await getAllPermissions());
});

r.get('/', requirePermission('users.manage'), async (req, res) => {
  const roles = await db.query('SELECT * FROM roles ORDER BY sort_order ASC, id ASC');
  const rp = await db.query('SELECT * FROM role_permissions');
  const byRole = {};
  for (const row of rp) {
    if (row.allowed) (byRole[row.role_id] = byRole[row.role_id] || []).push(row.permission_key);
  }
  res.json(roles.map(r => ({ ...r, is_system: !!r.is_system, permissions: byRole[r.id] || [] })));
});

r.post('/', requirePermission('users.manage'), async (req, res) => {
  const { slug, name } = req.body || {};
  if (!slug || !name) return res.status(400).json({ error: 'slug и name обязательны' });
  const exists = await db.query('SELECT 1 FROM roles WHERE slug=?', [slug]);
  if (exists.length) return res.status(409).json({ error: 'Роль уже существует' });
  const ins = await db.query('INSERT INTO roles (slug,name,is_system) VALUES (?,?,0)', [slug, name]);
  await logAction(req.user, 'Создание роли', slug, req.ip);
  res.json({ id: ins.insertId });
});

r.put('/:id', requirePermission('users.manage'), async (req, res) => {
  const { name, sort_order } = req.body || {};
  const rows = await db.query('SELECT * FROM roles WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
  await db.query('UPDATE roles SET name=?, sort_order=? WHERE id=?',
    [name || rows[0].name, sort_order ?? rows[0].sort_order, req.params.id]);
  await logAction(req.user, 'Изменение роли', rows[0].slug, req.ip);
  res.json({ ok: true });
});

r.delete('/:id', requirePermission('users.manage'), async (req, res) => {
  const rows = await db.query('SELECT * FROM roles WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
  if (rows[0].is_system) return res.status(400).json({ error: 'Системную роль удалить нельзя' });
  const used = await db.query('SELECT COUNT(*) c FROM users WHERE role_id=?', [req.params.id]);
  if (Number(used[0].c) > 0) return res.status(409).json({ error: 'Роль используется пользователями' });
  await db.query('DELETE FROM roles WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление роли', rows[0].slug, req.ip);
  res.json({ ok: true });
});

r.put('/:id/permissions', requirePermission('users.manage'), async (req, res) => {
  const { PERMISSIONS } = require('../middleware/rbac');
  const validKeys = new Set(PERMISSIONS.map(p => p.key));
  const keys = (Array.isArray(req.body?.permissions) ? req.body.permissions : [])
  .filter(k => validKeys.has(k));
  const rows = await db.query('SELECT * FROM roles WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
  if (rows[0].slug === 'superadmin') return res.status(400).json({ error: 'У суперадмина всегда все права' });
  await db.query('DELETE FROM role_permissions WHERE role_id=?', [req.params.id]);
  for (const k of keys) {
    await db.query('INSERT INTO role_permissions (role_id,permission_key,allowed) VALUES (?,?,1)',
      [req.params.id, k]);
  }
  invalidateRoleCache(Number(req.params.id));
  await logAction(req.user, 'Права роли', `${rows[0].slug}: ${keys.length}`, req.ip);
  res.json({ ok: true });
});

module.exports = r;
