const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();

const SLOTS = ['topbar-bottom', 'header-bottom', 'footer-top'];
const PAGES = ['all', 'home', 'catalog', 'product', 'page'];
const WEIGHTS = ['400', '500', '600', '700'];
const SIZES = [12, 13, 14, 15];
const HEX = /^#[0-9a-fA-F]{3,6}$/;
const URL_RE = /^(\/|https?:\/\/|mailto:|tel:)/;

function validate(body) {
  const o = {};
  if ('title' in body) o.title = String(body.title || '').trim().slice(0, 255) || null;
  if ('text' in body) {
    o.text = String(body.text || '').trim();
    if (!o.text) throw Object.assign(new Error('Текст обязателен'), { status: 400 });
  }
  if ('right_text' in body) o.right_text = String(body.right_text || '').trim().slice(0, 500) || null;
  if ('slot' in body) {
    if (!SLOTS.includes(body.slot)) throw Object.assign(new Error('Неверное расположение'), { status: 400 });
    o.slot = body.slot;
  }
  if ('pages' in body) {
    if (!PAGES.includes(body.pages)) throw Object.assign(new Error('Неверная страница'), { status: 400 });
    o.pages = body.pages;
  }
  for (const [k, def] of [['bg_color', '#fff8e6'], ['text_color', '#6b4e00']]) {
    if (k in body) {
      if (body[k] && !HEX.test(body[k])) throw Object.assign(new Error('Неверный цвет'), { status: 400 });
      o[k] = body[k] || def;
    }
  }
  if ('border_color' in body) {
    if (body.border_color && !HEX.test(body.border_color)) throw Object.assign(new Error('Неверный цвет рамки'), { status: 400 });
    o.border_color = body.border_color || null;
  }
  if ('font_weight' in body) {
    if (!WEIGHTS.includes(String(body.font_weight))) throw Object.assign(new Error('Неверный шрифт'), { status: 400 });
    o.font_weight = String(body.font_weight);
  }
  if ('font_size' in body) {
    if (!SIZES.includes(Number(body.font_size))) throw Object.assign(new Error('Неверный размер'), { status: 400 });
    o.font_size = Number(body.font_size);
  }
  if ('link_text' in body) o.link_text = String(body.link_text || '').trim().slice(0, 255) || null;
  if ('link_url' in body) {
    const u = String(body.link_url || '').trim();
    if (u && !URL_RE.test(u)) throw Object.assign(new Error('Неверный URL'), { status: 400 });
    o.link_url = u || null;
  }
  if ('enabled' in body) o.enabled = body.enabled ? 1 : 0;
  if ('starts_at' in body) o.starts_at = body.starts_at || null;
  if ('ends_at' in body) o.ends_at = body.ends_at || null;
  return o;
}

r.post('/', authenticate, requirePermission('content.edit'), async (req, res) => {
  try {
    const d = validate(req.body || {});
    if (!d.text) return res.status(400).json({ error: 'Текст обязателен' });
    d.slot = d.slot || 'topbar-bottom';
    d.pages = d.pages || 'all';
    d.id = 'n_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const m = await db.query('SELECT COALESCE(MAX(sort_order),0) m FROM notices');
    d.sort_order = Number(m[0].m) + 1;
    const cols = Object.keys(d);
    await db.query(
      `INSERT INTO notices (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
      cols.map(c => d[c])
    );
    await logAction(req.user, 'Создание плашки', d.text.slice(0, 60), req.ip);
    res.json({ id: d.id });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

r.put('/:id', authenticate, requirePermission('content.edit'), async (req, res) => {
  try {
    const rows = await db.query('SELECT * FROM notices WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
    const d = validate(req.body || {});
    const cols = Object.keys(d);
    if (!cols.length) return res.status(400).json({ error: 'Нет полей' });
    await db.query(
      `UPDATE notices SET ${cols.map(c => c + '=?').join(', ')} WHERE id=?`,
      [...cols.map(c => d[c]), req.params.id]
    );
    await logAction(req.user, 'Изменение плашки', (d.text || rows[0].text).slice(0, 60), req.ip);
    res.json({ ok: true });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

r.delete('/:id', authenticate, requirePermission('content.edit'), async (req, res) => {
  try {
    const rows = await db.query('SELECT text FROM notices WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
    await db.query('DELETE FROM notices WHERE id=?', [req.params.id]);
    await logAction(req.user, 'Удаление плашки', rows[0].text.slice(0, 60), req.ip);
    res.json({ ok: true });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

r.post('/reorder', authenticate, requirePermission('content.edit'), async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    if (!ids.length) return res.status(400).json({ error: 'ids обязательны' });
    for (let i = 0; i < ids.length; i++) {
      await db.query('UPDATE notices SET sort_order=? WHERE id=?', [i + 1, ids[i]]);
    }
    await logAction(req.user, 'Порядок плашек', `${ids.length} шт`, req.ip);
    res.json({ ok: true });
  } catch (e) {
    console.error('reorder notices:', e);
    res.status(e.status || 500).json({ error: 'Не удалось изменить порядок' });
  }
});

module.exports = r;
