const express = require('express');
const db = require('../db');
const { withTransaction } = require('../utils/db-helper');
const { authenticate, requirePermission } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { invalidateSettingsCache } = require('../utils/settings-cache');
const r = express.Router();
r.use(authenticate, requirePermission('backup.manage'));

const CONTENT_TABLES = ['categories', 'products', 'slides', 'pages'];
const SAFE_COL = /^[a-z_][a-z0-9_]*$/i; // имена колонок из файла бэкапа — проверяем

r.get('/export', async (req, res, next) => {
  try {
    const tables = ['categories','products','slides','settings','pages','orders','roles','permissions','role_permissions','users'];
    const out = {};
    for (const t of tables) {
      const rows = await db.query(`SELECT * FROM ${t}`);
      if (t === 'users') rows.forEach(u => delete u.password_hash);
      out[t] = rows;
    }
    res.json(out);
  } catch (e) { next(e); }
});

r.post('/import', async (req, res, next) => {
  try {
    const data = req.body || {};
    if (!data.settings) return res.status(400).json({ error: 'Формат неверный' });

    const imported = [];
    await withTransaction(async (conn) => {
      for (const t of CONTENT_TABLES) {
        const rows = data[t];
        if (!Array.isArray(rows) || !rows.length) continue;
        for (const row of rows) {
       // 6.5 — защита от slug-конфликта в products
        if (t === 'products' && row.slug) {
         const [dup] = await conn.query(
          'SELECT id FROM products WHERE slug=? AND id<>?',
           [row.slug, row.id]
          );
         if (dup.length) {
          console.warn('[import] slug conflict, skip:', row.id, row.slug);
          continue;
        }
      }
          const cols = Object.keys(row).filter(c => SAFE_COL.test(c));
          if (!cols.length) continue;
          const placeholders = cols.map(() => '?').join(',');
          const updates = cols.map(c => `\`${c}\`=VALUES(\`${c}\`)`).join(',');
          await conn.query(
            `INSERT INTO ${t} (${cols.map(c => `\`${c}\``).join(',')}) VALUES (${placeholders})
             ON DUPLICATE KEY UPDATE ${updates}`,
            cols.map(c => row[c])
          );
        }
        imported.push(t);
      }
      for (const [k, v] of Object.entries(data.settings || {})) {
        await conn.query(
          'INSERT INTO settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)',
          [k, JSON.stringify(v)]
        );
      }
      imported.push('settings');
    });

    invalidateSettingsCache();
    await logAction(req.user, 'Импорт бэкапа', imported.join(','), req.ip);
    res.json({ ok: true, imported });
  } catch (e) { next(e); }
});

module.exports = r;
