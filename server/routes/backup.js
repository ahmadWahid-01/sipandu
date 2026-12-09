const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const AdmZip = require('adm-zip');
const multer = require('multer');
const { getDb, reconnectDb, DB_PATH, UPLOADS_DIR, BACKUPS_DIR } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');
const { getJakartaParts } = require('../utils/date');

const router = express.Router();

const upload = multer({
  dest: BACKUPS_DIR,
  limits: { fileSize: 50 * 1024 * 1024 }
});

function createBackupArchive(prefix = 'manual') {
  const db = getDb();
  // Flush WAL into main db file before copying
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {}

  const stamp = getJakartaParts(new Date()).isoDateTime.replace(/[: ]/g, '-');
  const filename = `backup-sipandu-${prefix}-${stamp}.zip`;
  const targetPath = path.join(BACKUPS_DIR, filename);

  const zip = new AdmZip();
  if (fs.existsSync(DB_PATH)) {
    zip.addLocalFile(DB_PATH, 'data');
  }
  if (fs.existsSync(UPLOADS_DIR)) {
    const files = fs.readdirSync(UPLOADS_DIR);
    for (const f of files) {
      const full = path.join(UPLOADS_DIR, f);
      if (fs.statSync(full).isFile()) {
        zip.addLocalFile(full, 'uploads');
      }
    }
  }
  zip.writeZip(targetPath);
  return { filename, targetPath };
}

router.get('/', requireAuth, requireAdmin, (req, res) => {
  const files = fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => f.endsWith('.zip'))
    .map((f) => {
      const stat = fs.statSync(path.join(BACKUPS_DIR, f));
      return {
        filename: f,
        size: stat.size,
        createdAt: stat.mtime.toISOString()
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const db = getDb();
  const autoEnabled = db.prepare("SELECT value FROM settings WHERE key = 'auto_backup_enabled'").get()?.value === 'true';
  const intervalHours = db.prepare("SELECT value FROM settings WHERE key = 'auto_backup_interval_hours'").get()?.value || '24';
  const lastAuto = db.prepare("SELECT value FROM settings WHERE key = 'last_auto_backup_at'").get()?.value || '';

  res.json({
    backups: files,
    schedule: {
      auto_backup_enabled: autoEnabled,
      auto_backup_interval_hours: Number(intervalHours),
      last_auto_backup_at: lastAuto
    }
  });
});

router.post('/create', requireAuth, requireAdmin, (req, res) => {
  try {
    const { filename } = createBackupArchive('manual');
    const db = getDb();
    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'BACKUP_DATABASE',
      description: `Membuat backup database & aset aplikasi (${filename}).`,
      ip: req.ip
    });
    res.json({ ok: true, filename });
  } catch (err) {
    res.status(500).json({ error: 'Gagal membuat backup: ' + err.message });
  }
});

router.get('/download/:filename', requireAuth, requireAdmin, (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(BACKUPS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File backup tidak ditemukan.' });
  }
  res.download(fullPath, safeName);
});

function performRestoreFromZip(zipPath) {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();
  const dbEntry = entries.find((e) => e.entryName === 'data/sipandu.db' || e.entryName === 'sipandu.db');
  if (!dbEntry) {
    throw new Error('File backup tidak valid (tidak ditemukan database sipandu.db).');
  }

  // Close current DB connection before overwriting
  const currentDb = getDb();
  try {
    currentDb.close();
  } catch {}

  for (const suffix of ['', '-wal', '-shm']) {
    const p = DB_PATH + suffix;
    if (fs.existsSync(p)) {
      try {
        fs.unlinkSync(p);
      } catch {}
    }
  }

  fs.writeFileSync(DB_PATH, dbEntry.getData());

  for (const entry of entries) {
    if (entry.entryName.startsWith('uploads/') && !entry.isDirectory) {
      const dest = path.join(UPLOADS_DIR, path.basename(entry.entryName));
      fs.writeFileSync(dest, entry.getData());
    }
  }

  return reconnectDb();
}

router.post('/restore/:filename', requireAuth, requireAdmin, (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(BACKUPS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File backup tidak ditemukan.' });
  }

  try {
    // Create safety backup first
    createBackupArchive('pre-restore');
    const newDb = performRestoreFromZip(fullPath);
    logActivity(newDb, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'RESTORE_DATABASE',
      description: `Melakukan restore database dari file ${safeName}.`,
      ip: req.ip
    });
    res.json({ ok: true, message: 'Database berhasil dipulihkan. Silakan muat ulang aplikasi.' });
  } catch (err) {
    reconnectDb();
    res.status(500).json({ error: 'Gagal melakukan restore: ' + err.message });
  }
});

router.post('/upload-restore', requireAuth, requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'File backup (.zip) wajib diunggah.' });
  }
  try {
    createBackupArchive('pre-restore');
    const newDb = performRestoreFromZip(req.file.path);
    fs.unlinkSync(req.file.path);
    logActivity(newDb, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'RESTORE_DATABASE',
      description: `Melakukan restore database dari file unggahan (${req.file.originalname}).`,
      ip: req.ip
    });
    res.json({ ok: true, message: 'Database berhasil dipulihkan dari file unggahan.' });
  } catch (err) {
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    reconnectDb();
    res.status(400).json({ error: 'Gagal restore: ' + err.message });
  }
});

router.delete('/all', requireAuth, requireAdmin, (req, res) => {
  let deleted = 0;
  if (fs.existsSync(BACKUPS_DIR)) {
    const files = fs.readdirSync(BACKUPS_DIR).filter((f) => f.toLowerCase().endsWith('.zip'));
    for (const file of files) {
      try {
        fs.unlinkSync(path.join(BACKUPS_DIR, file));
        deleted += 1;
      } catch {}
    }
  }
  const db = getDb();
  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'HAPUS_SEMUA_BACKUP',
    description: `Menghapus seluruh file backup (${deleted} file).`,
    ip: req.ip
  });
  res.json({ ok: true, deleted });
});

router.delete('/:filename', requireAuth, requireAdmin, (req, res) => {
  const safeName = path.basename(req.params.filename);
  if (safeName !== req.params.filename || !safeName.toLowerCase().endsWith('.zip')) {
    return res.status(400).json({ error: 'Nama file backup tidak valid.' });
  }
  const fullPath = path.join(BACKUPS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File backup tidak ditemukan.' });
  }

  fs.unlinkSync(fullPath);
  const db = getDb();
  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'HAPUS_BACKUP',
    description: `Menghapus file backup (${safeName}).`,
    ip: req.ip
  });
  res.json({ ok: true, filename: safeName });
});

module.exports = router;
module.exports.createBackupArchive = createBackupArchive;
