const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db');
const { requireAuth, requireAdmin, requireSuperAdmin } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');
const { getJakartaParts } = require('../utils/date');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const users = db
    .prepare('SELECT id, username, full_name, nip, jabatan, role, is_active, avatar_path, last_login_at, created_at FROM users ORDER BY id ASC')
    .all();
  res.json({ users });
});

router.post('/', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const { username, password, full_name, nip, jabatan, role } = req.body || {};

  if (!username || !password || !full_name) {
    return res.status(400).json({ error: 'Username, password, dan nama lengkap wajib diisi.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password minimal 6 karakter.' });
  }

  const cleanUser = String(username).trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser);
  if (exists) {
    return res.status(400).json({ error: `Username "${cleanUser}" sudah terdaftar.` });
  }

  const userRole =
    role === 'super_admin' && req.user.role === 'super_admin'
      ? 'super_admin'
      : role === 'admin'
        ? 'admin'
        : 'perangkat';
  const hash = bcrypt.hashSync(String(password), 10);
  const now = getJakartaParts(new Date()).isoDateTime;

  const result = db
    .prepare(`
      INSERT INTO users (username, password_hash, full_name, nip, jabatan, role, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `)
    .run(cleanUser, hash, String(full_name).trim(), String(nip || '').trim(), String(jabatan || 'Perangkat Desa').trim(), userRole, now, now);

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'TAMBAH_PENGGUNA',
    description: `Membuat akun pengguna baru: ${full_name} (@${cleanUser}, role: ${userRole}).`,
    ip: req.ip
  });

  const created = db
    .prepare('SELECT id, username, full_name, nip, jabatan, role, is_active, created_at FROM users WHERE id = ?')
    .get(result.lastInsertRowid);
  res.status(201).json({ user: created });
});

router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });

  if (existing.role === 'super_admin' || existing.username === 'superadmin') {
    return res.status(403).json({ error: 'Akun Super Admin dilindungi dan tidak dapat dihapus.' });
  }

  const { username, full_name, nip, jabatan, role, is_active, password } = req.body || {};
  const now = getJakartaParts(new Date()).isoDateTime;
  const newUsername = username !== undefined ? String(username).trim().toLowerCase() : existing.username;

  if (!newUsername) {
    return res.status(400).json({ error: 'Username wajib diisi.' });
  }
  const usernameOwner = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(newUsername, existing.id);
  if (usernameOwner) {
    return res.status(400).json({ error: `Username "${newUsername}" sudah terdaftar.` });
  }

  if (existing.role === 'super_admin' || existing.username === 'superadmin') {
    return res.status(403).json({
      error: 'Akun Super Admin dilindungi dan tidak dapat diubah, dinonaktifkan, atau diubah perannya.'
    });
  }
  if (existing.id === req.user.id && is_active === false) {
    return res.status(400).json({ error: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' });
  }
  if (existing.role === 'admin' && existing.is_active && is_active === false) {
    const activeAdmins = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = 1").get().count;
    if (activeAdmins <= 1) {
      return res.status(400).json({ error: 'Akun administrator aktif terakhir tidak dapat dinonaktifkan.' });
    }
  }

  let newHash = existing.password_hash;
  if (password && String(password).trim().length > 0) {
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
    }
    newHash = bcrypt.hashSync(String(password), 10);
  }

  const newRole =
    role === 'super_admin' && req.user.role === 'super_admin'
      ? 'super_admin'
      : role === 'admin'
        ? 'admin'
        : role === 'perangkat'
          ? 'perangkat'
          : existing.role;
  const newActive = is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active;

  db.prepare(`
    UPDATE users
    SET username = ?, full_name = ?, nip = ?, jabatan = ?, role = ?, is_active = ?, password_hash = ?, updated_at = ?
    WHERE id = ?
  `).run(
    newUsername,
    full_name ? String(full_name).trim() : existing.full_name,
    nip !== undefined ? String(nip).trim() : existing.nip,
    jabatan !== undefined ? String(jabatan).trim() : existing.jabatan,
    newRole,
    newActive,
    newHash,
    now,
    existing.id
  );

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'UBAH_PENGGUNA',
    description: `Memperbarui data akun pengguna ${existing.username}.`,
    ip: req.ip
  });

  const updated = db
    .prepare('SELECT id, username, full_name, nip, jabatan, role, is_active, last_login_at, created_at FROM users WHERE id = ?')
    .get(existing.id);
  res.json({ user: updated });
});

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');

  try {
    const existing = db.prepare('SELECT id, username, full_name, role FROM users WHERE id = ?').get(req.params.id);
    if (!existing) {
      db.exec('ROLLBACK');
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }
    if (existing.id === req.user.id) {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: 'Anda tidak dapat menghapus akun Anda sendiri.' });
    }
    if (existing.role === 'admin') {
      const adminCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get().count;
      if (adminCount <= 1) {
        db.exec('ROLLBACK');
        return res.status(400).json({ error: 'Administrator terakhir tidak dapat dihapus.' });
      }
    }

    const letterCount = db.prepare('SELECT COUNT(*) AS count FROM letters WHERE user_id = ?').get(existing.id).count;
    if (letterCount > 0) {
      db.exec('ROLLBACK');
      return res.status(409).json({
        error: 'Akun ini memiliki riwayat surat. Nonaktifkan akun agar arsip dan nama petugas tetap utuh.'
      });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(existing.id);
    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'HAPUS_PENGGUNA',
      description: `Menghapus permanen akun pengguna ${existing.username} (${existing.full_name}).`,
      ip: req.ip
    });
    db.exec('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: `Gagal menghapus akun: ${err.message}` });
  }
});

router.post('/:id/impersonate', requireAuth, requireSuperAdmin, (req, res) => {
  const db = getDb();
  const target = db.prepare('SELECT id, username, full_name, nip, jabatan, role, is_active, avatar_path FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
  if (!target.is_active) {
    return res.status(400).json({ error: 'Akun yang sedang diban/nonaktif tidak dapat digunakan untuk ganti akun.' });
  }

  db.prepare('UPDATE sessions SET user_id = ? WHERE id = ?').run(target.id, req.sessionId);
  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'GANTI_AKUN',
    description: `Super Admin beralih sesi ke akun @${target.username} (${target.role}).`,
    ip: req.ip
  });

  res.json({ ok: true, user: target });
});

module.exports = router;
