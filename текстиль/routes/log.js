const express = require('express');
const db = require('../db');
const { authenticate, requirePermission, requireRole } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const r = express.Router();
r.use(authenticate);

// Просмотр журнала — по праву audit.view (админ и суперадмин по seed)
r.get('/', requirePermission('audit.view'), async (req, res, next) => {
  try {
    const { user_id, action, from, to, q, limit = 200, page = 1 } = req.query;
    const lim = Math.max(1, Math.min(500, Number(limit) || 200));
    const off = (Math.max(1, Number(page) || 1) - 1) * lim;
    const conds = []; const params = [];
    if (user_id) { conds.push('user_id=?'); params.push(user_id); }
    if (action)  { conds.push('action LIKE ?'); params.push(`%${action}%`); }
    if (from)    { conds.push('created_at >= ?'); params.push(from); }
    if (to)      { conds.push('created_at <= ?'); params.push(to); }
    if (q)       { conds.push('(action LIKE ? OR details LIKE ? OR user_name LIKE ?)'); params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    res.json(await db.query(`SELECT * FROM audit_log ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, lim, off]));
  } catch (e) { next(e); }
});

// Очистка журнала — только суперадмин.
// Порядок важен: сначала запись в журнал, потом DELETE — иначе запись об очистке удалится вместе с журналом.
r.delete('/', requireRole(['superadmin']), async (req, res, next) => {
  try {
    const [{ c }] = await db.query('SELECT COUNT(*) c FROM audit_log');
    await logAction(req.user, 'Очистка журнала аудита', `${c} записей удалено`, req.ip);
    await db.query('DELETE FROM audit_log');
    res.json({ ok: true, deleted: c });
  } catch (e) { next(e); }
});

module.exports = r;
