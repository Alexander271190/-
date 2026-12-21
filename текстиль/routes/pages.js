const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { slugify, uniqueSlug } = require('../utils/slug');
const { logAction } = require('../utils/audit');
const r = express.Router();
const sanitize = require('../utils/sanitizeHtml');

// Слаги, которые нельзя занимать страницами — они заняты системой
const RESERVED = ['api', 'admin', 'uploads', 'assets', 'tovar', 'katalog', 'p', 'cart', 'order'];

function checkReserved(slug) {
  if (RESERVED.includes(slug)) {
    throw Object.assign(new Error('Этот адрес зарезервирован системой'), { status: 400 });
  }
}

// Публичное чтение активной страницы (для SPA-роутера). Алиас /public/:slug + /:slug.
const _publicGet = async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM pages WHERE slug=? AND active=1', [req.params.slug]);
    if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
    res.json(rows[0]);
  } catch (e) { next(e); }
};
r.get('/public/:slug', _publicGet);
r.get('/:slug', _publicGet);

// GET / — список для админки
r.get('/', authenticate, requirePermission('pages.edit'), async (req, res, next) => {
  try {
    res.json(await db.query('SELECT * FROM pages ORDER BY sort_order ASC, title ASC'));
  } catch (e) { next(e); }
});

r.post('/', authenticate, requirePermission('pages.edit'), async (req, res, next) => {
  try {
    const { title, content='', slug, seo_title='', seo_description='', active=true, sort_order=0 } = req.body || {};
    if (!title || !String(title).trim()) return res.status(400).json({ error: 'Заголовок обязателен' });
    const s = await uniqueSlug('pages', slug || title);
    checkReserved(s);
    const cleanContent = sanitize(content);
    const id = 'pg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    await db.query(
      'INSERT INTO pages (id,slug,title,content,seo_title,seo_description,active,sort_order) VALUES (?,?,?,?,?,?,?,?)',
      [id, s, title, cleanContent, seo_title, seo_description, active ? 1 : 0, Number(sort_order) || 0]
    );
    await logAction(req.user, 'Создание страницы', title, req.ip);
    res.json({ id, slug: s });
  } catch (e) { next(e); }
});

r.put('/:id', authenticate, requirePermission('pages.edit'), async (req, res, next) => {
  try {
    const { title, content, slug, seo_title, seo_description, active, sort_order } = req.body || {};
    const rows = await db.query('SELECT * FROM pages WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
    const p = rows[0];
    let newSlug = p.slug;
    if (slug && slug !== p.slug) {
      const u = await uniqueSlug('pages', slug, p.id);
      checkReserved(u);
      newSlug = u;
    }
    const cleanContent = content === undefined ? p.content : sanitize(content);
    await db.query(
      'UPDATE pages SET title=?, content=?, slug=?, seo_title=?, seo_description=?, active=?, sort_order=? WHERE id=?',
      [title ?? p.title, cleanContent, newSlug, seo_title ?? p.seo_title,
       seo_description ?? p.seo_description,
       active === undefined ? p.active : (active ? 1 : 0),
       sort_order ?? p.sort_order, p.id]
    );
    await logAction(req.user, 'Редактирование страницы', title || p.title, req.ip);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

r.delete('/:id', authenticate, requirePermission('pages.edit'), async (req, res, next) => {
  try {
    const rows = await db.query('SELECT id, title FROM pages WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
    await db.query('DELETE FROM pages WHERE id=?', [req.params.id]);
    await logAction(req.user, 'Удаление страницы', rows[0].title || '#' + req.params.id, req.ip);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = r;
