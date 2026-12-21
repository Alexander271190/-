const express = require('express');
const db = require('../db');
const rateLimit = require('express-rate-limit');
const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, max: 20,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Слишком много заявок. Повторите через 10 минут.' }
});

const { authenticate, requireRole, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { notifyNewOrder } = require('../services/notify');
const r = express.Router();

// Безопасный парсинг корзины: битый JSON в заявке не должен ронять список или просмотр
function safeItems(row) {
  try { return JSON.parse(row.items || '[]'); } catch { return []; }
}

// POST / — публичное оформление заявки (без authenticate — намеренно)
r.post('/', orderLimiter, async (req, res) => {
  const { company='', contact, phone='', email='', delivery='', items } = req.body || {};
  if (!contact || !contact.trim()) return res.status(400).json({ error: 'Контакт обязателен' });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Корзина пуста' });

  // Корзина отключена настройкой — отвергаем и на бэкенде, а не только на фронте
  const tRow = await db.query('SELECT setting_value FROM settings WHERE setting_key=?', ['tech']);
  let ordersEnabled = true;
  try { ordersEnabled = JSON.parse(tRow[0]?.setting_value || '{}').ordersEnabled !== false; } catch {}
  if (!ordersEnabled) return res.status(403).json({ error: 'Приём онлайн-заявок отключён. Позвоните нам.' });

  // Пересчёт по БД — не доверяем клиенту
  const ids = items.map(i => i.id).filter(Boolean);
  const rows = ids.length ? await db.query(
    `SELECT id,title,price,unit FROM products WHERE id IN (${ids.map(() => '?').join(',')})`, ids
  ) : [];
  const byId = Object.fromEntries(rows.map(p => [p.id, p]));
  const safeItemsArr = [];
  let total = 0;
  for (const it of items) {
    const p = byId[it.id];
    if (!p) continue;
    const qty = Math.max(1, Number(it.qty) || 1);
    const price = p.price == null ? null : Number(p.price);
    if (price !== null) total += price * qty;
    safeItemsArr.push({ id: p.id, title: p.title, unit: p.unit, qty, price });
  }
  if (!safeItemsArr.length) return res.status(400).json({ error: 'Все позиции не найдены' });

  const num = 'TT-' + Date.now().toString(36).toUpperCase();
  const ins = await db.query(
    'INSERT INTO orders (order_num,company,contact,phone,email,delivery,items,total,status) VALUES (?,?,?,?,?,?,?,?,?)',
    [num, company, contact, phone, email, delivery, JSON.stringify(safeItemsArr), total, 'new']
  );
  notifyNewOrder({ id: ins.insertId, order_num: num, company, contact, phone, email, delivery, items: safeItemsArr, total })
    .catch(e => console.error('notify', e.message));
  res.json({ order_num: num });
});

// GET / — список для админки с фильтрами
r.get('/', authenticate, requirePermission('orders.view'), async (req, res) => {
  const { status, q, from, to, page = 1, limit = 50 } = req.query;
  const p = Math.max(1, Number(page)); const lim = Math.min(200, Number(limit) || 50);
  const conds = []; const params = [];
  if (status) { conds.push('status=?'); params.push(status); }
  if (q) { conds.push('(order_num LIKE ? OR contact LIKE ? OR company LIKE ?)'); params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
  if (from) { conds.push('created_at >= ?'); params.push(from); }
  if (to)   { conds.push('created_at <= ?'); params.push(to); }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const rows = await db.query(`SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, lim, (p - 1) * lim]);
  res.json(rows.map(row => ({ ...row, items: safeItems(row) })));
});

// ВАЖНО: /export.csv объявлен ДО /:id — иначе Express съест его как :id
r.get('/export.csv', authenticate, requirePermission('orders.export'), async (req, res) => {
  const rows = await db.query('SELECT * FROM orders ORDER BY created_at DESC');
  const header = ['id','order_num','created_at','status','company','contact','phone','email','delivery','total','items'];
  const lines = [header.join(';')];
  for (const row of rows) {
    lines.push(header.map(k => `"${String(row[k] ?? '').replace(/"/g,'""')}"`).join(';'));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="orders-export.csv"');
  res.send('\uFEFF' + lines.join('\n'));
});

// GET /:id — одна заявка
r.get('/:id', authenticate, requirePermission('orders.view'), async (req, res) => {
  const rows = await db.query('SELECT * FROM orders WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не найдена' });
  res.json({ ...rows[0], items: safeItems(rows[0]) });
});

r.patch('/:id/status', authenticate, requirePermission('orders.edit'), async (req, res) => {
  const { status } = req.body || {};
  const allowed = ['new','processing','invoice','shipped','cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Недопустимый статус' });
  const ex = await db.query('SELECT 1 FROM orders WHERE id=?', [req.params.id]);
  if (!ex.length) return res.status(404).json({ error: 'Заявка не найдена' });
  await db.query('UPDATE orders SET status=?, manager_id=? WHERE id=?', [status, req.user.id, req.params.id]);
  await logAction(req.user, 'Статус заявки', `#${req.params.id}: ${status}`, req.ip);
  res.json({ ok: true });
});

r.patch('/:id/comment', authenticate, requirePermission('orders.edit'), async (req, res) => {
  const { comment='' } = req.body || {};
  const ex = await db.query('SELECT 1 FROM orders WHERE id=?', [req.params.id]);
  if (!ex.length) return res.status(404).json({ error: 'Заявка не найдена' });
  await db.query('UPDATE orders SET admin_comment=?, manager_id=? WHERE id=?', [comment, req.user.id, req.params.id]);
  await logAction(req.user, 'Комментарий к заявке', `#${req.params.id}`, req.ip);
  res.json({ ok: true });
});


r.delete('/:id', authenticate, requireRole(['superadmin']), async (req, res) => {
  await db.query('DELETE FROM orders WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление заявки', '#' + req.params.id, req.ip);
  res.json({ ok: true });
});

module.exports = r;
