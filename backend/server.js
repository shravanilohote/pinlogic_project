const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const { PORT, ROOT_DIR, UPLOAD_DIR } = require('./config/env');
const { initDatabase } = require('./db/database');
const { seedIfNeeded } = require('./db/seed');

const authRoutes = require('./routes/auth');
const pinRoutes = require('./routes/pins');
const { router: boardRoutes } = require('./routes/boards');
const profileRoutes = require('./routes/profile');
const { router: followRoutes } = require('./routes/follow');
const notificationRoutes = require('./routes/notifications');

function createApp() {
  initDatabase();
  seedIfNeeded();

  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'PINLOGIC', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/pins', pinRoutes);
  app.use('/api/boards', boardRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/follow', followRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.use('/uploads', express.static(UPLOAD_DIR));
  app.use(express.static(path.join(ROOT_DIR, 'frontend')));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Uploaded file is too large (max 8 MB).' });
      }
      return res.status(400).json({ error: err.message });
    }
    const status = err.status || 500;
    return res.status(status).json({
      error: status >= 500 ? 'Something went wrong on the server.' : err.message,
    });
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`PINLOGIC server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
