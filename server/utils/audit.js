const { getJakartaParts } = require('./date');

function logActivity(db, { userId = null, userName = 'Sistem', userRole = '', action, description, ip = '' }) {
  try {
    const now = getJakartaParts(new Date()).isoDateTime;
    db.prepare(
      'INSERT INTO activity_logs (user_id, user_name, user_role, action, description, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(userId, userName, userRole, action, description, ip, now);
  } catch (err) {
    console.error('Failed to write activity log:', err.message);
  }
}

module.exports = { logActivity };
