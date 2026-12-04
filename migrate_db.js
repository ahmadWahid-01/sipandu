/**
 * migrate_db.js - migrasi database SIPANDU NGIMBANG
 * Jalankan: node migrate_db.js
 */
const { DatabaseSync } = require('node:sqlite');
const { repairCitizenDataPlacement } = require('./server/utils/templateLayout');

const db = new DatabaseSync('data/sipandu.db');

// ─── KADES_OPENING block (sesuai referensi surat Ngimbang) ───────────────────
const KADES_OPENING = `<p>Yang bertanda tangan di bawah ini:</p>
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 6px 0 12px 20px;">
  <tr><td style="width:190px; padding:2px 0; vertical-align:top;">Nama</td><td style="width:16px; vertical-align:top;">:</td><td style="font-weight:bold;">{{nama_kepala_desa}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">Jabatan</td><td style="vertical-align:top;">:</td><td>{{jabatan_kepala_desa}} Kec. {{kecamatan}} Kab. {{kabupaten}}</td></tr>
</table>
<p>Menerangkan dengan sebenarnya bahwa:</p>`;

// ─── SKTM body baru (sesuai gambar referensi) ────────────────────────────────
const SKTM_BODY = `${KADES_OPENING}
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 8px 0 14px 20px;">
  <tr><td style="width:190px; padding:3px 0; vertical-align:top;">Nama</td><td style="width:16px; vertical-align:top;">:</td><td style="font-weight:bold;">{{nama}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Tempat tgl. Lahir/Umur</td><td style="vertical-align:top;">:</td><td>{{tempat_lahir}}, {{tanggal_lahir}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Jenis kelamin</td><td style="vertical-align:top;">:</td><td>{{jenis_kelamin}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">NIK</td><td style="vertical-align:top;">:</td><td>{{nik}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">No. KK</td><td style="vertical-align:top;">:</td><td>{{nomor_kk}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Kewarganegaraan</td><td style="vertical-align:top;">:</td><td>{{kewarganegaraan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Status Perkawinan</td><td style="vertical-align:top;">:</td><td>{{status_perkawinan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Pekerjaan</td><td style="vertical-align:top;">:</td><td>{{pekerjaan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Alamat</td><td style="vertical-align:top;">:</td><td>Desa {{desa}} RT/RW {{rt_rw}} Kec. {{kecamatan}} Kab. {{kabupaten}}</td></tr>
  {{optional_rows}}
  <tr><td style="padding:3px 0; vertical-align:top;">Keperluan</td><td style="vertical-align:top;">:</td><td>{{tujuan_surat}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Keterangan</td><td style="vertical-align:top;">:</td><td>{{keterangan}}</td></tr>
</table>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk diketahui dan dipergunakan sebagaimana mestinya.</p>`;

const SKTM_FIELDS = JSON.stringify([
  { name: 'tujuan_surat', label: 'Keperluan', type: 'text', required: true,
    placeholder: 'Contoh: Untuk persyaratan pengusulan Kartu Indonesia Pintar (KIP)' },
  { name: 'keterangan', label: 'Keterangan Tambahan', type: 'textarea', required: false,
    placeholder: 'Contoh: Nama tersebut diatas adalah benar-benar Penduduk Desa Ngimbang Kec. Palang Kab. Tuban dan benar-benar berasal dari keluarga tidak mampu.' }
]);

// 1. Update SKTM
db.prepare('UPDATE letter_templates SET body_html=?, default_body_html=?, extra_fields_json=? WHERE code=?')
  .run(SKTM_BODY, SKTM_BODY, SKTM_FIELDS, 'SKTM');
console.log('[1] SKTM template updated.');

// 2. Migrate all other templates to use KADES_OPENING
const all = db.prepare("SELECT id, code, body_html FROM letter_templates WHERE code != 'SKTM'").all();
let migratedCount = 0;
for (const t of all) {
  if (!t.body_html) continue;
  if (t.body_html.includes('Yang bertanda tangan di bawah ini:')) continue; // already migrated

  const oldPattern = /(<p>Yang bertanda tangan di bawah ini \{\{jabatan_kepala_desa\}\}[^<]*<\/p>)/;
  if (!oldPattern.test(t.body_html)) continue;

  let fixed = t.body_html.replace(oldPattern, KADES_OPENING);

  fixed = repairCitizenDataPlacement(fixed);

  db.prepare('UPDATE letter_templates SET body_html=?, default_body_html=? WHERE id=?')
    .run(fixed, fixed, t.id);
  migratedCount++;
}
console.log(`[2] ${migratedCount} other templates migrated to KADES_OPENING.`);

// 3. Seed missing settings (INSERT OR IGNORE so existing values are not overwritten)
const defaults = {
  logo_size: '74',
  signature_size: '76',
  stamp_size: '84',
  kop_show_logo: 'true',
  kop_logo_position: 'left',
  kop_border_style: 'double',
  default_font_family: 'Times New Roman',
  default_font_size: '12',
  default_line_height: '1.5',
  default_margin_top: '20',
  default_margin_right: '20',
  default_margin_bottom: '20',
  default_margin_left: '25',
  ui_font_family: 'Plus Jakarta Sans',
  ui_font_size: '14',
  ui_table_density: 'normal',
  ui_sidebar_collapsed: 'false',
  ui_theme_accent: '#593A2B',
  date_override_enabled: 'false',
  date_override_value: ''
};

const upsert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
let seeded = 0;
for (const [k, v] of Object.entries(defaults)) {
  const result = upsert.run(k, v);
  if (result.changes > 0) seeded++;
}
console.log(`[3] ${seeded} new settings keys seeded.`);

// 4. Verify
const sktmCheck = db.prepare("SELECT body_html FROM letter_templates WHERE code='SKTM'").get();
const logoSizeCheck = db.prepare("SELECT value FROM settings WHERE key='logo_size'").get();
const sigSizeCheck = db.prepare("SELECT value FROM settings WHERE key='signature_size'").get();

console.log('\n=== VERIFICATION ===');
console.log('SKTM has KADES_OPENING:', sktmCheck.body_html.includes('Yang bertanda tangan di bawah ini:'));
console.log('SKTM has optional_rows:', sktmCheck.body_html.includes('{{optional_rows}}'));
console.log('SKTM has Keperluan row:', sktmCheck.body_html.includes('{{tujuan_surat}}'));
console.log('SKTM has Keterangan row:', sktmCheck.body_html.includes('{{keterangan}}'));
console.log('logo_size in DB:', logoSizeCheck?.value);
console.log('signature_size in DB:', sigSizeCheck?.value);
console.log('=== MIGRATION COMPLETE ===');
