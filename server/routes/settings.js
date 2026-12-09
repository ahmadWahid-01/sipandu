const express = require('express');
const multer = require('multer');
const path = require('node:path');
const { getDb, UPLOADS_DIR } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');
const { getJakartaParts } = require('../utils/date');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const type = req.params.type;
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `${type}-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.png', '.jpg', '.jpeg', '.webp'];
    const allowedMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    if (!allowedExt.includes(ext) && !allowedMime.includes(mime)) {
      return cb(new Error('Format file harus PNG, JPG, atau WEBP.'));
    }
    cb(null, true);
  }
});

router.get('/public', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT key, value
    FROM settings
    WHERE key IN (
      'ui_theme_accent',
      'ui_batik_pattern',
      'ui_login_batik_pattern',
      'ui_font_family',
      'ui_font_size',
      'menu_status_json',
      'app_logo_path',
      'app_logos_json',
      'footer_extra_logos_json',
      'global_maintenance_mode',
      'system_banner_enabled',
      'system_banner_text',
      'system_banner_tone',
      'allow_digital_signature',
      'app_title',
      'footer_copyright_text'
    )
  `).all();
  const settings = {};
  for (const row of rows) settings[row.key] = row.value;
  res.json({ settings });
});

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings WHERE key != 'app_secret'").all();
  const settings = {};
  for (const r of rows) settings[r.key] = r.value;

  const seq = db.prepare('SELECT current_number, admin_year, format_pattern FROM letter_sequences WHERE id = 1').get();
  res.json({ settings, sequence: seq });
});

router.put('/', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const updates = req.body || {};
  const now = getJakartaParts(new Date()).isoDateTime;

  const stmt = db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);

  const changedKeys = [];
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const [key, value] of Object.entries(updates)) {
      if (key === 'app_secret') continue;
      stmt.run(key, String(value ?? ''), now);
      changedKeys.push(key);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    return res.status(500).json({ error: 'Gagal menyimpan pengaturan: ' + err.message });
  }

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'UBAH_PENGATURAN',
    description: `Mengubah pengaturan aplikasi (${changedKeys.slice(0, 6).join(', ')}${changedKeys.length > 6 ? ', ...' : ''}).`,
    ip: req.ip
  });

  res.json({ ok: true });
});

router.put('/numbering', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const { format_pattern, admin_year, current_number } = req.body || {};
  const now = getJakartaParts(new Date()).isoDateTime;
  const existing = db.prepare('SELECT * FROM letter_sequences WHERE id = 1').get();

  const newPattern = format_pattern ? String(format_pattern).trim() : existing.format_pattern;
  const newYear = admin_year ? parseInt(admin_year, 10) : existing.admin_year;
  const newSeq =
    current_number !== undefined && current_number !== ''
      ? Math.max(0, parseInt(current_number, 10))
      : existing.current_number;

  db.prepare('UPDATE letter_sequences SET format_pattern = ?, admin_year = ?, current_number = ?, updated_at = ? WHERE id = 1').run(
    newPattern,
    newYear,
    newSeq,
    now
  );

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'UBAH_PENOMORAN',
    description: `Mengubah format penomoran surat: ${newPattern} (Tahun: ${newYear}, Nomor Terakhir: ${newSeq}).`,
    ip: req.ip
  });

  res.json({ ok: true });
});

router.post('/upload/:type', requireAuth, requireAdmin, (req, res) => {
  const type = req.params.type;
  const allowedTypes = ['logo', 'signature', 'stamp', 'signature_sekdes', 'stamp_sekdes', 'signature_applicant', 'app_logo', 'footer_logo'];
  if (!allowedTypes.includes(type)) {
    return res.status(400).json({ error: 'Tipe upload tidak valid.' });
  }

  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Tidak ada file yang diunggah.' });
    }

    const publicUrl = `/uploads/${req.file.filename}`;
    const db = getDb();

    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'UPLOAD_ASET',
      description: `Mengunggah gambar ${type === 'logo' ? 'Logo Desa' : type === 'signature' ? 'Tanda Tangan Kepala Desa' : 'Stempel Desa'}.`,
      ip: req.ip
    });

    res.json({ ok: true, path: publicUrl });
  });
});

module.exports = router;
