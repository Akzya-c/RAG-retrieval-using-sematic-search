const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${req.params.rowId}_${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed.'));
    }
    cb(null, true);
  }
});

/**
 * POST /api/uploads/pedagogy/:rowId
 * multipart/form-data with field name "image".
 * Stores the file on disk under server/uploads/ and saves a relative URL
 * (not a base64 blob) on the pedagogy row, so the JSON data file stays small.
 */
router.post('/pedagogy/:rowId', requireAuth, requireRole('staff'), upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file received.' });

  const data = db.getLessonData();
  const user = req.user;
  if (!data[user.id] || !data[user.id][user.subject]) {
    return res.status(404).json({ error: 'Lesson data not found.' });
  }

  const units = data[user.id][user.subject];
  for (const unitNum in units) {
    const row = units[unitNum].pedagogyRows.find(r => r.id === req.params.rowId);
    if (row) {
      row.proofImage = `/uploads/${req.file.filename}`;
      db.saveLessonData(data);
      return res.json({ success: true, proofImage: row.proofImage });
    }
  }
  res.status(404).json({ error: 'Pedagogy row not found.' });
});

module.exports = router;
