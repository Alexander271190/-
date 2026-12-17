const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const r = express.Router();
r.use(authenticate, requireRole(['superadmin']));

r.get('/', async (req, res) => {
  const lim = Math.max(1, Math.min(500, Number(req.query.limit) || 200));
  res.json(await db.query('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?', [lim]));
});
r.delete('/', async (req, res) => { await db.query('DELETE FROM audit_log'); res.json({ ok: true }); });
module.exports = r;
