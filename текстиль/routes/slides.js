const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();
r.use(authenticate);

r.get('/', async (req, res) => {
  const rows = await db.query('SELECT * FROM slides ORDER BY sort_order ASC, id ASC');
  res.json(rows.map(s => ({ ...s, active: !!s.active })));
});

r.post('/', requirePermission('adminCanEditSlider'), async (req, res) => {
  const { title='', caption='', link='#catalog', image='', art='cottonField', active=1 } = req.body || {};
  const id = 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const m = await db.query('SELECT COALESCE(MAX(sort_order),0) m FROM slides');
  await db.query('INSERT INTO slides (id,title,caption,link,image,art,active,sort_order) VALUES (?,?,?,?,?,?,?,?)',
    [id, title, caption, link, image, art, active ? 1 : 0, Number(m[0].m) + 1]);
  await logAction(req.user, 'Создание слайда', title || id);
  res.json({ id });
});

r.put('/:id', requirePermission('adminCanEditSlider'), async (req, res) => {
  const { title='', caption='', link='#catalog', image='', art='cottonField', active=1 } = req.body || {};
  await db.query('UPDATE slides SET title=?,caption=?,link=?,image=?,art=?,active=? WHERE id=?',
    [title, caption, link, image, art, active ? 1 : 0, req.params.id]);
  await logAction(req.user, 'Редактирование слайда', title || req.params.id);
  res.json({ ok: true });
});

r.delete('/:id', requirePermission('adminCanEditSlider'), async (req, res) => {
  await db.query('DELETE FROM slides WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление слайда', req.params.id);
  res.json({ ok: true });
});

r.post('/reorder', requirePermission('adminCanEditSlider'), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  for (let i = 0; i < ids.length; i++) await db.query('UPDATE slides SET sort_order=? WHERE id=?', [i + 1, ids[i]]);
  await logAction(req.user, 'Порядок слайдов', `${ids.length} шт`);
  res.json({ ok: true });
});
module.exports = r;
