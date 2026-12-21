const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { uniqueSlug } = require('../utils/slug');
const { withTransaction } = require('../utils/db-helper');
const r = express.Router();

// GET / — список для админки (форма товара тоже использует)
r.get('/', authenticate, async (req, res) => {
  res.json(await db.query('SELECT * FROM categories ORDER BY sort_order ASC, name ASC'));
});

// POST / — создание
r.post('/', authenticate, requirePermission('categories.edit'), async (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Название обязательно' });

  const id = 'cat_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const slug = await uniqueSlug('categories', body.slug || name);
  const m = await db.query('SELECT COALESCE(MAX(sort_order),0) m FROM categories');

  await db.query(
    `INSERT INTO categories (id,name,slug,seo_title,seo_description,description,parent_id,icon,enabled,sort_order)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, name, slug,
     body.seo_title || '',
     body.seo_description || '',
     body.description || '',
     body.parent_id || null,
     body.icon || '',
     body.enabled === false ? 0 : 1,
     Number(m[0].m) + 1]
  );
  await logAction(req.user, 'Создание категории', name, req.ip);
  res.json({ id, name, slug });
});

// POST /reorder — сортировка
r.post('/reorder', authenticate, requirePermission('categories.edit'), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  if (!ids.length) return res.status(400).json({ error: 'ids обязательны' });

  await withTransaction(async c => {
    for (let i = 0; i < ids.length; i++) {
      await c.query('UPDATE categories SET sort_order=? WHERE id=?', [i + 1, ids[i]]);
    }
  });
  await logAction(req.user, 'Порядок категорий', `${ids.length} позиций`, req.ip);
  res.json({ ok: true });
});

// PUT /:id — обновление
r.put('/:id', authenticate, requirePermission('categories.edit'), async (req, res) => {
  const rows = await db.query('SELECT * FROM categories WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Категория не найдена' });
  const cat = rows[0];
  const body = req.body || {};

  // пустой slug не затирает существующий (единый подход с products.js) —
  // и при этом позволяет сработать перегенерации при переименовании
  if (body.slug !== undefined && !String(body.slug).trim()) delete body.slug;

  const F = ['name','slug','seo_title','seo_description','description','parent_id','icon','enabled','sort_order'];
  const sets = [], vals = [];
  let newSlug = null;

  for (const k of F) {
    if (!(k in body)) continue;
    if (k === 'name') {
      const v = String(body.name || '').trim();
      if (!v) return res.status(400).json({ error: 'Название обязательно' });
      sets.push('name=?'); vals.push(v);
    } else if (k === 'slug') {
      const v = String(body.slug || '').trim();
      if (!v) continue; // страховка: ключ уже вычищен, но на всякий случай не пишем пустоту
      newSlug = v !== cat.slug ? await uniqueSlug('categories', v, req.params.id) : cat.slug;
      sets.push('slug=?'); vals.push(newSlug);
    } else if (k === 'enabled') {
      sets.push('enabled=?'); vals.push(body.enabled ? 1 : 0);
    } else if (k === 'parent_id') {
      sets.push('parent_id=?'); vals.push(body.parent_id || null);
    } else if (k === 'sort_order') {
      sets.push('sort_order=?'); vals.push(Number(body.sort_order) || 0);
    } else {
      sets.push(`${k}=?`); vals.push(body[k] ?? null);
    }
  }

  // Переименование без явного slug → пересчитать slug (чек-лист п.6)
  if (body.name && String(body.name).trim() !== cat.name && body.slug === undefined) {
    newSlug = await uniqueSlug('categories', body.name, req.params.id);
    sets.push('slug=?'); vals.push(newSlug);
  }

  if (!sets.length) return res.status(400).json({ error: 'Нет полей' });
  vals.push(req.params.id);
  await db.query(`UPDATE categories SET ${sets.join(', ')} WHERE id=?`, vals);
  await logAction(req.user, 'Изменение категории', body.name || cat.name, req.ip);
  res.json({ ok: true, slug: newSlug || cat.slug });
});


// PUT /:id/enabled — видимость
r.put('/:id/enabled', authenticate, requirePermission('categories.edit'), async (req, res) => {
  const rows = await db.query('SELECT name FROM categories WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Категория не найдена' });
  const v = req.body?.enabled ? 1 : 0;
  await db.query('UPDATE categories SET enabled=? WHERE id=?', [v, req.params.id]);
  await logAction(req.user, 'Видимость категории', `${rows[0].name}: ${v ? 'вкл' : 'выкл'}`, req.ip);
  res.json({ enabled: !!v });
});

// DELETE /:id — удаление
r.delete('/:id', authenticate, requirePermission('categories.delete'), async (req, res) => {
  const cat = await db.query('SELECT name FROM categories WHERE id=?', [req.params.id]);
  if (!cat.length) return res.status(404).json({ error: 'Категория не найдена' });

  const used = await db.query('SELECT COUNT(*) c FROM products WHERE category_id=?', [req.params.id]);
  if (Number(used[0].c) > 0) {
    return res.status(409).json({
      error: `В категории есть товары (${used[0].c}). Сначала перенесите или удалите их.`
    });
  }

  // Защита от сирот: есть дочерние категории
  const kids = await db.query('SELECT COUNT(*) c FROM categories WHERE parent_id=?', [req.params.id]);
  if (Number(kids[0].c) > 0) {
    return res.status(409).json({
      error: `Есть дочерние категории (${kids[0].c}). Сначала удалите или перенесите их.`
    });
  }

  await db.query('DELETE FROM categories WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление категории', cat[0].name, req.ip);
  res.json({ ok: true });
});

module.exports = r;
