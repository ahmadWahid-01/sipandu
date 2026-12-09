const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');
const { getDb, UPLOADS_DIR } = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');
const { getJakartaParts } = require('../utils/date');

const router = express.Router();

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    cb(null, `avatar-${req.user.id}-${Date.now()}${ext}`);
  }
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.png', '.jpg', '.jpeg', '.webp'];
    const allowedMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    if (!allowedExt.includes(ext) && !allowedMime.includes(mime)) {
      return cb(new Error('Format foto profil harus PNG, JPG, atau WEBP.'));
    }
    cb(null, true);
  }
});

// In-memory brute-force rate limiter for login
const loginAttempts = new Map();
const MAX_LOGIN_ATTEMPTS = 8;
const LOCK_WINDOW_MS = 10 * 60 * 1000;

function getLoginAttemptKey(req, username) {
  return `${req.ip || 'unknown'}:${String(username || '').trim().toLowerCase()}`;
}

router.get('/setup-status', (req, res) => {
  const db = getDb();
  const adminCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'").get().cnt;
  res.json({ needsSetup: adminCount === 0 });
});

router.post('/setup', (req, res) => {
  const db = getDb();
  const adminCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'").get().cnt;
  if (adminCount > 0) {
    return res.status(400).json({ error: 'Konfigurasi awal administrator sudah dilakukan.' });
  }

  const { full_name, password, confirm_password } = req.body || {};
  if (!full_name || String(full_name).trim().length < 3) {
    return res.status(400).json({ error: 'Nama lengkap administrator minimal 3 karakter.' });
  }
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Password administrator minimal 8 karakter.' });
  }
  if (password !== confirm_password) {
    return res.status(400).json({ error: 'Konfirmasi password tidak cocok.' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const now = getJakartaParts(new Date()).isoDateTime;
  const result = db.prepare(`
    INSERT INTO users (username, password_hash, full_name, jabatan, role, is_active, created_at, updated_at)
    VALUES ('admin', ?, ?, 'Administrator Sistem', 'admin', 1, ?, ?)
  `).run(hash, String(full_name).trim(), now, now);

  logActivity(db, {
    userId: result.lastInsertRowid,
    userName: String(full_name).trim(),
    userRole: 'admin',
    action: 'SETUP_AWAL',
    description: 'Konfigurasi awal akun Administrator (username: admin) berhasil dibuat.',
    ip: req.ip
  });

  res.json({ ok: true, message: 'Akun Administrator berhasil dikonfigurasi. Silakan login.' });
});

router.post('/login', (req, res) => {
  const db = getDb();
  const { username, password, remember } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username dan password wajib diisi.' });
  }

  const attemptKey = getLoginAttemptKey(req, username);
  const nowMs = Date.now();
  const attemptRecord = loginAttempts.get(attemptKey);
  if (attemptRecord && nowMs - attemptRecord.firstAt < LOCK_WINDOW_MS && attemptRecord.count >= MAX_LOGIN_ATTEMPTS) {
    return res.status(429).json({
      error: 'Terlalu banyak percobaan login gagal. Silakan coba lagi dalam beberapa menit.'
    });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username).trim());
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    if (!attemptRecord || nowMs - attemptRecord.firstAt >= LOCK_WINDOW_MS) {
      loginAttempts.set(attemptKey, { count: 1, firstAt: nowMs });
    } else {
      attemptRecord.count += 1;
    }
    return res.status(401).json({ error: 'Username atau password salah.' });
  }

  loginAttempts.delete(attemptKey);

  if (!user.is_active) {
    return res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan. Hubungi Administrator.' });
  }

  const defaultDaysRow = db.prepare("SELECT value FROM settings WHERE key = 'session_duration_days'").get();
  const configuredDays = Math.max(1, Math.min(90, parseInt(defaultDaysRow?.value || '7', 10) || 7));
  const sessionId = crypto.randomBytes(32).toString('hex');
  const days = remember ? Math.max(configuredDays, 30) : configuredDays;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  const now = getJakartaParts(new Date()).isoDateTime;

  db.prepare('INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    sessionId,
    user.id,
    expiresAt,
    now
  );
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, user.id);

  logActivity(db, {
    userId: user.id,
    userName: user.full_name,
    userRole: user.role,
    action: 'LOGIN',
    description: `Login ke sistem sebagai ${user.role === 'super_admin' ? 'Super Administrator' : user.role === 'admin' ? 'Administrator' : 'Perangkat Desa'}.`,
    ip: req.ip
  });

  res.cookie('sipandu_session', signToken(sessionId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    maxAge: days * 24 * 60 * 60 * 1000,
    path: '/'
  });

  res.json({
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      nip: user.nip,
      jabatan: user.jabatan,
      role: user.role,
      avatar_path: user.avatar_path || ''
    }
  });
});

