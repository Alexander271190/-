const express = require('express');
const db = require('../db');
const { getAllSettings } = require('../utils/settings-cache');
const r = express.Router();
const sp = s => {
  if (Array.isArray(s)) return s;
  if (s && typeof s === 'object') return s;
  try { return JSON.parse(s || '[]'); } catch { return []; }
};

r.get('/', async (req, res) => {
  const [settings, cats, prods, slides] = await Promise.all([
    getAllSettings(),
    db.query('SELECT * FROM categories ORDER BY sort_order ASC, name ASC'),
    db.query('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC'),
    db.query('SELECT * FROM slides ORDER BY sort_order ASC, id ASC')
  ]);
  res.json({
    settings, categories: cats,
    products: prods.map(p => ({ ...p, specs: sp(p.specs), price: p.price == null ? null : Number(p.price), in_stock: !!p.in_stock, recommended: !!p.recommended })),
    slides: slides.map(s => ({ ...s, active: !!s.active }))
  });
});
module.exports = r;
