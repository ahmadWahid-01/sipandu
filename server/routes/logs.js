const express = require('express');
const { getDb } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const { search, action } = req.query;
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(10, parseInt(req.query.limit || '25', 10)));
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  if (search && String(search).trim()) {
    const like = `%${String(search).trim()}%`;
    conditions.push('(user_name LIKE ? OR description LIKE ? OR action LIKE ?)');
    params.push(like, like, like);
  }
  if (action && action !== 'Semua') {
    conditions.push('action = ?');
    params.push(action);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS cnt FROM activity_logs ${where}`).get(...params).cnt;
  const logs = db
    .prepare(`SELECT * FROM activity_logs ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  res.json({
    logs,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
});

router.delete('/all', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM activity_logs').run();
  res.json({ ok: true, deleted: info.changes || 0 });
});

module.exports = router;
