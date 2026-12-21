const express = require('express');
const db = require('../db');
const { getAllSettings } = require('../utils/settings-cache');
const r = express.Router();
const { authenticate } = require('../middleware/auth');

const sp = s => {
  if (Array.isArray(s)) return s;
  if (s && typeof s === 'object') return s;
  try { return JSON.parse(s || '[]'); } catch { return []; }
};

// --- Админский bootstrap (полные настройки, все сущности) ---
r.get('/', authenticate, async (req, res) => {
  const [settings, cats, prods, slides, pages, notices] = await Promise.all([
    getAllSettings(),
    db.query('SELECT * FROM categories ORDER BY sort_order ASC, name ASC'),
    db.query('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC'),
    db.query('SELECT * FROM slides ORDER BY sort_order ASC, id ASC'),
    db.query('SELECT * FROM pages ORDER BY sort_order ASC, title ASC'),
    db.query('SELECT * FROM notices ORDER BY sort_order ASC, id ASC')
  ]);


  // Отсечь секреты для не-суперадмина
  let outSettings = settings;
  if (req.user.role !== 'superadmin') {
    const tech = { ...(settings.tech || {}) };
    delete tech.smtp;
    delete tech.telegram;
    outSettings = { ...settings, tech };
  }

  res.json({
    settings: outSettings,
    categories: cats,
    products: prods.map(p => ({
      ...p,
      specs: sp(p.specs),
      gallery: sp(p.gallery),
      price: p.price == null ? null : Number(p.price),
      in_stock: !!p.in_stock,
      recommended: !!p.recommended
    })),
    slides: slides.map(s => ({ ...s, active: !!s.active })),
    pages,
    notices
  });
});


// --- Публичный bootstrap (витрина) ---
r.get('/public', async (req, res) => {
  const s = await getAllSettings();

  // Убираем секреты из tech
  const pubTech = { ...(s.tech || {}) };
  delete pubTech.smtp;
  delete pubTech.telegram;
  delete pubTech.rateLimitLoginAttempts;
  delete pubTech.maintenanceWhitelistIPs;

  const pubSettings = {
    general: s.general,
    content: s.content,
    delivery: s.delivery,
    colors: s.colors,
    visibility: s.visibility,
    slider: s.slider,
    cardSettings: s.cardSettings,
    homeSections: s.homeSections,
    tech: pubTech
  };

  const [cats, prods, slides, pages, notices] = await Promise.all([
    db.query('SELECT * FROM categories WHERE enabled=1 ORDER BY sort_order ASC, name ASC'),
    db.query("SELECT * FROM products WHERE status='published' ORDER BY sort_order ASC, created_at ASC"),
    db.query(`SELECT * FROM slides WHERE active=1
      AND (start_at IS NULL OR start_at <= NOW())
      AND (end_at   IS NULL OR end_at   >= NOW())
      ORDER BY sort_order ASC, id ASC`),
    db.query('SELECT id,slug,title,sort_order FROM pages WHERE active=1 ORDER BY sort_order ASC'),
    db.query(`SELECT * FROM notices WHERE enabled=1
      AND (starts_at IS NULL OR starts_at <= NOW())
      AND (ends_at   IS NULL OR ends_at   >= NOW())
      ORDER BY sort_order ASC, id ASC`)
  ]);


  res.json({
    settings: pubSettings,
    categories: cats,
    products: prods.map(p => ({
      ...p,
      specs: sp(p.specs),
      gallery: sp(p.gallery),
      price: p.price == null ? null : Number(p.price),
      in_stock: !!p.in_stock,
      recommended: !!p.recommended
    })),
    slides: slides.map(sl => ({ ...sl, active: !!sl.active })),
    pages,
    notices
  });
});

module.exports = r;
