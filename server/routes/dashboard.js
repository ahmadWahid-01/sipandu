const express = require('express');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getJakartaParts, BULAN_ID } = require('../utils/date');
const { previewNextLetterNumber } = require('../utils/numbering');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const jakarta = getJakartaParts(new Date());
  const todayPrefix = jakarta.isoDate; // YYYY-MM-DD
  const monthPrefix = jakarta.isoDate.slice(0, 7); // YYYY-MM
  const currentYear = String(jakarta.year);
  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  const ownerFilter = isAdmin ? '' : ' AND user_id = ?';
  const ownerParams = isAdmin ? [] : [req.user.id];

  const totalSurat = db
    .prepare(`SELECT COUNT(*) AS cnt FROM letters${isAdmin ? '' : ' WHERE user_id = ?'}`)
    .get(...ownerParams).cnt;
  const suratHariIni = db
    .prepare(`SELECT COUNT(*) AS cnt FROM letters WHERE substr(created_at, 1, 10) = ?${ownerFilter}`)
    .get(todayPrefix, ...ownerParams).cnt;
  const suratBulanIni = db
    .prepare(`SELECT COUNT(*) AS cnt FROM letters WHERE substr(created_at, 1, 7) = ?${ownerFilter}`)
    .get(monthPrefix, ...ownerParams).cnt;
  const totalJenisSurat = db.prepare('SELECT COUNT(*) AS cnt FROM letter_templates WHERE is_active = 1').get().cnt;
  const suratDiterbitkan = db
    .prepare(`SELECT COUNT(*) AS cnt FROM letters WHERE status = 'diterbitkan'${ownerFilter}`)
    .get(...ownerParams).cnt;
  const suratDibatalkan = db
    .prepare(`SELECT COUNT(*) AS cnt FROM letters WHERE status = 'dibatalkan'${ownerFilter}`)
    .get(...ownerParams).cnt;

  // Monthly chart for current year (1..12)
  const monthlyRows = db
    .prepare(`
      SELECT CAST(substr(created_at, 6, 2) AS INTEGER) AS m, COUNT(*) AS cnt
      FROM letters
      WHERE substr(created_at, 1, 4) = ?${ownerFilter}
      GROUP BY m
    `)
    .all(currentYear, ...ownerParams);
  const monthlyMap = new Map(monthlyRows.map((r) => [r.m, r.cnt]));
  const monthlyChart = BULAN_ID.map((label, idx) => ({
    month: label.slice(0, 3),
    fullMonth: label,
    count: monthlyMap.get(idx + 1) || 0
  }));

  // By category chart
  const categoryRows = db
    .prepare(`
      SELECT category, COUNT(*) AS cnt
      FROM letters
      WHERE 1 = 1${ownerFilter}
      GROUP BY category
      ORDER BY cnt DESC
    `)
    .all(...ownerParams);

  // Recent letters
  const recentLetters = db
    .prepare(`
      SELECT l.id, l.letter_number, l.letter_type_name, l.category, l.applicant_name, l.applicant_nik,
             l.status, l.created_at, l.published_date_str, u.full_name AS officer_name
      FROM letters l
      JOIN users u ON u.id = l.user_id
      WHERE 1 = 1${isAdmin ? '' : ' AND l.user_id = ?'}
      ORDER BY l.id DESC
      LIMIT 6
    `)
    .all(...ownerParams);

  // Recent activities (for admin show all, for perangkat show own)
  const recentActivities =
    isAdmin
      ? db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 6').all()
      : db.prepare('SELECT * FROM activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 6').all(req.user.id);

  // Numbering info
  const numberInfo = previewNextLetterNumber(db, '470');
  const lastIssued = isAdmin
    ? db
        .prepare('SELECT letter_number, letter_type_name, applicant_name, issued_at FROM letter_number_logs ORDER BY id DESC LIMIT 1')
        .get()
    : db
        .prepare(`
          SELECT n.letter_number, n.letter_type_name, n.applicant_name, n.issued_at
          FROM letter_number_logs n
          JOIN letters l ON l.id = n.letter_id
          WHERE l.user_id = ?
          ORDER BY n.id DESC
          LIMIT 1
        `)
        .get(req.user.id);

  res.json({
    stats: {
      totalSurat,
      suratHariIni,
      suratBulanIni,
      totalJenisSurat,
      suratDiterbitkan,
      suratDibatalkan
    },
    monthlyChart,
    categoryChart: categoryRows,
    recentLetters,
    recentActivities,
    numbering: {
      lastSequence: numberInfo.lastSequence,
      nextSequence: numberInfo.nextSequence,
      nextFormattedPreview: numberInfo.formatted,
      lastIssued: lastIssued || null
    }
  });
});

module.exports = router;
