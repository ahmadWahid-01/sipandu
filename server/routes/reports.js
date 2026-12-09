const express = require('express');
const ExcelJS = require('exceljs');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getJakartaParts } = require('../utils/date');

const router = express.Router();

function buildReportQuery(query, user) {
  const { mode = 'bulanan', date, month, year, template_id, user_id, status } = query;
  const jakarta = getJakartaParts(new Date());
  const conditions = [];
  const params = [];

  if (mode === 'harian') {
    const d = date || jakarta.isoDate;
    conditions.push('substr(l.created_at, 1, 10) = ?');
    params.push(d);
  } else if (mode === 'bulanan') {
    const y = year || String(jakarta.year);
    const m = String(month || jakarta.month).padStart(2, '0');
    conditions.push('substr(l.created_at, 1, 7) = ?');
    params.push(`${y}-${m}`);
  } else if (mode === 'tahunan') {
    const y = year || String(jakarta.year);
    conditions.push('substr(l.created_at, 1, 4) = ?');
    params.push(String(y));
  } else {
    if (date) {
      conditions.push('substr(l.created_at, 1, 10) = ?');
      params.push(date);
    } else if (month && year) {
      conditions.push('substr(l.created_at, 1, 7) = ?');
      params.push(`${year}-${String(month).padStart(2, '0')}`);
    } else if (year) {
      conditions.push('substr(l.created_at, 1, 4) = ?');
      params.push(String(year));
    }
  }

  if (template_id) {
    conditions.push('l.template_id = ?');
    params.push(template_id);
  }
  const isAdminUser = ['admin', 'super_admin'].includes(user?.role);
  if (isAdminUser && user_id) {
    conditions.push('l.user_id = ?');
    params.push(user_id);
  }
  if (!isAdminUser) {
    conditions.push('l.user_id = ?');
    params.push(user.id);
  }
  if (status && status !== 'Semua') {
    conditions.push('l.status = ?');
    params.push(status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params };
}

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const { where, params } = buildReportQuery(req.query, req.user);

  const rows = db
    .prepare(`
      SELECT l.id, l.letter_number, l.category, l.letter_type_name, l.applicant_name, l.applicant_nik,
             l.status, l.published_date_str, l.created_at, u.full_name AS officer_name
      FROM letters l
      JOIN users u ON u.id = l.user_id
      ${where}
      ORDER BY l.id DESC
    `)
    .all(...params);

  const byType = db
    .prepare(`
      SELECT l.letter_type_name, l.category, COUNT(*) AS total,
             SUM(CASE WHEN l.status = 'diterbitkan' THEN 1 ELSE 0 END) AS diterbitkan,
             SUM(CASE WHEN l.status = 'draft' THEN 1 ELSE 0 END) AS draft,
             SUM(CASE WHEN l.status = 'dibatalkan' THEN 1 ELSE 0 END) AS dibatalkan
      FROM letters l
      ${where}
      GROUP BY l.letter_type_name, l.category
      ORDER BY total DESC
    `)
    .all(...params);

  const byOfficer = db
    .prepare(`
      SELECT u.full_name AS officer_name, u.jabatan, COUNT(*) AS total,
             SUM(CASE WHEN l.status = 'diterbitkan' THEN 1 ELSE 0 END) AS diterbitkan
      FROM letters l
      JOIN users u ON u.id = l.user_id
      ${where}
      GROUP BY u.id
      ORDER BY total DESC
    `)
    .all(...params);

  const officers =
    ['admin', 'super_admin'].includes(req.user.role)
      ? db.prepare('SELECT id, full_name, jabatan FROM users ORDER BY full_name').all()
      : db.prepare('SELECT id, full_name, jabatan FROM users WHERE id = ?').all(req.user.id);

  res.json({
    rows,
    summary: {
      total: rows.length,
      diterbitkan: rows.filter((r) => r.status === 'diterbitkan').length,
      draft: rows.filter((r) => r.status === 'draft').length,
      dibatalkan: rows.filter((r) => r.status === 'dibatalkan').length
    },
    byType,
    byOfficer,
    officers
  });
});

router.get('/export', requireAuth, async (req, res) => {
  const db = getDb();
  const { where, params } = buildReportQuery(req.query, req.user);

  const rows = db
    .prepare(`
      SELECT l.letter_number, l.category, l.letter_type_name, l.applicant_name, l.applicant_nik,
             l.status, l.published_date_str, l.created_at, u.full_name AS officer_name
      FROM letters l
      JOIN users u ON u.id = l.user_id
      ${where}
      ORDER BY l.id DESC
    `)
    .all(...params);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SIPANDU NGIMBANG';
  const sheet = workbook.addWorksheet('Laporan Persuratan');

  sheet.mergeCells('A1:H1');
  sheet.getCell('A1').value = 'LAPORAN ADMINISTRASI PERSURATAN - PEMERINTAH DESA NGIMBANG';
  sheet.getCell('A1').font = { bold: true, size: 13 };
  sheet.getCell('A1').alignment = { horizontal: 'center' };

  sheet.mergeCells('A2:H2');
  sheet.getCell('A2').value = 'Kecamatan Palang, Kabupaten Tuban';
  sheet.getCell('A2').alignment = { horizontal: 'center' };

  sheet.addRow([]);
  const headerRow = sheet.addRow([
    'No',
    'Nomor Surat',
    'Kategori',
    'Jenis Surat',
    'Nama Pemohon',
    'NIK',
    'Petugas',
    'Status',
    'Tanggal Dibuat'
  ]);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF593A2B' } };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
  });

  rows.forEach((r, idx) => {
    const row = sheet.addRow([
      idx + 1,
      r.letter_number || 'DRAFT',
      r.category,
      r.letter_type_name,
      r.applicant_name,
      r.applicant_nik,
      r.officer_name,
      r.status.toUpperCase(),
      r.created_at
    ]);
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });
  });

  sheet.columns = [
    { width: 6 },
    { width: 28 },
    { width: 20 },
    { width: 32 },
    { width: 24 },
    { width: 20 },
    { width: 22 },
    { width: 15 },
    { width: 20 }
  ];

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="Laporan-SIPANDU-Ngimbang-${Date.now()}.xlsx"`);
  await workbook.xlsx.write(res);
  res.end();
});

module.exports = router;
