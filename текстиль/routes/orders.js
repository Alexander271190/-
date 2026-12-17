const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();

r.post('/', async (req, res) => {
  const { company='', contact, delivery='', items } = req.body || {};
  if (!contact || !contact.trim()) return res.status(400).json({ error: 'Контакт обязателен' });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Корзина пуста' });
  const num = 'TT-' + Math.floor(1000 + Math.random() * 9000);
  let total = 0;
  for (const it of items) if (typeof it.price === 'number') total += it.price * (it.qty || 1);
  await db.query('INSERT INTO orders (order_num,company,contact,delivery,items,total) VALUES (?,?,?,?,?,?)',
    [num, company, contact, delivery, JSON.stringify(items), total]);
  res.json({ order_num: num });
});

r.get('/', authenticate, requireRole(['admin','superadmin']), async (req, res) => {
  const rows = await db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 500');
  res.json(rows.map(r => ({ ...r, items: JSON.parse(r.items || '[]') })));
});

r.delete('/:id', authenticate, requireRole(['superadmin']), async (req, res) => {
  await db.query('DELETE FROM orders WHERE id=?', [req.params.id]);
  await logAction(req.user, 'Удаление заявки', '#' + req.params.id);
  res.json({ ok: true });
});
module.exports = r;
