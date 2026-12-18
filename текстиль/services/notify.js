const db = require('../db');
const nodemailer = require('nodemailer');
const { getAllSettings } = require('../utils/settings-cache');

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

async function logNotify(channel, orderId, payload, status, error = null) {
  try {
    await db.query(
      'INSERT INTO notifications (channel,order_id,payload,status,error) VALUES (?,?,?,?,?)',
      [channel, orderId, JSON.stringify(payload), status, error]
    );
  } catch (e) { console.error('notify-log', e.message); }
}

async function sendEmail(order, cfg) {
  if (!cfg.host || !cfg.to) return { skipped: true };
  const tr = nodemailer.createTransport({
    host: cfg.host, port: Number(cfg.port) || 587, secure: Number(cfg.port) === 465,
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined
  });
  const html = `<h2>Новая заявка ${esc(order.order_num)}</h2>
    <p><b>Контакт:</b> ${esc(order.contact)}<br/>
    <b>Телефон:</b> ${esc(order.phone || '—')}<br/>
    <b>Email:</b> ${esc(order.email || '—')}<br/>
    <b>Организация:</b> ${esc(order.company || '—')}<br/>
    <b>Доставка:</b> ${esc(order.delivery || '—')}</p>
    <p><b>Позиции:</b></p>
    <ul>${(order.items || []).map(i =>
      `<li>${esc(i.title)} × ${esc(i.qty)} (${i.price != null ? esc(i.price) + ' ₽' : 'по запросу'})</li>`).join('')}</ul>
    <p><b>Итого:</b> ${esc(order.total)} ₽</p>`;
  await tr.sendMail({
    from: cfg.from || cfg.user, to: cfg.to,
    subject: `Заявка ${order.order_num}`, html
  });
  return { ok: true };
}

async function sendTelegram(order, cfg) {
  if (!cfg.token || !cfg.chatId) return { skipped: true };
  const text = `🛒 Заявка ${order.order_num}\n${order.contact}${order.phone ? ' / ' + order.phone : ''}\n` +
    `Позиций: ${order.items.length}, сумма: ${order.total} ₽`;
  const url = `https://api.telegram.org/bot${cfg.token}/sendMessage`;
  const r = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: cfg.chatId, text })
  });
  const d = await r.json();
  if (!d.ok) throw new Error(d.description || 'telegram error');
  return { ok: true };
}

async function notifyNewOrder(order) {
  const s = await getAllSettings();
  const cfg = s.tech || {};

  let emailRes;
  try {
    emailRes = await sendEmail(order, cfg.smtp || {});
    await logNotify('email', order.id, order, emailRes.skipped ? 'skipped' : 'sent');
  } catch (e) {
    await logNotify('email', order.id, order, 'error', e.message);
  }

  let tgRes;
  try {
    tgRes = await sendTelegram(order, cfg.telegram || {});
    await logNotify('telegram', order.id, order, tgRes.skipped ? 'skipped' : 'sent');
  } catch (e) {
    await logNotify('telegram', order.id, order, 'error', e.message);
  }

  return { email: emailRes, telegram: tgRes };
}

async function testSmtp(cfg) {
  await sendEmail({ order_num: 'TEST', contact: 'test', items: [], total: 0 }, cfg);
  return true;
}
async function testTelegram(cfg) {
  await sendTelegram({ order_num: 'TEST', contact: 'test', items: [], total: 0 }, cfg);
  return true;
}

module.exports = { notifyNewOrder, testSmtp, testTelegram };
