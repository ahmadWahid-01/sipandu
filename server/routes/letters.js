const express = require('express');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');
const { getJakartaParts, formatTanggalIndonesia, getEffectiveLetterDate } = require('../utils/date');
const { formatLetterNumber, previewNextLetterNumber } = require('../utils/numbering');
const {
  PURPOSE_FIELD_KEYS,
  NOTE_FIELD_KEYS,
  COMMON_PURPOSE_KEY,
  hasPlaceholder,
  getFieldValue,
  formatNik,
  moveKeperluanToRows,
  getDefaultKeterangan,
  removeAutoKeteranganParagraph,
  resolveKeteranganValue,
  appendAutoKeteranganRow,
  stripRegionPrefix
} = require('../utils/letterFields');

const router = express.Router();
const DTSEN_DESCRIPTION =
  'Telah melakukan pembaruan data sosial ekonomi keluarga dalam rangka penyusunan Data Tunggal Sosial Ekonomi Nasional (DTSEN) melalui laman Cek DTSEN dengan informasi keluarga sebagai berikut:';

function canAccessLetter(letter, user) {
  return ['admin', 'super_admin'].includes(user?.role) || Number(letter.user_id) === Number(user.id);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAllSettingsMap(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function renderLetterBody(bodyHtml, citizenData, extraData, meta, settingsMap, extraFields = [], templateCode = '') {
  const isDtsen = templateCode === 'DTSEN';
  const purposeValue = getFieldValue(extraData, PURPOSE_FIELD_KEYS, COMMON_PURPOSE_KEY);
  const vars = {
    nama: citizenData.nama || '',
    nik: formatNik(citizenData.nik || ''),
    nomor_kk: citizenData.no_kk || '-',
    tempat_lahir: citizenData.tempat_lahir || (isDtsen ? '-' : ''),
    tanggal_lahir:
      formatTanggalIndonesia(citizenData.tanggal_lahir) ||
      citizenData.tanggal_lahir ||
      (isDtsen ? '-' : ''),
    jenis_kelamin: citizenData.jenis_kelamin || '',
    agama: citizenData.agama || '',
    status_perkawinan: citizenData.status_perkawinan || '',
    pekerjaan: citizenData.pekerjaan || '',
    alamat: citizenData.alamat || '',
    rt_rw: citizenData.rt_rw || '-',
    desa: citizenData.desa || settingsMap.desa_short || 'Ngimbang',
    kecamatan: citizenData.kecamatan || settingsMap.kecamatan_short || 'Palang',
    kabupaten: citizenData.kabupaten || settingsMap.kabupaten_short || 'Tuban',
    provinsi: settingsMap.provinsi || '',
    kota: citizenData.kabupaten || settingsMap.kabupaten_short || 'Tuban',
    kelurahan: citizenData.desa || settingsMap.desa_short || 'Ngimbang',
    kewarganegaraan: String(citizenData.kewarganegaraan || '').trim(),
    sekolah: citizenData.sekolah || '',
    jurusan_semester: citizenData.jurusan_semester || '',
    nama_ayah: citizenData.nama_ayah || '',
    nama_ibu: citizenData.nama_ibu || '',
    nomor_surat: meta.letter_number || 'DRAFT / BELUM DITERBITKAN',
    tanggal_surat: meta.tanggal_surat || '',
    nama_kepala_desa: settingsMap.kades_name || 'YAYIK ACHMAD WIJAYA',
    jabatan_kepala_desa: settingsMap.kades_title || 'Kepala Desa Ngimbang'
  };

  if (extraData && typeof extraData === 'object') {
    for (const [k, v] of Object.entries(extraData)) {
      vars[k] = v !== undefined && v !== null && String(v).trim() !== '' ? String(v) : '-';
    }
  }
  vars.provinsi = extraData?.provinsi ?? vars.provinsi;
  vars.kabupaten = extraData?.kabupaten ?? extraData?.kota ?? vars.kabupaten;
  vars.kota = extraData?.kota ?? extraData?.kabupaten ?? vars.kota;
  vars.kecamatan = extraData?.kecamatan ?? vars.kecamatan;
  vars.desa = extraData?.desa ?? extraData?.kelurahan ?? vars.desa;
  vars.kelurahan = extraData?.kelurahan ?? extraData?.desa ?? vars.kelurahan;
  for (const key of ['provinsi', 'kabupaten', 'kota', 'kecamatan', 'desa', 'kelurahan']) {
    vars[key] = stripRegionPrefix(vars[key]);
  }
  if (extraData?.tanggal_pemutakhiran) {
    vars.tanggal_pemutakhiran = formatTanggalIndonesia(extraData.tanggal_pemutakhiran);
  }

  vars[COMMON_PURPOSE_KEY] = purposeValue || '-';
  for (const key of PURPOSE_FIELD_KEYS) {
    if (hasPlaceholder(bodyHtml, key) && !String(extraData?.[key] || '').trim()) vars[key] = purposeValue || '-';
  }

  vars.nik = formatNik(vars.nik);
  const normalized = moveKeperluanToRows(bodyHtml, extraData || {});
  const defaultKeterangan = isDtsen
    ? DTSEN_DESCRIPTION
    : getDefaultKeterangan(normalized.html, vars, extraFields);
  const resolvedKeterangan = resolveKeteranganValue(extraData, defaultKeterangan);
  const keterangan =
    isDtsen && resolvedKeterangan.replace(/\s+/g, ' ').trim() === DTSEN_DESCRIPTION
      ? ''
      : resolvedKeterangan;
  for (const key of NOTE_FIELD_KEYS) vars[key] = keterangan || '-';
  // Build optional HTML rows - only for fields that are conditionally shown
  const optRows = [];
  if (!isDtsen && vars.kewarganegaraan && !/\{\{\s*kewarganegaraan\s*\}\}/i.test(String(normalized.html))) {
    optRows.push(`<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Kewarganegaraan</td><td style="width:16px; vertical-align:top;">:</td><td>${escapeHtml(vars.kewarganegaraan)}</td></tr>`);
  }
  if (!isDtsen && citizenData.sekolah && String(citizenData.sekolah).trim()) {
    optRows.push(`<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Sekolah</td><td style="width:16px; vertical-align:top;">:</td><td>${escapeHtml(citizenData.sekolah)}</td></tr>`);
  }
  if (!isDtsen && citizenData.jurusan_semester && String(citizenData.jurusan_semester).trim()) {
    optRows.push(`<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Jurusan/Prodi/Semester</td><td style="width:16px; vertical-align:top;">:</td><td>${escapeHtml(citizenData.jurusan_semester)}</td></tr>`);
  }
  if (!isDtsen && citizenData.nama_ayah && String(citizenData.nama_ayah).trim()) {
    optRows.push(`<tr><td style="padding:3px 0; vertical-align:top;">Nama Ayah</td><td style="vertical-align:top;">:</td><td>${escapeHtml(citizenData.nama_ayah)}</td></tr>`);
  }
  if (!isDtsen && citizenData.nama_ibu && String(citizenData.nama_ibu).trim()) {
    optRows.push(`<tr><td style="padding:3px 0; vertical-align:top;">Nama Ibu</td><td style="vertical-align:top;">:</td><td>${escapeHtml(citizenData.nama_ibu)}</td></tr>`);
  }
  optRows.push(...normalized.rows);

  let templateHtml = isDtsen ? normalized.html : removeAutoKeteranganParagraph(normalized.html, vars);
  if (isDtsen || !vars.kewarganegaraan) {
    templateHtml = templateHtml.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (row) =>
      /\{\{\s*kewarganegaraan\s*\}\}/i.test(row) ? '' : row
    );
  }
  let output = templateHtml.replace(/\{\{\s*optional_rows\s*\}\}/gi, optRows.join('\n'));
  output = output.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    return escapeHtml(vars[key] !== undefined ? vars[key] : '-');
  });
  // Clean up accidental double "Desa Ngimbang Desa Ngimbang"
  output = output.replace(/Kepala Desa Ngimbang Desa Ngimbang/gi, 'Kepala Desa Ngimbang');
  if (isDtsen) {
    const note = String(keterangan || '').trim();
    return note
      ? `${output}<p style="margin:0 0 10px; text-align:left; white-space:pre-line;">${escapeHtml(note)}</p>`
      : output;
  }
  return appendAutoKeteranganRow(output, keterangan);
}

