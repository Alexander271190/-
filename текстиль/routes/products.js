const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { withTransaction } = require('../utils/db-helper');
const r = express.Router();
r.use(authenticate);

const sp = s => {
  if (Array.isArray(s)) return s;
  if (s && typeof s === 'object') return s;
  try { return JSON.parse(s || '[]'); } catch { return []; }
};

const F = ['title','category_id','price','unit','roll','density','width','badge','description','image','art','in_stock','recommended','sort_order'];
function pick(b) {
  const o = {};
  for (const k of F) if (k in b) o[k] = b[k];
  if (Array.isArray(b.specs)) o.specs = JSON.stringify(b.specs);
  else if (typeof b.specs === 'string') o.specs = JSON.stringify(b.specs.split(',').map(x => x.trim()).filter(Boolean));
  return o;
}

r.get('/', async (req, res) => {
  const rows = await db.query('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC');
  res.json(rows.map(p => ({ ...p, specs: sp(p.specs), price: p.price == null ? null : Number(p.price), in_stock: !!p.in_stock, recommended: !!p.recommended })));
});

r.post('/', requirePermission('adminCanAddProducts'), async (req, res) => {
  const d = pick(req.body || {});
  if (!d.title) return res.status(400).json({ error: 'Название обязательно' });
  d.id = 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  if (!d.art) d.art = 'whiteFold';
  const m = await db.query('SELECT COALESCE(MAX(sort_order),0) m FROM products');
  d.sort_order = d.sort_order ?? (Number(m[0].m) + 1);
  const cols = Object.keys(d);
  await db.query(`INSERT INTO products (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, cols.map(c => d[c]));
  await logAction(req.user, 'Создание товара', d.title);
  res.json({ id: d.id });
});

r.put('/:id', requirePermission('adminCanEditProducts'), async (req, res) => {
  const d = pick(req.body || {});
  const cols = Object.keys(d);
  if (!cols.length) return res.status(400).json({ error: 'Нет полей' });
  await db.query(`UPDATE products SET ${cols.map(c => c + '=?').join(', ')} WHERE id=?`, [...cols.map(c => d[c]), req.params.id]);
  await logAction(req.user, 'Редактирование товара', d.title || req.params.id);
  res.json({ ok: true });
});

r.delete('/:id', requirePermission('adminCanDeleteProducts'), async (req, res) => {
  const rows = await db.query('SELECT title FROM products WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Товар не найден' });
  await db.query('DELETE FROM products WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление товара', rows[0].title);
  res.json({ ok: true });
});

r.post('/reorder', requirePermission('adminCanReorderProducts'), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  await withTransaction(async c => {
    for (let i = 0; i < ids.length; i++) await c.query('UPDATE products SET sort_order=? WHERE id=?', [i + 1, ids[i]]);
  });
  await logAction(req.user, 'Порядок товаров', `${ids.length} позиций`);
  res.json({ ok: true });
});

r.patch('/:id/recommended', requirePermission('adminCanEditProducts'), async (req, res) => {
  const rows = await db.query('SELECT recommended, title FROM products WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Товар не найден' });
  const v = rows[0].recommended ? 0 : 1;
  await db.query('UPDATE products SET recommended=? WHERE id=?', [v, req.params.id]);
  await logAction(req.user, 'Рекомендация', rows[0].title);
  res.json({ recommended: !!v });
});

module.exports = r;
