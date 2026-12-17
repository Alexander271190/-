const db = require('../db');
function startCleanupScheduler() {
  const days = Number(process.env.AUDIT_LOG_RETENTION_DAYS || 90);
  const run = async () => {
    try {
      const r = await db.query('DELETE FROM audit_log WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)', [days]);
      console.log(`[cleanup] removed ${r.affectedRows} rows`);
    } catch (e) { console.error('cleanup', e.message); }
  };
  setTimeout(run, 60_000);
  setInterval(run, 24 * 3600 * 1000);
}
module.exports = { startCleanupScheduler };
