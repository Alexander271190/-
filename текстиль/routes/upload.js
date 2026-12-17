const express = require('express');
const path = require('path');
const multer = require('multer');
const { authenticate, requirePermission } = require('../middleware/auth');
const r = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'frontend', 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '') || '.jpg';
    cb(null, Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + ext);
  }
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^image\//.test(file.mimetype)) });

r.post('/', authenticate, requirePermission('adminCanUploadImages'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
  res.json({ url: '/uploads/' + req.file.filename });
});
module.exports = r;
