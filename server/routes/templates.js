const express = require('express');
const { getDb } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');
const { getJakartaParts } = require('../utils/date');
const { DEFAULT_STYLE } = require('../seedTemplates');

const router = express.Router();
const SHARED_STYLE_KEYS = [
  'fontFamily',
  'fontSize',
  'lineHeight',
  'textAlign',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft'
];

function getSharedStyle(styleConfig) {
  if (!styleConfig || typeof styleConfig !== 'object' || Array.isArray(styleConfig)) {
    return null;
  }

  const sharedStyle = {};
  for (const key of SHARED_STYLE_KEYS) {
    if (styleConfig[key] !== undefined) sharedStyle[key] = styleConfig[key];
  }

  if (!['Times New Roman', 'Arial', 'Georgia', 'Plus Jakarta Sans'].includes(sharedStyle.fontFamily)) {
    return null;
  }
  if (!Number.isFinite(Number(sharedStyle.fontSize)) || Number(sharedStyle.fontSize) < 9 || Number(sharedStyle.fontSize) > 16) {
    return null;
  }
  if (!Number.isFinite(Number(sharedStyle.lineHeight)) || Number(sharedStyle.lineHeight) < 1 || Number(sharedStyle.lineHeight) > 2.5) {
    return null;
  }
  if (!['justify', 'left', 'center'].includes(sharedStyle.textAlign)) {
    return null;
  }
  for (const key of ['marginTop', 'marginRight', 'marginBottom', 'marginLeft']) {
    if (!Number.isFinite(Number(sharedStyle[key])) || Number(sharedStyle[key]) < 0 || Number(sharedStyle[key]) > 100) {
      return null;
    }
    sharedStyle[key] = Number(sharedStyle[key]);
  }

  sharedStyle.fontSize = Number(sharedStyle.fontSize);
  sharedStyle.lineHeight = Number(sharedStyle.lineHeight);
  return sharedStyle;
}

