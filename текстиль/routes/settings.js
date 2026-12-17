const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { getAllSettings, invalidateSettingsCache } = require('../utils/settings-cache');
const { logAction } = require('../utils/audit');
const r = express.Router();

const ADMIN_KEYS = ['content','delivery'];
const SUPER_KEYS = ['general','content','delivery','colors','visibility','slider','cardSettings','permissions','tech'];

r.get('/', authenticate, async (req, res) => res.json(await getAllSettings()));

r.put('/', authenticate, async (req, res) => {
  const body = req.body || {};
  const allowed = req.user.role === 'superadmin' ? SUPER_KEYS : ADMIN_KEYS;
  const keys = Object.keys(body).filter(k => allowed.includes(k));
  for (const k of keys) {
    await db.query('INSERT INTO settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)',
      [k, JSON.stringify(body[k])]);
  }
  invalidateSettingsCache();
  await logAction(req.user, 'Изменение настроек', keys.join(', '));
  res.json({ ok: true, updated: keys });
});
module.exports = r;
