const express = require('express');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { getAllSettings, invalidateSettingsCache } = require('../utils/settings-cache');
const { logAction } = require('../utils/audit');
const r = express.Router();

const SECTION_PERM = {
  general: 'settings.general',
  seo: 'settings.seo',
  tech: 'settings.tech',
  colors: 'settings.design',
  cardSettings: 'settings.design',
  visibility: 'settings.design',
  homeSections: 'settings.design',
  content: 'content.edit',
  delivery: 'delivery.edit',
  slider: 'slider.edit'
};

r.get('/', authenticate, async (req, res) => {
  const s = await getAllSettings();
  if (req.user.role === 'superadmin') return res.json(s);
  const tech = { ...(s.tech || {}) };
  delete tech.smtp;
  delete tech.telegram;
  return res.json({ ...s, tech });
});

r.put('/', authenticate, async (req, res) => {
  const body = req.body || {};
  const keys = Object.keys(body);
  const updated = [];
  for (const k of keys) {
    const perm = SECTION_PERM[k];
    if (!perm) continue;
    if (req.user.role !== 'superadmin') {
      if (!req.permissions || !req.permissions.has(perm)) {
        return res.status(403).json({ error: `Нет права на раздел ${k}` });
      }
    }
    await db.query(
      'INSERT INTO settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)',
      [k, JSON.stringify(body[k])]
    );
    updated.push(k);
  }
  invalidateSettingsCache();
  await logAction(req.user, 'Изменение настроек', updated.join(', '), req.ip);
  res.json({ ok: true, updated });
});

module.exports = r;