function parseTemplate(row) {
  if (!row) return null;
  let extra_fields = [];
  let style_config = { ...DEFAULT_STYLE };
  try {
    extra_fields = JSON.parse(row.extra_fields_json || '[]');
  } catch {}
  try {
    style_config = { ...DEFAULT_STYLE, ...JSON.parse(row.style_config_json || '{}') };
  } catch {}
  return {
    ...row,
    extra_fields,
    style_config
  };
}

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const { category, search, includeInactive } = req.query;
  const conditions = [];
  const params = [];

  if (includeInactive !== 'true') {
    conditions.push('is_active = 1');
  }
  if (category && category !== 'Semua') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (search && String(search).trim()) {
    conditions.push('(name LIKE ? OR code LIKE ? OR description LIKE ?)');
    const like = `%${String(search).trim()}%`;
    params.push(like, like, like);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM letter_templates ${where} ORDER BY category, name`).all(...params);
  res.json({ templates: rows.map(parseTemplate) });
});

router.get('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Template surat tidak ditemukan.' });
  res.json({ template: parseTemplate(row) });
});

router.put('/apply-style', requireAuth, requireAdmin, (req, res) => {
  const sharedStyle = getSharedStyle(req.body?.style_config);
  if (!sharedStyle || SHARED_STYLE_KEYS.some((key) => sharedStyle[key] === undefined)) {
    return res.status(400).json({ error: 'Pengaturan font, spasi, perataan, dan margin tidak valid.' });
  }

  const db = getDb();
  const rows = db.prepare('SELECT id, style_config_json FROM letter_templates').all();
  const now = getJakartaParts(new Date()).isoDateTime;
  const updateStyle = db.prepare(`
    UPDATE letter_templates
    SET style_config_json = ?, updated_at = ?
    WHERE id = ?
  `);
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const row of rows) {
      const currentStyle = { ...DEFAULT_STYLE, ...JSON.parse(row.style_config_json || '{}') };
      updateStyle.run(JSON.stringify({ ...currentStyle, ...sharedStyle }), now, row.id);
    }
    db.exec('COMMIT');
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch (rollbackError) {
      error.rollbackError = rollbackError;
    }
    throw error;
  }

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'TERAPKAN_FORMAT_TEMPLATE',
    description: `Menerapkan font, spasi, perataan, dan margin ke ${rows.length} jenis surat.`,
    ip: req.ip
  });

  res.json({ ok: true, updatedCount: rows.length });
});

router.post('/', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const { code, category, name, klasifikasi_kode, description, title, body_html, extra_fields, style_config } = req.body || {};

  if (!code || !category || !name || !title || !body_html) {
    return res.status(400).json({ error: 'Kode, kategori, nama jenis surat, judul, dan isi surat wajib diisi.' });
  }

  const cleanCode = String(code).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const exists = db.prepare('SELECT id FROM letter_templates WHERE code = ?').get(cleanCode);
  if (exists) {
    return res.status(400).json({ error: `Kode template ${cleanCode} sudah digunakan.` });
  }

  const now = getJakartaParts(new Date()).isoDateTime;
  const result = db
    .prepare(`
      INSERT INTO letter_templates (
        code, category, name, klasifikasi_kode, description, title,
        body_html, default_body_html, extra_fields_json, style_config_json, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `)
    .run(
      cleanCode,
      category,
      String(name).trim(),
      String(klasifikasi_kode || '470').trim(),
      String(description || '').trim(),
      String(title).trim(),
      body_html,
      body_html,
      JSON.stringify(Array.isArray(extra_fields) ? extra_fields : []),
      JSON.stringify({ ...DEFAULT_STYLE, ...(style_config || {}) }),
      now,
      now
    );

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'TAMBAH_TEMPLATE',
    description: `Menambahkan jenis/template surat baru: ${name} (${cleanCode}).`,
    ip: req.ip
  });

  const created = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ template: parseTemplate(created) });
});

router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Template surat tidak ditemukan.' });

  const { category, name, klasifikasi_kode, description, title, body_html, extra_fields, style_config, is_active } =
    req.body || {};

  const now = getJakartaParts(new Date()).isoDateTime;
  db.prepare(`
    UPDATE letter_templates
    SET category = ?, name = ?, klasifikasi_kode = ?, description = ?, title = ?,
        body_html = ?, extra_fields_json = ?, style_config_json = ?, is_active = ?, updated_at = ?
    WHERE id = ?
  `).run(
    category || existing.category,
    name ? String(name).trim() : existing.name,
    klasifikasi_kode ? String(klasifikasi_kode).trim() : existing.klasifikasi_kode,
    description !== undefined ? String(description).trim() : existing.description,
    title ? String(title).trim() : existing.title,
    body_html !== undefined ? body_html : existing.body_html,
    extra_fields !== undefined ? JSON.stringify(extra_fields) : existing.extra_fields_json,
    style_config !== undefined ? JSON.stringify({ ...DEFAULT_STYLE, ...style_config }) : existing.style_config_json,
    is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
    now,
    existing.id
  );

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'UBAH_TEMPLATE',
    description: `Mengubah template surat: ${name || existing.name} (${existing.code}).`,
    ip: req.ip
  });

  const updated = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(existing.id);
  res.json({ template: parseTemplate(updated) });
});

router.post('/:id/duplicate', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Template tidak ditemukan.' });

  const suffix = Math.floor(100 + Math.random() * 900);
  const newCode = `${existing.code}_${suffix}`;
  const newName = `${existing.name} (Salinan)`;
  const now = getJakartaParts(new Date()).isoDateTime;

  const result = db
    .prepare(`
      INSERT INTO letter_templates (
        code, category, name, klasifikasi_kode, description, title,
        body_html, default_body_html, extra_fields_json, style_config_json, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `)
    .run(
      newCode,
      existing.category,
      newName,
      existing.klasifikasi_kode,
      existing.description,
      existing.title,
      existing.body_html,
      existing.default_body_html,
      existing.extra_fields_json,
      existing.style_config_json,
      now,
      now
    );

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'DUPLIKASI_TEMPLATE',
    description: `Menduplikasi template ${existing.name} menjadi ${newName}.`,
    ip: req.ip
  });

  const created = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ template: parseTemplate(created) });
});

router.post('/:id/reset', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Template tidak ditemukan.' });

  const now = getJakartaParts(new Date()).isoDateTime;
  db.prepare('UPDATE letter_templates SET body_html = default_body_html, style_config_json = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(DEFAULT_STYLE),
    now,
    existing.id
  );

  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'RESET_TEMPLATE',
    description: `Mereset template ${existing.name} ke versi bawaan.`,
    ip: req.ip
  });

  const updated = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(existing.id);
  res.json({ template: parseTemplate(updated) });
});

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM letter_templates WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Template tidak ditemukan.' });

  const usedCount = db.prepare('SELECT COUNT(*) AS cnt FROM letters WHERE template_id = ?').get(existing.id).cnt;
  if (usedCount > 0) {
    db.prepare('UPDATE letter_templates SET is_active = 0 WHERE id = ?').run(existing.id);
    logActivity(db, {
      userId: req.user.id,
      userName: req.user.full_name,
      userRole: req.user.role,
      action: 'NONAKTIF_TEMPLATE',
      description: `Menonaktifkan jenis surat ${existing.name} (sudah memiliki ${usedCount} arsip surat).`,
      ip: req.ip
    });
    return res.json({ ok: true, softDeleted: true, message: 'Jenis surat dinonaktifkan karena sudah memiliki arsip.' });
  }

  db.prepare('DELETE FROM letter_templates WHERE id = ?').run(existing.id);
  logActivity(db, {
    userId: req.user.id,
    userName: req.user.full_name,
    userRole: req.user.role,
    action: 'HAPUS_TEMPLATE',
    description: `Menghapus jenis surat ${existing.name}.`,
    ip: req.ip
  });
  res.json({ ok: true, message: 'Jenis surat berhasil dihapus.' });
});

module.exports = router;
