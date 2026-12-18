const db = require('../db');
async function logAction(user, action, details = '', ip = null) {
  try {
    await db.query(
      'INSERT INTO audit_log (user_id,user_name,action,details,ip) VALUES (?,?,?,?,?)',
      [user?.id || null, user ? `${user.name} (${user.login})` : 'system',
       action, String(details).slice(0, 2000), ip]
    );
  } catch (e) { console.error('audit err', e.message); }
}
module.exports = { logAction };
