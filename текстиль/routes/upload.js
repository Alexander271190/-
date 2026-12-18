const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('../db');
const { authenticate, requirePermission } = require('../middleware/auth');
const { process: processImage } = require('../services/image');
const { getAllSettings } = require('../utils/settings-cache');
const r = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', 'frontend', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * 1024 * 1024 } });

r.post('/', authenticate, requirePermission('media.upload'),
  upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });

      const s = await getAllSettings();
      const maxMb = Number(s.tech?.uploadMaxMb) || 15;
      if (req.file.size > maxMb * 1024 * 1024) {
        return res.status(413).json({ error: `Файл больше ${maxMb} МБ` });
      }

      let out;
      try {
        out = await processImage(req.file.buffer);
      } catch (e) {
        // битое изображение или чужой файл под видом картинки
        return res.status(e.status || 400).json({ error: 'Файл не является корректным изображением' });
      }

      const filename = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + out.ext;
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), out.buffer);

      const url = '/uploads/' + filename;
      const id = 'md_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      try {
        await db.query(
          'INSERT INTO media (id,filename,url,original_name,mime,size,width,height,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)',
          [id, filename, url, req.file.originalname || '', out.mime, out.buffer.length, out.width, out.height, req.user.id]
        );
      } catch (e) { console.error('media insert', e.message); }

      res.json({ url, mediaId: id, width: out.width, height: out.height, size: out.buffer.length });
    } catch (e) {
      next(e); // уходит в глобальный обработчик ошибок server.js
    }
  });

module.exports = r;
