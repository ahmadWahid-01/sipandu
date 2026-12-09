const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { getDb, DB_PATH, UPLOADS_DIR, BACKUPS_DIR } = require('../db');
const { requireAuth, requireSuperAdmin } = require('../middleware/auth');
const { getJakartaParts, BULAN_ID } = require('../utils/date');

const router = express.Router();

function getDirectoryStats(dirPath, extFilter = null) {
  let count = 0;
  let bytes = 0;
  if (!dirPath || !fs.existsSync(dirPath)) return { count, bytes };
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (extFilter && !entry.name.toLowerCase().endsWith(extFilter)) continue;
      count += 1;
      try {
        bytes += fs.statSync(path.join(dirPath, entry.name)).size;
      } catch {}
    }
  } catch {}
  return { count, bytes };
}

router.get('/monitoring', requireAuth, requireSuperAdmin, (req, res) => {
  const db = getDb();
  const jakarta = getJakartaParts(new Date());
  const todayPrefix = jakarta.isoDate;

  // 1. User metrics
  const userRows = db.prepare('SELECT id, role, is_active, created_at, last_login_at FROM users').all();
  const totalUsers = userRows.length;
  const activeUsers = userRows.filter((u) => Number(u.is_active) === 1).length;
  const inactiveUsers = totalUsers - activeUsers;
  const roleBreakdown = {
    super_admin: userRows.filter((u) => u.role === 'super_admin').length,
    admin: userRows.filter((u) => u.role === 'admin').length,
    perangkat: userRows.filter((u) => u.role === 'perangkat').length
  };

  // 2. Stored data counts
  const lettersCount = db.prepare('SELECT COUNT(*) AS cnt FROM letters').get().cnt;
  const templatesCount = db.prepare('SELECT COUNT(*) AS cnt FROM letter_templates').get().cnt;
  const citizensCount = db.prepare('SELECT COUNT(*) AS cnt FROM citizens').get().cnt;
  const numbersCount = db.prepare('SELECT COUNT(*) AS cnt FROM letter_number_logs').get().cnt;
  const logsCount = db.prepare('SELECT COUNT(*) AS cnt FROM activity_logs').get().cnt;
  const activeSessions = db
    .prepare('SELECT COUNT(*) AS cnt FROM sessions WHERE expires_at > ?')
    .get(new Date().toISOString()).cnt;

  // 3. Storage & DB metrics
  let dbSizeBytes = 0;
  try {
    if (fs.existsSync(DB_PATH)) dbSizeBytes = fs.statSync(DB_PATH).size;
  } catch {}
  const uploadsStats = getDirectoryStats(UPLOADS_DIR);
  const backupsStats = getDirectoryStats(BACKUPS_DIR, '.zip');

  // 4. Activity & usage statistics
  const activitiesToday = db
    .prepare('SELECT COUNT(*) AS cnt FROM activity_logs WHERE substr(created_at, 1, 10) = ?')
    .get(todayPrefix).cnt;
  const topActions = db
    .prepare(`
      SELECT action, COUNT(*) AS cnt
      FROM activity_logs
      GROUP BY action
      ORDER BY cnt DESC
      LIMIT 6
    `)
    .all();
  const topOfficers = db
    .prepare(`
      SELECT user_name, user_role, COUNT(*) AS cnt
      FROM activity_logs
      WHERE user_name IS NOT NULL AND user_name != ''
      GROUP BY user_name, user_role
      ORDER BY cnt DESC
      LIMIT 5
    `)
    .all();
  const recentActivities = db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 10').all();

  // 5. User & letter growth (last 6 months)
  const nowDate = new Date();
  const growthChart = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = `${BULAN_ID[d.getMonth()].slice(0, 3)} ${String(d.getFullYear()).slice(-2)}`;
    const newUsers = db
      .prepare('SELECT COUNT(*) AS cnt FROM users WHERE substr(created_at, 1, 7) = ?')
      .get(ym).cnt;
    const newLetters = db
      .prepare('SELECT COUNT(*) AS cnt FROM letters WHERE substr(created_at, 1, 7) = ?')
      .get(ym).cnt;
    const activities = db
      .prepare('SELECT COUNT(*) AS cnt FROM activity_logs WHERE substr(created_at, 1, 7) = ?')
      .get(ym).cnt;
    growthChart.push({ month: ym, label, users: newUsers, letters: newLetters, activities });
  }

  // 6. Server & Database status
  let dbStatus = 'healthy';
  let dbJournalMode = 'unknown';
  try {
    db.prepare('SELECT 1').get();
    const jm = db.prepare('PRAGMA journal_mode').get();
    dbJournalMode = jm?.journal_mode || 'delete';
  } catch {
    dbStatus = 'error';
  }
  const mem = process.memoryUsage();
  const serverInfo = {
    status: 'online',
    nodeVersion: process.version,
    platform: `${os.type()} ${os.release()} (${os.arch()})`,
    uptimeSeconds: Math.round(process.uptime()),
    memoryRssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
    memoryHeapMb: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
    dbStatus,
    dbJournalMode,
    dbSizeBytes
  };

  // 7. System error & health notifications
  const systemNotifications = [];
  if (dbStatus !== 'healthy') {
    systemNotifications.push({
      level: 'error',
      title: 'Koneksi Database Bermasalah',
      detail: 'Pemeriksaan kesehatan SQLite gagal merespons.'
    });
  }
  const maintRow = db.prepare("SELECT value FROM settings WHERE key = 'global_maintenance_mode'").get();
  if (maintRow?.value === 'true') {
    systemNotifications.push({
      level: 'warning',
      title: 'Mode Pemeliharaan Global Aktif',
      detail: 'Pengguna selain Super Admin saat ini melihat layar pemeliharaan.'
    });
  }
  if (backupsStats.count === 0) {
    systemNotifications.push({
      level: 'warning',
      title: 'Belum Ada File Backup',
      detail: 'Disarankan membuat backup database secara berkala di menu Backup & Restore.'
    });
  }
  const errorLogs = db
    .prepare("SELECT id, action, description, created_at FROM activity_logs WHERE action LIKE '%ERROR%' OR action LIKE '%FAIL%' ORDER BY id DESC LIMIT 5")
    .all();
  for (const errLog of errorLogs) {
    systemNotifications.push({
      level: 'error',
      title: errLog.action,
      detail: `${errLog.description} (${errLog.created_at})`
    });
  }
  if (inactiveUsers > 0) {
    systemNotifications.push({
      level: 'info',
      title: `${inactiveUsers} Akun Nonaktif`,
      detail: 'Terdapat akun pengguna yang dinonaktifkan di Manajemen Pengguna.'
    });
  }

  res.json({
    users: {
      total: totalUsers,
      active: activeUsers,
      inactive: inactiveUsers,
      activeSessions,
      byRole: roleBreakdown
    },
    storage: {
      letters: lettersCount,
      templates: templatesCount,
      citizens: citizensCount,
      letterNumbers: numbersCount,
      activityLogs: logsCount,
      uploadsCount: uploadsStats.count,
      uploadsBytes: uploadsStats.bytes,
      backupsCount: backupsStats.count,
      backupsBytes: backupsStats.bytes,
      dbSizeBytes
    },
    usage: {
      activitiesToday,
      topActions,
      topOfficers,
      recentActivities,
      growthChart
    },
    server: serverInfo,
    notifications: systemNotifications
  });
});

module.exports = router;
