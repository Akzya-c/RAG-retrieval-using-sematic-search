const express = require('express');
const cors = require('cors');
const path = require('path');

const db = require('./db');
const authRoutes = require('./routes/auth');
const lessonDataRoutes = require('./routes/lessonData');
const notificationRoutes = require('./routes/notifications');
const uploadRoutes = require('./routes/uploads');

const PORT = process.env.PORT || 4000;

// Ensure the data files exist before the server starts accepting requests.
db.initStorage();

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Serve uploaded pedagogy proof images.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/lesson-data', lessonDataRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/uploads', uploadRoutes);

// Serve the frontend (the public/ folder) as static files.
app.use(express.static(path.join(__dirname, '..', 'public')));

// Any non-API route falls back to the SPA's index.html.
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Centralised error handler (e.g. multer file-type/size errors).
app.use((err, req, res, next) => {
  console.error(err);
  const isClientFileError =
    err.name === 'MulterError' || /only image files are allowed/i.test(err.message || '');
  const status = err.status || (isClientFileError ? 400 : 500);
  res.status(status).json({ error: err.message || 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log('--------------------------------------------------------------');
  console.log(' St. Peter\'s C.E.T. - Lesson Plan Management System');
  console.log(` Server running at: http://localhost:${PORT}`);
  console.log(' Data stored locally under server/data/');
  console.log('--------------------------------------------------------------');
});
