const express = require('express');
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();
r.use(authenticate);

r.get('/', requirePermission('media.manage'), async (req, res, next) => {
  try {
    const { q, page = 1, limit = 60 } = req.query;
    const p = Math.max(1, Number(page)); const lim = Math.min(200, Number(limit) || 60);
    const conds = []; const params = [];
    if (q) { conds.push('(original_name LIKE ? OR alt LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    const rows = await db.query(`SELECT * FROM media ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, lim, (p - 1) * lim]);
    res.json(rows);
  } catch (e) { next(e); }
});

r.patch('/:id', requirePermission('media.manage'), async (req, res, next) => {
  try {
    const { alt='' } = req.body || {};
    await db.query('UPDATE media SET alt=? WHERE id=?', [alt, req.params.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

r.delete('/:id', requirePermission('media.manage'), async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM media WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Не найден' });
    const m = rows[0];
    const url = m.url;
    const usedP = await db.query('SELECT COUNT(*) c FROM products WHERE image=? OR JSON_CONTAINS(COALESCE(gallery,"[]"), JSON_QUOTE(?))', [url, url]);
    const usedS = await db.query('SELECT COUNT(*) c FROM slides WHERE image=?', [url]);
    const usedG = await db.query('SELECT COUNT(*) c FROM settings WHERE setting_key IN ("general","tech") AND setting_value LIKE ?', [`%${url}%`]);
    const total = Number(usedP[0].c) + Number(usedS[0].c) + Number(usedG[0].c);
    if (total > 0) return res.status(409).json({ error: 'Файл используется на сайте' });

    try { fs.unlinkSync(path.join(__dirname, '..', 'frontend', 'uploads', m.filename)); } catch {}
    await db.query('DELETE FROM media WHERE id=?', [req.params.id]);
    await logAction(req.user, 'Удаление медиа', m.original_name || m.filename, req.ip);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = r;
