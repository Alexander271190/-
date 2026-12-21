const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();
r.use(authenticate);

const SLIDER_PERM = 'slider.edit';

// GET / — список для админки (все слайды, включая скрытые)
r.get('/', async (req, res) => {
  const rows = await db.query('SELECT * FROM slides ORDER BY sort_order ASC, id ASC');
  res.json(rows.map(s => ({
    ...s,
    active: !!s.active,
    start_at: s.start_at || null,
    end_at: s.end_at || null
  })));
});

r.post('/', requirePermission(SLIDER_PERM), async (req, res) => {
  const body = req.body || {};
  const { title='', caption='', link='#catalog', image='', art='cottonField', active=1 } = body;
  const id = 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const m = await db.query('SELECT COALESCE(MAX(sort_order),0) m FROM slides');
  await db.query(
    `INSERT INTO slides
       (id,title,caption,link,image,art,active,sort_order,
        badge,cta1_text,cta1_link,cta2_text,cta2_action,image_alt,start_at,end_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, title, caption, link, image, art, active ? 1 : 0, Number(m[0].m) + 1,
     body.badge || '', body.cta1_text || '', body.cta1_link || '',
     body.cta2_text || '', body.cta2_action || '', body.image_alt || '',
     body.start_at || null, body.end_at || null]
  );
  await logAction(req.user, 'Создание слайда', title || id, req.ip);
  res.json({ id });
});

r.put('/:id', requirePermission(SLIDER_PERM), async (req, res) => {
  const rows = await db.query('SELECT * FROM slides WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Слайд не найден' });
  const s = rows[0];
  const body = req.body || {};
  await db.query(
    `UPDATE slides SET title=?,caption=?,link=?,image=?,art=?,active=?,
        badge=?,cta1_text=?,cta1_link=?,cta2_text=?,cta2_action=?,image_alt=?,start_at=?,end_at=?
      WHERE id=?`,
    [
      body.title ?? s.title,
      body.caption ?? s.caption,
      body.link ?? s.link,
      body.image ?? s.image,
      body.art ?? s.art,
      body.active === undefined ? s.active : (body.active ? 1 : 0),
      body.badge ?? s.badge,
      body.cta1_text ?? s.cta1_text,
      body.cta1_link ?? s.cta1_link,
      body.cta2_text ?? s.cta2_text,
      body.cta2_action ?? s.cta2_action,
      body.image_alt ?? s.image_alt,
      body.start_at ?? s.start_at,
      body.end_at ?? s.end_at,
      req.params.id
    ]
  );
  await logAction(req.user, 'Редактирование слайда', body.title || s.title, req.ip);
  res.json({ ok: true });
});

r.delete('/:id', requirePermission(SLIDER_PERM), async (req, res) => {
  await db.query('DELETE FROM slides WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление слайда', req.params.id, req.ip);
  res.json({ ok: true });
});

r.post('/reorder', requirePermission(SLIDER_PERM), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  if (!ids.length) return res.status(400).json({ error: 'ids обязательны' });
  for (let i = 0; i < ids.length; i++) {
    await db.query('UPDATE slides SET sort_order=? WHERE id=?', [i + 1, ids[i]]);
  }
  await logAction(req.user, 'Порядок слайдов', `${ids.length} шт`, req.ip);
  res.json({ ok: true });
});

module.exports = r;
