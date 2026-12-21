const db = require('../db');

// кэш настройки на 60 сек, чтобы не дёргать БД на каждый запрос
const CACHE_TTL = 60 * 1000;
const cache = { value: 10, loaded: 0 };

async function getConfiguredMax() {
  if (Date.now() - cache.loaded < CACHE_TTL) return cache.value;
  try {
    const rows = await db.query("SELECT setting_value FROM settings WHERE setting_key='tech'");
    if (rows.length) {
      const tech = JSON.parse(rows[0].setting_value || '{}');
      const n = Number(tech.rateLimitLoginAttempts);
      if (Number.isFinite(n) && n >= 1 && n <= 10000) cache.value = Math.floor(n);
    }
  } catch { /* БД недоступна — работаем с последним известным значением */ }
  cache.loaded = Date.now();
  return cache.value;
}

const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map(); // ip -> { count, resetAt }

// чистка просроченных записей, чтобы Map не рос бесконечно
setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of attempts) {
    if (rec.resetAt <= now) attempts.delete(ip);
  }
}, 10 * 60 * 1000).unref();

async function loginRateLimit(req, res, next) {
  try {
    const max = await getConfiguredMax();
    const key = req.ip || 'unknown';
    const now = Date.now();
    let rec = attempts.get(key);
    if (!rec || rec.resetAt <= now) {
      rec = { count: 0, resetAt: now + WINDOW_MS };
      attempts.set(key, rec);
    }
    if (rec.count > max) {
      const retrySec = Math.ceil((rec.resetAt - now) / 1000);
      res.setHeader('Retry-After', retrySec);
      return res.status(429).json({
        error: `Слишком много попыток входа. Повторите через ${Math.ceil(WINDOW_MS / 60000)} минут.`
      });
    }
    // успешный вход счётчик не двигает (как skipSuccessfulRequests раньше),
    // любая ошибка ответа (401, 400) инкрементирует счётчик
    res.on('finish', () => {
      if (res.statusCode >= 400) rec.count++;
    });
    next();
  } catch {
    next();
  }
}

module.exports = { loginRateLimit };
