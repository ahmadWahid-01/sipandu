import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../lib/api';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUptime(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}h ${h}j ${m}m`;
  if (h > 0) return `${h}j ${m}m`;
  return `${m}m ${s % 60}d`;
}

export function SuperAdminMonitoring() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMonitoring = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/superadmin/monitoring');
      setData(res);
    } catch (err) {
      setError(err.message || 'Gagal memuat data monitoring.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitoring();
  }, [loadMonitoring]);

  if (loading && !data) {
    return (
      <div className="rounded-2xl border border-accent-border bg-white p-6 text-center text-xs text-accent-muted">
        Memuat Dashboard &amp; Monitoring Super Admin...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 flex items-center justify-between">
        <span>{error}</span>
        <button
          type="button"
          onClick={loadMonitoring}
          className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const users = data?.users || {};
  const storage = data?.storage || {};
  const usage = data?.usage || {};
  const server = data?.server || {};
  const notifications = data?.notifications || [];
  const growth = usage.growthChart || [];
  const maxGrowthBar = Math.max(
    1,
    ...growth.map((g) => Math.max(g.users || 0, g.letters || 0, g.activities || 0))
  );

  return (
    <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold mb-1">
            <span className="material-symbols-outlined text-[14px]">monitoring</span>
            <span>Dashboard &amp; Monitoring Sistem</span>
          </div>
          <h2 className="text-lg font-extrabold text-[#302820]">Kondisi Keseluruhan Aplikasi</h2>
          <p className="text-xs text-accent-muted">
            Pantau pengguna, kapasitas data, statistik penggunaan, kesehatan server/database, serta notifikasi sistem.
          </p>
        </div>
        <button
          type="button"
          onClick={loadMonitoring}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl border border-accent-border bg-accent-subtle hover:bg-accent-soft text-accent text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start disabled:opacity-50"
        >
          <span className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
          <span>{loading ? 'Memuat...' : 'Refresh Monitoring'}</span>
        </button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-accent-muted">
            <span>Total Pengguna</span>
            <span className="material-symbols-outlined text-[18px] text-accent">group</span>
          </div>
          <div className="text-2xl font-extrabold text-[#302820]">{users.total ?? 0}</div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
              {users.active ?? 0} Aktif
            </span>
            <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-bold">
              {users.inactive ?? 0} Nonaktif
            </span>
            <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-bold">
              {users.activeSessions ?? 0} Sesi
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-accent-muted">
            <span>Data Tersimpan</span>
            <span className="material-symbols-outlined text-[18px] text-accent">database</span>
          </div>
          <div className="text-2xl font-extrabold text-[#302820]">{storage.letters ?? 0} Surat</div>
          <div className="text-[11px] text-accent-muted">
            {storage.templates ?? 0} template • {storage.citizens ?? 0} warga • {storage.activityLogs ?? 0} log
          </div>
        </div>

        <div className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-accent-muted">
            <span>Aktivitas Hari Ini</span>
            <span className="material-symbols-outlined text-[18px] text-accent">bolt</span>
          </div>
          <div className="text-2xl font-extrabold text-[#302820]">{usage.activitiesToday ?? 0}</div>
          <div className="text-[11px] text-accent-muted">
            DB: {formatBytes(storage.dbSizeBytes)} • Backup: {storage.backupsCount ?? 0} file ({formatBytes(storage.backupsBytes)})
          </div>
        </div>

        <div className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-accent-muted">
            <span>Status Server &amp; DB</span>
            <span className="material-symbols-outlined text-[18px] text-emerald-600">dns</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span className="text-base font-extrabold text-emerald-700">
              {server.status === 'online' ? 'Online' : 'Offline'} • SQLite {server.dbStatus === 'healthy' ? 'Sehat' : 'Error'}
            </span>
          </div>
          <div className="text-[11px] text-accent-muted">
            Uptime {formatUptime(server.uptimeSeconds)} • RAM {server.memoryRssMb ?? 0} MB ({server.nodeVersion})
          </div>
        </div>
      </div>

      {/* Growth Chart & Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 rounded-2xl border border-accent-border bg-accent-subtle/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#302820]">Grafik Pertumbuhan &amp; Penggunaan (6 Bulan)</h3>
              <p className="text-[11px] text-accent-muted">Perbandingan pengguna baru, surat dibuat, dan aktivitas sistem.</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-purple-600 inline-block" /> Pengguna
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent inline-block" /> Surat
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Aktivitas
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 pt-3 h-40 items-end">
            {growth.map((item) => {
              const uH = Math.max(4, Math.round(((item.users || 0) / maxGrowthBar) * 100));
              const lH = Math.max(4, Math.round(((item.letters || 0) / maxGrowthBar) * 100));
              const aH = Math.max(4, Math.round(((item.activities || 0) / maxGrowthBar) * 100));
              return (
                <div key={item.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="flex items-end gap-1 h-28 w-full justify-center">
                    <div
                      className="w-2.5 rounded-t bg-purple-600 transition-all"
                      style={{ height: `${uH}%` }}
                      title={`Pengguna baru: ${item.users}`}
                    />
                    <div
                      className="w-2.5 rounded-t bg-accent transition-all"
                      style={{ height: `${lH}%` }}
                      title={`Surat dibuat: ${item.letters}`}
                    />
                    <div
                      className="w-2.5 rounded-t bg-emerald-500 transition-all"
                      style={{ height: `${aH}%` }}
                      title={`Aktivitas: ${item.activities}`}
                    />
                  </div>
                  <div className="text-[10px] font-bold text-accent-dark text-center">{item.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-5 rounded-2xl border border-accent-border bg-accent-subtle/20 p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#302820]">Notifikasi Kesehatan &amp; Kesalahan Sistem</h3>
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>Semua layanan berjalan normal tanpa kesalahan sistem.</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {notifications.map((n, idx) => (
                <div
                  key={`${n.title}-${idx}`}
                  className={`rounded-xl border p-2.5 text-xs ${
                    n.level === 'error'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : n.level === 'warning'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-sky-50 border-sky-200 text-sky-800'
                  }`}
                >
                  <div className="font-bold">{n.title}</div>
                  <div className="text-[11px] opacity-90 mt-0.5">{n.detail}</div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-1 border-t border-accent-border text-[11px] text-accent-muted space-y-0.5">
            <div>Platform: <strong className="text-[#302820]">{server.platform}</strong></div>
            <div>SQLite Journal Mode: <strong className="text-[#302820] uppercase">{server.dbJournalMode}</strong> • Uploads: <strong className="text-[#302820]">{storage.uploadsCount ?? 0} file ({formatBytes(storage.uploadsBytes)})</strong></div>
          </div>
        </div>
      </div>

      {/* Top Usage & Recent Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 rounded-2xl border border-accent-border bg-accent-subtle/20 p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#302820]">Statistik Penggunaan &amp; Petugas Aktif</h3>
          <div className="space-y-1.5">
            {(usage.topActions || []).map((a) => (
              <div key={a.action} className="flex items-center justify-between text-xs bg-white rounded-lg border border-accent-border px-3 py-1.5">
                <span className="font-mono-code font-bold text-accent">{a.action}</span>
                <span className="font-bold text-[#302820]">{a.cnt}x</span>
              </div>
            ))}
          </div>
          {(usage.topOfficers || []).length > 0 && (
            <div className="pt-2 border-t border-accent-border space-y-1.5">
              <div className="text-[11px] font-bold text-accent-muted uppercase">Petugas Paling Aktif</div>
              {usage.topOfficers.map((o) => (
                <div key={`${o.user_name}-${o.user_role}`} className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#302820] truncate">{o.user_name}</span>
                  <span className="text-[11px] font-bold text-accent">{o.cnt} aktivitas</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-7 rounded-2xl border border-accent-border bg-accent-subtle/20 p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#302820]">Aktivitas Terbaru</h3>
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {(usage.recentActivities || []).length === 0 ? (
              <div className="text-xs text-accent-muted py-4 text-center">Belum ada aktivitas tercatat.</div>
            ) : (
              usage.recentActivities.map((log) => (
                <div key={log.id} className="flex items-start justify-between gap-3 bg-white rounded-xl border border-accent-border px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-[#302820] truncate">
                      {log.user_name} <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-accent-soft text-accent ml-1">{log.action}</span>
                    </div>
                    <div className="text-[11px] text-accent-muted truncate mt-0.5">{log.description}</div>
                  </div>
                  <div className="text-[10px] font-mono-code text-accent-muted whitespace-nowrap shrink-0">
                    {log.created_at}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
