const crypto = require('node:crypto');
const { getDb, getOrCreateSecret } = require('../db');

function signToken(sessionId) {
  const secret = getOrCreateSecret();
  const sig = crypto.createHmac('sha256', secret).update(sessionId).digest('hex');
  return `${sessionId}.${sig}`;
}

function verifyToken(cookieVal) {
  if (!cookieVal || typeof cookieVal !== 'string' || !cookieVal.includes('.')) return null;
  const [sessionId, sig] = cookieVal.split('.');
  if (!sessionId || !sig) return null;
  const secret = getOrCreateSecret();
  const expected = crypto.createHmac('sha256', secret).update(sessionId).digest('hex');
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return sessionId;
}

function requireAuth(req, res, next) {
  const cookieVal = req.cookies?.sipandu_session;
  const sessionId = verifyToken(cookieVal);
  if (!sessionId) {
    return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' });
  }

  const db = getDb();
  const session = db.prepare(`
    SELECT s.id AS session_id, s.expires_at, u.id, u.username, u.full_name, u.nip, u.jabatan, u.role, u.is_active, u.avatar_path
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ?
  `).get(sessionId);

  if (!session) {
    return res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan login kembali.' });
  }

  if (new Date(session.expires_at) < new Date()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return res.status(401).json({ error: 'Sesi telah kedaluwarsa. Silakan login kembali.' });
  }

  if (!session.is_active) {
    return res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh Administrator.' });
  }

  req.user = {
    id: session.id,
    username: session.username,
    full_name: session.full_name,
    nip: session.nip,
    jabatan: session.jabatan,
    role: session.role,
    avatar_path: session.avatar_path || ''
  };
  req.sessionId = sessionId;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || !['admin', 'super_admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Akses ditolak. Fitur ini hanya untuk Administrator.' });
  }
  next();
}

function requireSuperAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus untuk Super Admin.' });
  }
  next();
}

module.exports = {
  signToken,
  verifyToken,
  requireAuth,
  requireAdmin,
  requireSuperAdmin
};
