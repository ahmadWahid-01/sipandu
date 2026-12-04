const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/search', requireAuth, (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  if (!q) {
    const recent = db.prepare('SELECT * FROM citizens ORDER BY updated_at DESC LIMIT 10').all();
    return res.json({ citizens: recent });
  }
  const like = `%${q}%`;
  const rows = db
    .prepare('SELECT * FROM citizens WHERE nik LIKE ? OR nama LIKE ? OR no_kk LIKE ? ORDER BY updated_at DESC LIMIT 20')
    .all(like, like, like);
  res.json({ citizens: rows });
});

module.exports = router;
