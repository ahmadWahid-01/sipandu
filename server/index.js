const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const fs = require('node:fs');
const { getDb, UPLOADS_DIR } = require('./db');
const { seedTemplates } = require('./seedTemplates');
const { getJakartaParts } = require('./utils/date');
const { logActivity } = require('./utils/audit');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const templatesRoutes = require('./routes/templates');
const lettersRoutes = require('./routes/letters');
const citizensRoutes = require('./routes/citizens');
const settingsRoutes = require('./routes/settings');
const usersRoutes = require('./routes/users');
const reportsRoutes = require('./routes/reports');
const backupRoutes = require('./routes/backup');
const logsRoutes = require('./routes/logs');
const populationRoutes = require('./routes/population');
const superadminRoutes = require('./routes/superadmin');

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3000;

// Seed 30+ official templates on first run
seedTemplates(getDb());

// Security & privacy headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

// Static uploaded assets (logo, signature, stamp) with strict CSP sandbox
app.use('/uploads', (req, res, next) => {
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  next();
}, express.static(UPLOADS_DIR));

// API routes (disable HTTP caching so localhost:3000 and dev ports stay in sync)
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  next();
});
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/letters', lettersRoutes);
app.use('/api/citizens', citizensRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/population', populationRoutes);
app.use('/api/superadmin', superadminRoutes);

// Health check & synchronized server time
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'SIPANDU NGIMBANG', serverTimeMs: Date.now() });
});

app.get('/api/time', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json({ serverTimeMs: Date.now() });
});

// Serve frontend build in production
const DIST_DIR = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
    }
  }));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// Auto-backup scheduler check every 30 minutes
setInterval(() => {
  try {
    const db = getDb();
    const enabled = db.prepare("SELECT value FROM settings WHERE key = 'auto_backup_enabled'").get()?.value;
    if (enabled !== 'true') return;

    const intervalHours = parseInt(
      db.prepare("SELECT value FROM settings WHERE key = 'auto_backup_interval_hours'").get()?.value || '24',
      10
    );
    const lastAt = db.prepare("SELECT value FROM settings WHERE key = 'last_auto_backup_at'").get()?.value;
    const nowMs = Date.now();
    const lastMs = lastAt ? new Date(lastAt).getTime() : 0;

    if (!lastAt || Number.isNaN(lastMs) || nowMs - lastMs >= intervalHours * 3600 * 1000) {
      const { filename } = backupRoutes.createBackupArchive('auto');
      const nowIso = new Date().toISOString();
      const nowJakarta = getJakartaParts(new Date()).isoDateTime;
      db.prepare(`
        INSERT INTO settings (key, value, updated_at) VALUES ('last_auto_backup_at', ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
      `).run(nowIso, nowJakarta);

      logActivity(db, {
        userName: 'Sistem Otomatis',
        userRole: 'system',
        action: 'BACKUP_OTOMATIS',
        description: `Backup otomatis terjadwal berhasil dibuat (${filename}).`
      });
    }
  } catch (err) {
    console.error('Auto-backup error:', err.message);
  }
}, 30 * 60 * 1000);

app.listen(PORT, () => {
  console.log(`SIPANDU NGIMBANG server berjalan di http://localhost:${PORT}`);
});
