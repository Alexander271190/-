require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const db = require('./db');
const { startCleanupScheduler } = require('./utils/cleanup');

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'frontend/uploads')));
app.use(express.static(path.join(__dirname, 'frontend')));

['auth','bootstrap','products','categories','slides','settings','users','orders','upload','log']
  .forEach(n => app.use('/api/' + n, require('./routes/' + n)));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'frontend/index.html'));
});
app.use((err, req, res, next) => {
  console.error('ERR', err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

(async () => {
  let ready = false;
  for (let i = 0; i < 90 && !ready; i++) {
    try {
      await db.query('SELECT 1');
      await require('./db/schema').initSchema();
      await require('./db/seed').seedInitialData();
      ready = true;
      console.log('[db] ready');
    } catch (e) {
      console.log(`[db] wait ${i + 1}/90: ${e.message}`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  startCleanupScheduler();
  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, () => console.log('[app] http://0.0.0.0:' + PORT));
})();
