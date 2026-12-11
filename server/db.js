const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const BACKUPS_DIR = path.join(__dirname, '..', 'backups');

for (const dir of [DATA_DIR, UPLOADS_DIR, BACKUPS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const DB_PATH = path.join(DATA_DIR, 'sipandu.db');
let db = new DatabaseSync(DB_PATH);

function configureDb(database) {
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec('PRAGMA foreign_keys = ON;');
  database.exec('PRAGMA busy_timeout = 5000;');
}

configureDb(db);

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      nip TEXT DEFAULT '',
      jabatan TEXT DEFAULT 'Perangkat Desa',
      role TEXT NOT NULL CHECK(role IN ('super_admin', 'admin', 'perangkat')),
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE TABLE IF NOT EXISTS letter_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('Kependudukan', 'Sosial dan Ekonomi', 'Pertanahan', 'Pengantar', 'Pemerintahan')),
      name TEXT NOT NULL,
      klasifikasi_kode TEXT NOT NULL DEFAULT '470',
      description TEXT DEFAULT '',
      title TEXT NOT NULL,
      body_html TEXT NOT NULL,
      default_body_html TEXT NOT NULL,
      extra_fields_json TEXT NOT NULL DEFAULT '[]',
      style_config_json TEXT NOT NULL DEFAULT '{}',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE TABLE IF NOT EXISTS letter_sequences (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      current_number INTEGER NOT NULL DEFAULT 0,
      admin_year INTEGER NOT NULL DEFAULT 2026,
      format_pattern TEXT NOT NULL DEFAULT '{klasifikasi}/{nomor_3}/414.303.01/{tahun}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE TABLE IF NOT EXISTS citizens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nik TEXT UNIQUE NOT NULL,
      no_kk TEXT DEFAULT '',
      nama TEXT NOT NULL,
      tempat_lahir TEXT DEFAULT '',
      tanggal_lahir TEXT DEFAULT '',
      jenis_kelamin TEXT DEFAULT 'Laki-laki',
      agama TEXT DEFAULT 'Islam',
      status_perkawinan TEXT DEFAULT 'Belum Kawin',
      pekerjaan TEXT DEFAULT '',
      alamat TEXT DEFAULT '',
      rt_rw TEXT DEFAULT '001/001',
      desa TEXT DEFAULT 'Ngimbang',
      kecamatan TEXT DEFAULT 'Palang',
      kabupaten TEXT DEFAULT 'Tuban',
      kewarganegaraan TEXT DEFAULT '',
      sekolah TEXT DEFAULT '',
      jurusan_semester TEXT DEFAULT '',
      nama_ayah TEXT DEFAULT '',
      nama_ibu TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE TABLE IF NOT EXISTS letters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      template_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      citizen_id INTEGER,
      sequence_number INTEGER,
      letter_number TEXT UNIQUE,
      category TEXT NOT NULL,
      letter_type_name TEXT NOT NULL,
      applicant_nik TEXT NOT NULL,
      applicant_name TEXT NOT NULL,
      citizen_data_json TEXT NOT NULL,
      extra_data_json TEXT NOT NULL DEFAULT '{}',
      rendered_html TEXT NOT NULL,
      template_snapshot_json TEXT NOT NULL DEFAULT '{}',
      signature_mode TEXT NOT NULL DEFAULT 'basah' CHECK(signature_mode IN ('basah', 'digital')),
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'diterbitkan', 'dibatalkan')),
      published_date_str TEXT DEFAULT '',
      published_at TEXT,
      cancelled_at TEXT,
      cancel_reason TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
      FOREIGN KEY (template_id) REFERENCES letter_templates(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS region_populations (
      code TEXT PRIMARY KEY,
      level TEXT NOT NULL,
      name TEXT NOT NULL,
      population INTEGER NOT NULL,
      dataset TEXT NOT NULL DEFAULT 'BPS',
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE TABLE IF NOT EXISTS bps_population_cache (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE TABLE IF NOT EXISTS letter_revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      letter_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      note TEXT DEFAULT '',
      previous_html TEXT NOT NULL,
      previous_citizen_json TEXT NOT NULL,
      previous_extra_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
      FOREIGN KEY (letter_id) REFERENCES letters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS letter_number_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sequence_number INTEGER NOT NULL UNIQUE,
      letter_number TEXT NOT NULL UNIQUE,
      letter_id INTEGER NOT NULL,
      letter_type_name TEXT NOT NULL,
      applicant_name TEXT NOT NULL,
      issued_by TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'aktif' CHECK(status IN ('aktif', 'dibatalkan')),
      issued_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
      FOREIGN KEY (letter_id) REFERENCES letters(id)
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_name TEXT NOT NULL,
      user_role TEXT DEFAULT '',
      action TEXT NOT NULL,
      description TEXT NOT NULL,
      ip_address TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
    );

    CREATE INDEX IF NOT EXISTS idx_letters_status ON letters(status);
    CREATE INDEX IF NOT EXISTS idx_letters_created ON letters(created_at);
    CREATE INDEX IF NOT EXISTS idx_letters_published ON letters(published_at);
    CREATE INDEX IF NOT EXISTS idx_letters_nik ON letters(applicant_nik);
    CREATE INDEX IF NOT EXISTS idx_citizens_nama ON citizens(nama);
    CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at);
  `);
}

// SQLite tidak menambahkan kolom baru pada tabel yang sudah ada lewat
// CREATE TABLE IF NOT EXISTS. Pastikan instalasi lama ikut mendapat data warga
// tambahan tanpa menghapus data yang telah tersimpan.
function migrateCitizenColumns() {
  const existing = new Set(db.prepare('PRAGMA table_info(citizens)').all().map((column) => column.name));
  const additions = [
    ['kewarganegaraan', "TEXT DEFAULT ''"],
    ['sekolah', "TEXT DEFAULT ''"],
    ['jurusan_semester', "TEXT DEFAULT ''"],
    ['nama_ayah', "TEXT DEFAULT ''"],
    ['nama_ibu', "TEXT DEFAULT ''"]
  ];

  for (const [name, definition] of additions) {
    if (!existing.has(name)) db.exec(`ALTER TABLE citizens ADD COLUMN ${name} ${definition}`);
  }
}

function getOrCreateSecret() {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('app_secret');
  if (row) return row.value;
  const secret = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('app_secret', secret);
  return secret;
}

function seedDefaultSettings() {
  const defaults = {
    village_name: 'DESA NGIMBANG',
    kabupaten: 'PEMERINTAH KABUPATEN TUBAN',
    kecamatan: 'KECAMATAN PALANG',
    desa_short: 'Ngimbang',
    kecamatan_short: 'Palang',
    kabupaten_short: 'Tuban',
    provinsi: 'Jawa Timur',
    office_address: 'Jl. Pendopo No. 01 Ngimbang Palang Tuban',
    postal_code: '62391',
    phone: '',
    email: '',
    website: '',
    kades_name: 'YAYIK ACHMAD WIJAYA',
    kades_signature_name: '',
    kades_degree: '',
    kades_nip: '-',
    kades_title: 'Kepala Desa Ngimbang',
    logo_path: '',
    signature_path: '',
    stamp_path: '',
    logo_size: '74',
    signature_size: '76',
    stamp_size: '84',
    signature_block_width: '205',
    signature_area_height: '110',
    kop_show_logo: 'true',
    kop_logo_position: 'left',
    kop_border_style: 'double',
    default_font_family: 'Times New Roman',
    default_font_size: '12',
    default_line_height: '1.5',
    default_margin_top: '30',
    default_margin_right: '30',
    default_margin_bottom: '30',
    default_margin_left: '40',
    ui_font_family: 'Plus Jakarta Sans',
    ui_font_size: '17',
    ui_table_density: 'normal',
    ui_sidebar_collapsed: 'false',
    ui_theme_accent: '#593A2B',
    ui_login_batik_pattern: 'sekar-nusantara',
    date_override_enabled: 'false',
    date_override_value: '',
    auto_backup_enabled: 'false',
    auto_backup_interval_hours: '24',
    last_auto_backup_at: ''
  };

  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaults)) {
    insert.run(k, v);
  }

  const fontScaleMigrationKey = 'ui_font_size_migration_v2';
  const fontScaleMigration = db.prepare('SELECT value FROM settings WHERE key = ?').get(fontScaleMigrationKey);
  if (!fontScaleMigration) {
    const currentFontSize = db.prepare('SELECT value FROM settings WHERE key = ?').get('ui_font_size')?.value;
    const migratedFontSize = { 13: '15', 14: '17', 15: '19' }[currentFontSize];
    if (migratedFontSize) {
      db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(migratedFontSize, 'ui_font_size');
    }
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(fontScaleMigrationKey, '1');
  }

  const fontScaleMigrationV3Key = 'ui_font_size_migration_v3';
  const fontScaleMigrationV3 = db.prepare('SELECT value FROM settings WHERE key = ?').get(fontScaleMigrationV3Key);
  if (!fontScaleMigrationV3) {
    const currentFontSize = db.prepare('SELECT value FROM settings WHERE key = ?').get('ui_font_size')?.value;
    const migratedFontSize = { 15: '20', 17: '22', 19: '24' }[currentFontSize];
    if (migratedFontSize) {
      db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(migratedFontSize, 'ui_font_size');
    }
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(fontScaleMigrationV3Key, '1');
  }

  const fontScaleMigrationV4Key = 'ui_font_size_migration_v4';
  const fontScaleMigrationV4 = db.prepare('SELECT value FROM settings WHERE key = ?').get(fontScaleMigrationV4Key);
  if (!fontScaleMigrationV4) {
    const currentFontSize = db.prepare('SELECT value FROM settings WHERE key = ?').get('ui_font_size')?.value;
    const migratedFontSize = { 20: '17', 22: '17', 24: '23' }[currentFontSize];
    if (migratedFontSize) {
      db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(migratedFontSize, 'ui_font_size');
    }
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(fontScaleMigrationV4Key, '1');
  }

  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run('menu_status_json', '{}');
  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run('footer_extra_logos_json', '[]');
  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run('app_logo_path', '');
  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run('app_logos_json', '[]');
  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run('session_duration_days', '7');

  const loginBatikMigrationKey = 'ui_login_batik_migration_v2';
  const loginBatikMigration = db.prepare('SELECT value FROM settings WHERE key = ?').get(loginBatikMigrationKey);
  if (!loginBatikMigration) {
    const allowedLoginBatiks = new Set([
      'sekar-nusantara',
      'alas-lestari',
      'garuda-kencana',
      'satwa-nusantara',
      'harmoni-nusantara',
      'taman-kehidupan'
    ]);
    const currentLoginBatik = db.prepare('SELECT value FROM settings WHERE key = ?').get('ui_login_batik_pattern')?.value;
    if (!allowedLoginBatiks.has(currentLoginBatik)) {
      db.prepare('UPDATE settings SET value = ? WHERE key = ?').run('sekar-nusantara', 'ui_login_batik_pattern');
    }
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(loginBatikMigrationKey, '1');
  }

  const legacyMargins = {
    default_margin_top: ['20', '30'],
    default_margin_right: ['20', '30'],
    default_margin_bottom: ['20', '30'],
    default_margin_left: ['25', '40']
  };
  const migrateMargin = db.prepare('UPDATE settings SET value = ? WHERE key = ? AND value = ?');
  for (const [key, [oldValue, newValue]] of Object.entries(legacyMargins)) {
    migrateMargin.run(newValue, key, oldValue);
  }

  const seq = db.prepare('SELECT id FROM letter_sequences WHERE id = 1').get();
  if (!seq) {
    const year = new Date().getFullYear();
    db.prepare(
      'INSERT INTO letter_sequences (id, current_number, admin_year, format_pattern) VALUES (1, 0, ?, ?)'
    ).run(year, '{klasifikasi}/{nomor_3}/414.303.01/{tahun}');
  }

  getOrCreateSecret();
}

function reconnectDb() {
  try {
    db.close();
  } catch (_) {}
  db = new DatabaseSync(DB_PATH);
  configureDb(db);
  return db;
}

function getDb() {
  return db;
}

function migrateSuperAdminSupport() {
  const tableDef = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'").get();
  if (tableDef?.sql && !tableDef.sql.includes("'super_admin'")) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(`
        CREATE TABLE users_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          full_name TEXT NOT NULL,
          nip TEXT DEFAULT '',
          jabatan TEXT DEFAULT 'Perangkat Desa',
          role TEXT NOT NULL CHECK(role IN ('super_admin', 'admin', 'perangkat')),
          is_active INTEGER NOT NULL DEFAULT 1,
          last_login_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
        );
        INSERT INTO users_new SELECT * FROM users;
        DROP TABLE users;
        ALTER TABLE users_new RENAME TO users;
      `);
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }

  const userColumns = new Set(db.prepare('PRAGMA table_info(users)').all().map((c) => c.name));
  if (!userColumns.has('avatar_path')) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_path TEXT DEFAULT ''");
  }

  const existingSuperAdmin = db.prepare("SELECT id, role, is_active FROM users WHERE username = 'superadmin'").get();
  if (existingSuperAdmin) {
    if (existingSuperAdmin.role !== 'super_admin' || !existingSuperAdmin.is_active) {
      db.prepare("UPDATE users SET role = 'super_admin', is_active = 1 WHERE id = ?").run(existingSuperAdmin.id);
    }
    const pwMigrated = db.prepare("SELECT value FROM settings WHERE key = 'superadmin_pw_v2'").get();
    if (!pwMigrated) {
      const hash = bcrypt.hashSync('Superadmin123', 10);
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, existingSuperAdmin.id);
      db.prepare("INSERT INTO settings (key, value) VALUES ('superadmin_pw_v2', '1') ON CONFLICT(key) DO UPDATE SET value = '1'").run();
    }
  } else {
    const hasSuperAdmin = db.prepare("SELECT id FROM users WHERE role = 'super_admin'").get();
    if (!hasSuperAdmin) {
      const hash = bcrypt.hashSync('Superadmin123', 10);
      db.prepare(`
        INSERT INTO users (username, password_hash, full_name, jabatan, role, is_active)
        VALUES ('superadmin', ?, 'Super Administrator', 'Super Admin Sistem', 'super_admin', 1)
      `).run(hash);
      db.prepare("INSERT INTO settings (key, value) VALUES ('superadmin_pw_v2', '1') ON CONFLICT(key) DO UPDATE SET value = '1'").run();
    }
  }
}

initSchema();
migrateCitizenColumns();
migrateSuperAdminSupport();
seedDefaultSettings();

module.exports = {
  getDb,
  reconnectDb,
  initSchema,
  seedDefaultSettings,
  getOrCreateSecret,
  DB_PATH,
  DATA_DIR,
  UPLOADS_DIR,
  BACKUPS_DIR
};