function upsertCitizen(db, citizenData, now) {
  if (!citizenData?.nik || !citizenData?.nama) return null;
  const nik = String(citizenData.nik).trim();
  const existing = db.prepare('SELECT id FROM citizens WHERE nik = ?').get(nik);
  if (existing) {
    db.prepare(`
      UPDATE citizens
      SET no_kk = ?, nama = ?, tempat_lahir = ?, tanggal_lahir = ?, jenis_kelamin = ?,
          agama = ?, status_perkawinan = ?, pekerjaan = ?, alamat = ?, rt_rw = ?,
          desa = ?, kecamatan = ?, kabupaten = ?, kewarganegaraan = ?, sekolah = ?,
          jurusan_semester = ?, nama_ayah = ?, nama_ibu = ?, updated_at = ?
      WHERE id = ?
    `).run(
      citizenData.no_kk || citizenData.nomor_kk || '',
      citizenData.nama,
      citizenData.tempat_lahir || '',
      citizenData.tanggal_lahir || '',
      citizenData.jenis_kelamin || 'Laki-laki',
      citizenData.agama || 'Islam',
      citizenData.status_perkawinan || 'Belum Kawin',
      citizenData.pekerjaan || '',
      citizenData.alamat || '',
      citizenData.rt_rw || '001/001',
      citizenData.desa || 'Ngimbang',
      citizenData.kecamatan || 'Palang',
      citizenData.kabupaten || 'Tuban',
      citizenData.kewarganegaraan || '',
      citizenData.sekolah || '',
      citizenData.jurusan_semester || '',
      citizenData.nama_ayah || '',
      citizenData.nama_ibu || '',
      now,
      existing.id
    );
    return existing.id;
  }

  const res = db
    .prepare(`
      INSERT INTO citizens (
        nik, no_kk, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, agama,
        status_perkawinan, pekerjaan, alamat, rt_rw, desa, kecamatan, kabupaten,
        kewarganegaraan, sekolah, jurusan_semester, nama_ayah, nama_ibu, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      nik,
      citizenData.no_kk || citizenData.nomor_kk || '',
      citizenData.nama,
      citizenData.tempat_lahir || '',
      citizenData.tanggal_lahir || '',
      citizenData.jenis_kelamin || 'Laki-laki',
      citizenData.agama || 'Islam',
      citizenData.status_perkawinan || 'Belum Kawin',
      citizenData.pekerjaan || '',
      citizenData.alamat || '',
      citizenData.rt_rw || '001/001',
      citizenData.desa || 'Ngimbang',
      citizenData.kecamatan || 'Palang',
      citizenData.kabupaten || 'Tuban',
      citizenData.kewarganegaraan || '',
      citizenData.sekolah || '',
      citizenData.jurusan_semester || '',
      citizenData.nama_ayah || '',
      citizenData.nama_ibu || '',
      now
    );
  return res.lastInsertRowid;
}

router.get('/numbers', requireAuth, (req, res) => {
  const db = getDb();
  const preview = previewNextLetterNumber(db, '470');
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(10, parseInt(req.query.limit || '20', 10)));
  const offset = (page - 1) * limit;

  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  const total = isAdmin
    ? db.prepare('SELECT COUNT(*) AS cnt FROM letter_number_logs').get().cnt
    : db
        .prepare(`
          SELECT COUNT(*) AS cnt
          FROM letter_number_logs n
          JOIN letters l ON l.id = n.letter_id
          WHERE l.user_id = ?
        `)
        .get(req.user.id).cnt;
  const logs = isAdmin
    ? db.prepare('SELECT * FROM letter_number_logs ORDER BY sequence_number DESC LIMIT ? OFFSET ?').all(limit, offset)
    : db
        .prepare(`
          SELECT n.*
          FROM letter_number_logs n
          JOIN letters l ON l.id = n.letter_id
          WHERE l.user_id = ?
          ORDER BY n.sequence_number DESC
          LIMIT ? OFFSET ?
        `)
        .all(req.user.id, limit, offset);

  res.json({
    sequence: preview,
    logs,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
});

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const { search, category, template_id, status, date, month, year } = req.query;
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(10, parseInt(req.query.limit || '15', 10)));
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  if (!['admin', 'super_admin'].includes(req.user.role)) {
    conditions.push('l.user_id = ?');
    params.push(req.user.id);
  }

  if (search && String(search).trim()) {
    const like = `%${String(search).trim()}%`;
    conditions.push('(l.applicant_name LIKE ? OR l.letter_number LIKE ? OR l.applicant_nik LIKE ? OR l.letter_type_name LIKE ?)');
    params.push(like, like, like, like);
  }
  if (category && category !== 'Semua') {
    conditions.push('l.category = ?');
    params.push(category);
  }
  if (template_id) {
    conditions.push('l.template_id = ?');
    params.push(template_id);
  }
  if (status && status !== 'Semua') {
    conditions.push('l.status = ?');
    params.push(status);
  }
  if (date) {
    conditions.push('substr(l.created_at, 1, 10) = ?');
    params.push(date);
  }
  if (month && year) {
    const mm = String(month).padStart(2, '0');
    conditions.push('substr(l.created_at, 1, 7) = ?');
    params.push(`${year}-${mm}`);
  } else if (year) {
    conditions.push('substr(l.created_at, 1, 4) = ?');
    params.push(String(year));
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) AS cnt FROM letters l ${where}`).get(...params).cnt;
  const rows = db
    .prepare(`
      SELECT l.id, l.template_id, l.sequence_number, l.letter_number, l.category, l.letter_type_name,
             l.applicant_nik, l.applicant_name, l.signature_mode, l.status,
             l.published_date_str, l.published_at, l.cancelled_at, l.cancel_reason,
             l.created_at, l.updated_at, u.full_name AS officer_name
      FROM letters l
      JOIN users u ON u.id = l.user_id
      ${where}
      ORDER BY l.id DESC
      LIMIT ? OFFSET ?
    `)
    .all(...params, limit, offset);

  res.json({
    letters: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
});

router.get('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT l.*, u.full_name AS officer_name, u.jabatan AS officer_jabatan
      FROM letters l
      JOIN users u ON u.id = l.user_id
      WHERE l.id = ?
    `)
    .get(req.params.id);

  if (!row) return res.status(404).json({ error: 'Surat tidak ditemukan.' });
  if (!canAccessLetter(row, req.user)) return res.status(404).json({ error: 'Surat tidak ditemukan.' });

  const revisions = db
    .prepare('SELECT id, user_name, note, created_at FROM letter_revisions WHERE letter_id = ? ORDER BY id DESC')
    .all(row.id);

  res.json({
    letter: {
      ...row,
      citizen_data: JSON.parse(row.citizen_data_json || '{}'),
      extra_data: JSON.parse(row.extra_data_json || '{}'),
      template_snapshot: JSON.parse(row.template_snapshot_json || '{}')
    },
    revisions
  });
});

router.post('/', requireAuth, (req, res) => {
  const db = getDb();
  const { template_id, citizen_data, extra_data, signature_mode, action } = req.body || {};

  if (!template_id || !citizen_data?.nama || !citizen_data?.nik) {
    return res.status(400).json({ error: 'Jenis surat, NIK, dan Nama Lengkap pemohon wajib diisi.' });
  }

  const template = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(template_id);
  if (!template) return res.status(404).json({ error: 'Template surat tidak ditemukan.' });

  const sigMode = signature_mode === 'digital' ? 'digital' : 'basah';
  const publishNow = action === 'publish';
  const now = getJakartaParts(new Date()).isoDateTime;
  const settingsMap = getAllSettingsMap(db);
  const dateInfo = getEffectiveLetterDate(db);

  const snapshot = {
    code: template.code,
    title: template.title,
    klasifikasi_kode: template.klasifikasi_kode,
    body_html: template.body_html,
    style_config: JSON.parse(template.style_config_json || '{}'),
    extra_fields: JSON.parse(template.extra_fields_json || '[]')
  };

  db.exec('BEGIN IMMEDIATE');
  try {
    const citizenId = upsertCitizen(db, citizen_data, now);

    let seqNum = null;
    let letterNumber = null;
    let status = 'draft';
    let publishedDateStr = dateInfo.tanggalSurat;
    let publishedAt = null;

    if (publishNow) {
      const seqRow = db.prepare('SELECT current_number, admin_year, format_pattern FROM letter_sequences WHERE id = 1').get();
      seqNum = (seqRow?.current_number || 0) + 1;
      const adminYear = seqRow?.admin_year || dateInfo.year;
      const pattern = seqRow?.format_pattern || '{klasifikasi}/{nomor_3}/414.303.01/{tahun}';
      letterNumber = formatLetterNumber(pattern, seqNum, template.klasifikasi_kode, adminYear, dateInfo.monthRoman);
      status = 'diterbitkan';
      publishedAt = now;

      db.prepare('UPDATE letter_sequences SET current_number = ?, updated_at = ? WHERE id = 1').run(seqNum, now);
    }

    const renderedHtml = renderLetterBody(
      template.body_html,
      citizen_data,
      extra_data || {},
      { letter_number: letterNumber, tanggal_surat: publishedDateStr },
      settingsMap,
      snapshot.extra_fields,
      snapshot.code
    );

    const insertRes = db
      .prepare(`
        INSERT INTO letters (
          template_id, user_id, citizen_id, sequence_number, letter_number,
          category, letter_type_name, applicant_nik, applicant_name,
          citizen_data_json, extra_data_json, rendered_html, template_snapshot_json,
          signature_mode, status, published_date_str, published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        template.id,
        req.user.id,
        citizenId,
        seqNum,
        letterNumber,
        template.category,
        template.name,
        String(citizen_data.nik).trim(),
        String(citizen_data.nama).trim(),
        JSON.stringify(citizen_data),
        JSON.stringify(extra_data || {}),
        renderedHtml,
        JSON.stringify(snapshot),
        sigMode,
        status,
        publishedDateStr,
        publishedAt,
        now,
        now
      );

    const letterId = insertRes.lastInsertRowid;

    if (publishNow) {
      db.prepare(`
        INSERT INTO letter_number_logs (
          sequence_number, letter_number, letter_id, letter_type_name, applicant_name, issued_by, status, issued_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'aktif', ?)
      `).run(seqNum, letterNumber, letterId, template.name, citizen_data.nama, req.user.full_name, now);
    }

    db.exec('COMMIT');

    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: publishNow ? 'TERBITKAN_SURAT' : 'BUAT_DRAFT_SURAT',
      description: publishNow
        ? `Menerbitkan ${template.name} nomor ${letterNumber} a.n. ${citizen_data.nama}.`
        : `Menyimpan draft ${template.name} a.n. ${citizen_data.nama}.`,
      ip: req.ip
    });

    const created = db.prepare('SELECT * FROM letters WHERE id = ?').get(letterId);
    res.status(201).json({
      letter: {
        ...created,
        citizen_data: JSON.parse(created.citizen_data_json),
        extra_data: JSON.parse(created.extra_data_json),
        template_snapshot: JSON.parse(created.template_snapshot_json)
      }
    });
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('Create letter error:', err);
    res.status(500).json({ error: 'Gagal menyimpan surat: ' + err.message });
  }
});