router.post('/logout', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE id = ?').run(req.sessionId);
  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'LOGOUT',
    description: 'Logout dari sistem.',
    ip: req.ip
  });
  res.clearCookie('sipandu_session', { path: '/' });
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', requireAuth, (req, res) => {
  const db = getDb();
  const { full_name, nip, jabatan } = req.body || {};
  const cleanName = String(full_name || '').trim();
  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Nama petugas minimal 2 karakter.' });
  }
  const cleanNip = String(nip || '').trim();
  const cleanJabatan = String(jabatan || '').trim() || req.user.jabatan || 'Perangkat Desa';
  const now = getJakartaParts(new Date()).isoDateTime;

  db.prepare('UPDATE users SET full_name = ?, nip = ?, jabatan = ?, updated_at = ? WHERE id = ?')
    .run(cleanName, cleanNip, cleanJabatan, now, req.user.id);

  logActivity(db, {
    userId: req.user.id,
    userName: cleanName,
    userRole: req.user.role,
    action: 'UPDATE_PROFILE',
    description: `Memperbarui profil petugas (${cleanName}).`,
    ip: req.ip
  });

  const updated = db
    .prepare('SELECT id, username, full_name, nip, jabatan, role, avatar_path FROM users WHERE id = ?')
    .get(req.user.id);
  res.json({ user: { ...updated, avatar_path: updated.avatar_path || '' } });
});

router.post('/profile/avatar', requireAuth, (req, res) => {
  uploadAvatar.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Gagal mengunggah foto profil.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'File foto profil wajib dipilih.' });
    }
    const db = getDb();
    const existing = db.prepare('SELECT avatar_path FROM users WHERE id = ?').get(req.user.id);
    if (existing?.avatar_path && existing.avatar_path.startsWith('/uploads/')) {
      const oldPath = path.join(UPLOADS_DIR, path.basename(existing.avatar_path));
      try {
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      } catch {}
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    const now = getJakartaParts(new Date()).isoDateTime;
    db.prepare('UPDATE users SET avatar_path = ?, updated_at = ? WHERE id = ?').run(avatarUrl, now, req.user.id);

    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'UPDATE_AVATAR',
      description: 'Mengubah foto profil petugas.',
      ip: req.ip
    });

    const updated = db
      .prepare('SELECT id, username, full_name, nip, jabatan, role, avatar_path FROM users WHERE id = ?')
      .get(req.user.id);
    res.json({ user: { ...updated, avatar_path: updated.avatar_path || '' } });
  });
});

router.delete('/profile/avatar', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT avatar_path FROM users WHERE id = ?').get(req.user.id);
  if (existing?.avatar_path && existing.avatar_path.startsWith('/uploads/')) {
    const oldPath = path.join(UPLOADS_DIR, path.basename(existing.avatar_path));
    try {
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    } catch {}
  }
  const now = getJakartaParts(new Date()).isoDateTime;
  db.prepare("UPDATE users SET avatar_path = '', updated_at = ? WHERE id = ?").run(now, req.user.id);
  const updated = db
    .prepare('SELECT id, username, full_name, nip, jabatan, role, avatar_path FROM users WHERE id = ?')
    .get(req.user.id);
  res.json({ user: { ...updated, avatar_path: '' } });
});

module.exports = router;
