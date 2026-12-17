const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();
r.use(authenticate);

r.get('/', async (req, res) => res.json(await db.query('SELECT * FROM categories ORDER BY sort_order ASC, name ASC')));

r.post('/', requirePermission('adminCanEditCategories'), async (req, res) => {
  const { name } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Название обязательно' });
  const id = 'cat_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const m = await db.query('SELECT COALESCE(MAX(sort_order),0) m FROM categories');
  await db.query('INSERT INTO categories (id,name,sort_order) VALUES (?,?,?)', [id, name.trim(), Number(m[0].m) + 1]);
  await logAction(req.user, 'Создание категории', name);
  res.json({ id, name: name.trim() });
});

r.put('/:id', requirePermission('adminCanEditCategories'), async (req, res) => {
  const { name } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Название обязательно' });
  await db.query('UPDATE categories SET name=? WHERE id=?', [name.trim(), req.params.id]);
  await logAction(req.user, 'Переименование категории', name);
  res.json({ ok: true });
});

r.delete('/:id', requirePermission('adminCanEditCategories'), async (req, res) => {
  const used = await db.query('SELECT COUNT(*) c FROM products WHERE category_id=?', [req.params.id]);
  if (Number(used[0].c) > 0) return res.status(409).json({ error: `В категории есть товары (${used[0].c}). Сначала перенесите или удалите их.` });
  const cat = await db.query('SELECT name FROM categories WHERE id=?', [req.params.id]);
  if (!cat.length) return res.status(404).json({ error: 'Категория не найдена' });
  await db.query('DELETE FROM categories WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление категории', cat[0].name);
  res.json({ ok: true });
});
module.exports = r;
