const db = require('../db');
let cache = { v: null, ts: 0 };
async function getAllSettings() {
  if (cache.v && Date.now() - cache.ts < 60_000) return cache.v;
  const rows = await db.query('SELECT setting_key, setting_value FROM settings');
  const out = {};
  for (const r of rows) {
    try { out[r.setting_key] = JSON.parse(r.setting_value); } catch { out[r.setting_key] = r.setting_value; }
  }
  cache = { v: out, ts: Date.now() };
  return out;
}
function invalidateSettingsCache() { cache = { v: null, ts: 0 }; }
module.exports = { getAllSettings, invalidateSettingsCache };
