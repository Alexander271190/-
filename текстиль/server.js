require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const db = require('./db');
const { startCleanupScheduler } = require('./utils/cleanup');
const { injectMeta } = require('./utils/seoHtml');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

const UPLOAD_DIR = path.join(__dirname, 'frontend/uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/vendor/quill', express.static(path.join(__dirname, 'node_modules', 'quill', 'dist')));

// Главная: SSR-мета из настроек. Объявлена ДО express.static — иначе static перехватит / и отдаст index.html как есть
app.get('/', async (req, res, next) => {
  try {
    const rows = await db.query("SELECT setting_value FROM settings WHERE setting_key='tech'");
    const t = JSON.parse(rows[0]?.setting_value || '{}');
    return renderWithMeta(res, 200, {
      title: t.siteTitle || 'ТехТекстиль',
      description: t.metaDescription || '',
      canonical: `${process.env.APP_URL || ''}/`
    });
  } catch (e) { next(); }
});

app.use(express.static(path.join(__dirname, 'frontend')));

['auth','bootstrap','products','categories','slides','settings','users','orders',
 'upload','log','roles','media','pages','backup','notices']
  .forEach(n => app.use('/api/' + n, require('./routes/' + n)));

// seo — отдельно, на корень: /robots.txt и /sitemap.xml
app.use(require('./routes/seo'));

app.get('/api/health', async (req, res) => {
  try { await db.query('SELECT 1'); res.json({ status:'ok', db:'ok', uptime: process.uptime(), version:'2.0' }); }
  catch (e) { res.status(500).json({ status:'error', db:'fail', error: e.message }); }
});

const INDEX_HTML = fs.readFileSync(path.join(__dirname, 'frontend', 'index.html'), 'utf8');
const renderWithMeta = (res, status, meta) => res.status(status).type('html').send(injectMeta(INDEX_HTML, meta));

app.get('/tovar/:slug', async (req, res, next) => {
  try {
    const rows = await db.query("SELECT * FROM products WHERE slug=? AND status='published'", [req.params.slug]);
    if (!rows.length) return renderWithMeta(res, 404, { title: 'Товар не найден | ТехТекстиль' });
    const p = rows[0];
    return renderWithMeta(res, 200, {
      title: p.seo_title || `${p.title} — купить оптом | ТехТекстиль`,
      description: p.seo_description || (p.description || '').slice(0, 160),
      canonical: `${process.env.APP_URL || ''}/tovar/${p.slug}`,
      jsonLd: {
        '@context':'https://schema.org','@type':'Product',
        name: p.title, description: p.description || '',
        offers: { '@type':'Offer', priceCurrency:'RUB', price: p.price != null ? String(p.price) : undefined, availability: p.in_stock ? 'InStock' : 'PreOrder' }
      }
    });
  } catch (e) { next(e); }
});

app.get('/katalog/:slug', async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM categories WHERE slug=?', [req.params.slug]);
    const c = rows[0];
    if (!c) return renderWithMeta(res, 404, { title: 'Категория не найдена | ТехТекстиль' });
    return renderWithMeta(res, 200, {
      title: c.seo_title || `${c.name} — купить оптом | ТехТекстиль`,
      description: c.seo_description || '',
      canonical: `${process.env.APP_URL || ''}/katalog/${c.slug}`
    });
  } catch (e) { next(e); }
});

app.get('/p/:slug', async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM pages WHERE slug=? AND active=1', [req.params.slug]);
    const pg = rows[0];
    if (!pg) return renderWithMeta(res, 404, { title: 'Страница не найдена | ТехТекстиль' });
    return renderWithMeta(res, 200, {
      title: pg.seo_title || pg.title || 'Страница | ТехТекстиль',
      description: pg.seo_description || '',
      canonical: `${process.env.APP_URL || ''}/p/${pg.slug}`
    });
  } catch (e) { next(e); }
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  renderWithMeta(res, 200, {});
});

app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Файл слишком большой' });
  console.error('ERR', err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

(async () => {
  let ready = false;
  for (let i = 0; i < 90 && !ready; i++) {
    try {
      await db.query('SELECT 1');
      await require('./db/schema').initSchema();
      await require('./db/schema').migrate();
      await require('./db/seed').seedInitialData();
      await require('./middleware/rbac').ensurePermissionsSeeded();
      ready = true;
      console.log('[db] ready');
    } catch (e) {
      console.log(`[db] wait ${i + 1}/90: ${e.message}`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  startCleanupScheduler();
  const PORT = Number(process.env.PORT || 3000);
  const srv = app.listen(PORT, () => console.log('[app] http://0.0.0.0:' + PORT));

 const shutdown = () => {
  console.log('[app] SIGTERM, closing...');
  srv.close(async () => {
    try { await db.pool.end(); } catch {}
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000);
};
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
})();