router.put('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letters WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Surat tidak ditemukan.' });
  if (!canAccessLetter(existing, req.user)) return res.status(404).json({ error: 'Surat tidak ditemukan.' });

  if (existing.status === 'dibatalkan') {
    return res.status(400).json({ error: 'Surat yang sudah dibatalkan tidak dapat diedit.' });
  }

  const { citizen_data, extra_data, signature_mode, revision_note } = req.body || {};
  const newCitizen = citizen_data || JSON.parse(existing.citizen_data_json);
  const newExtra = extra_data || JSON.parse(existing.extra_data_json);
  const sigMode = signature_mode ? (signature_mode === 'digital' ? 'digital' : 'basah') : existing.signature_mode;
  const snapshot = JSON.parse(existing.template_snapshot_json || '{}');
  const settingsMap = getAllSettingsMap(db);
  const now = getJakartaParts(new Date()).isoDateTime;

  const templateRow = db.prepare('SELECT body_html FROM letter_templates WHERE id = ?').get(existing.template_id);
  const bodyTemplate = snapshot.body_html || templateRow?.body_html || '';

  const renderedHtml = renderLetterBody(
    bodyTemplate,
    newCitizen,
    newExtra,
    { letter_number: existing.letter_number, tanggal_surat: existing.published_date_str },
    settingsMap,
    snapshot.extra_fields,
    snapshot.code
  );

  db.exec('BEGIN IMMEDIATE');
  try {
    if (existing.status === 'diterbitkan') {
      db.prepare(`
        INSERT INTO letter_revisions (
          letter_id, user_id, user_name, note, previous_html, previous_citizen_json, previous_extra_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        existing.id,
        req.user.id,
        req.user.full_name,
        revision_note || 'Perubahan data surat diterbitkan',
        existing.rendered_html,
        existing.citizen_data_json,
        existing.extra_data_json,
        now
      );
    }

    upsertCitizen(db, newCitizen, now);

    db.prepare(`
      UPDATE letters
      SET applicant_nik = ?, applicant_name = ?, citizen_data_json = ?, extra_data_json = ?,
          rendered_html = ?, signature_mode = ?, updated_at = ?
      WHERE id = ?
    `).run(
      String(newCitizen.nik || existing.applicant_nik).trim(),
      String(newCitizen.nama || existing.applicant_name).trim(),
      JSON.stringify(newCitizen),
      JSON.stringify(newExtra),
      renderedHtml,
      sigMode,
      now,
      existing.id
    );

    db.exec('COMMIT');

    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'EDIT_SURAT',
      description: `Mengedit ${existing.letter_type_name} (${existing.letter_number || 'Draft'}) a.n. ${newCitizen.nama}.`,
      ip: req.ip
    });

    const updated = db.prepare('SELECT * FROM letters WHERE id = ?').get(existing.id);
    res.json({
      letter: {
        ...updated,
        citizen_data: JSON.parse(updated.citizen_data_json),
        extra_data: JSON.parse(updated.extra_data_json),
        template_snapshot: JSON.parse(updated.template_snapshot_json)
      }
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Gagal memperbarui surat: ' + err.message });
  }
});

router.post('/:id/publish', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letters WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Surat tidak ditemukan.' });
  if (!canAccessLetter(existing, req.user)) return res.status(404).json({ error: 'Surat tidak ditemukan.' });
  if (existing.status !== 'draft') {
    return res.status(400).json({ error: 'Hanya surat berstatus Draft yang dapat diterbitkan.' });
  }

  const template = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(existing.template_id);
  const settingsMap = getAllSettingsMap(db);
  const dateInfo = getEffectiveLetterDate(db);
  const now = getJakartaParts(new Date()).isoDateTime;
  const citizenData = JSON.parse(existing.citizen_data_json);
  const extraData = JSON.parse(existing.extra_data_json);
  const snapshot = JSON.parse(existing.template_snapshot_json || '{}');

  db.exec('BEGIN IMMEDIATE');
  try {
    const seqRow = db.prepare('SELECT current_number, admin_year, format_pattern FROM letter_sequences WHERE id = 1').get();
    const seqNum = (seqRow?.current_number || 0) + 1;
    const adminYear = seqRow?.admin_year || dateInfo.year;
    const pattern = seqRow?.format_pattern || '{klasifikasi}/{nomor_3}/414.303.01/{tahun}';
    const letterNumber = formatLetterNumber(
      pattern,
      seqNum,
      template?.klasifikasi_kode || snapshot.klasifikasi_kode || '470',
      adminYear,
      dateInfo.monthRoman
    );

    const renderedHtml = renderLetterBody(
      snapshot.body_html || template?.body_html || '',
      citizenData,
      extraData,
      { letter_number: letterNumber, tanggal_surat: dateInfo.tanggalSurat },
      settingsMap,
      snapshot.extra_fields,
      snapshot.code
    );

    db.prepare('UPDATE letter_sequences SET current_number = ?, updated_at = ? WHERE id = 1').run(seqNum, now);

    db.prepare(`
      UPDATE letters
      SET sequence_number = ?, letter_number = ?, rendered_html = ?, status = 'diterbitkan',
          published_date_str = ?, published_at = ?, updated_at = ?
      WHERE id = ?
    `).run(seqNum, letterNumber, renderedHtml, dateInfo.tanggalSurat, now, now, existing.id);

    db.prepare(`
      INSERT INTO letter_number_logs (
        sequence_number, letter_number, letter_id, letter_type_name, applicant_name, issued_by, status, issued_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'aktif', ?)
    `).run(seqNum, letterNumber, existing.id, existing.letter_type_name, existing.applicant_name, req.user.full_name, now);

    db.exec('COMMIT');

    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'TERBITKAN_SURAT',
      description: `Menerbitkan draft ${existing.letter_type_name} dengan nomor ${letterNumber}.`,
      ip: req.ip
    });

    const updated = db.prepare('SELECT * FROM letters WHERE id = ?').get(existing.id);
    res.json({
      letter: {
        ...updated,
        citizen_data: JSON.parse(updated.citizen_data_json),
        extra_data: JSON.parse(updated.extra_data_json),
        template_snapshot: JSON.parse(updated.template_snapshot_json)
      }
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Gagal menerbitkan surat: ' + err.message });
  }
});

router.post('/:id/cancel', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letters WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Surat tidak ditemukan.' });
  if (!canAccessLetter(existing, req.user)) return res.status(404).json({ error: 'Surat tidak ditemukan.' });
  if (existing.status !== 'diterbitkan') {
    return res.status(400).json({ error: 'Hanya surat yang sudah diterbitkan yang dapat dibatalkan.' });
  }

  const reason = String(req.body?.reason || '').trim() || 'Dibatalkan oleh petugas';
  const now = getJakartaParts(new Date()).isoDateTime;

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare("UPDATE letters SET status = 'dibatalkan', cancelled_at = ?, cancel_reason = ?, updated_at = ? WHERE id = ?").run(
      now,
      reason,
      now,
      existing.id
    );
    db.prepare("UPDATE letter_number_logs SET status = 'dibatalkan' WHERE letter_id = ?").run(existing.id);
    db.exec('COMMIT');

    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'BATALKAN_SURAT',
      description: `Membatalkan surat ${existing.letter_number} (${existing.letter_type_name}). Alasan: ${reason}`,
      ip: req.ip
    });

    res.json({ ok: true });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Gagal membatalkan surat: ' + err.message });
  }
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letters WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Surat tidak ditemukan.' });
  if (!canAccessLetter(existing, req.user)) return res.status(404).json({ error: 'Surat tidak ditemukan.' });

  if (existing.status !== 'draft') {
    return res.status(403).json({
      error: 'Surat yang sudah diterbitkan atau dibatalkan tidak boleh dihapus permanen. Gunakan fitur Batalkan Surat.'
    });
  }

  db.prepare('DELETE FROM letters WHERE id = ?').run(existing.id);

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'HAPUS_DRAFT',
    description: `Menghapus draft ${existing.letter_type_name} a.n. ${existing.applicant_name}.`,
    ip: req.ip
  });

  res.json({ ok: true });
});

router.post('/open-word', requireAuth, (req, res) => {
  const { filename, html } = req.body || {};
  if (!html || typeof html !== 'string') {
    return res.status(400).json({ error: 'Konten dokumen Word tidak valid.' });
  }
  const safeBase = String(filename || 'Surat-SIPANDU')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.doc$/i, '');
  const targetPath = path.join(os.tmpdir(), `${safeBase}-${Date.now()}.doc`);
  fs.writeFileSync(targetPath, `\ufeff${html}`, 'utf8');

  if (process.platform === 'win32') {
    execFile('cmd.exe', ['/c', 'start', '', targetPath], { windowsHide: true }, () => {});
    return res.json({ ok: true, opened: true });
  }
  return res.json({ ok: true, opened: false });
});

module.exports = router;
