import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [clearOpen, setClearOpen] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);

  const loadLogs = (page = 1) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (search.trim()) params.set('search', search.trim());
    apiFetch(`/api/logs?${params.toString()}`)
      .then((res) => {
        setLogs(res.logs || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  const handleClearAll = async () => {
    setClearBusy(true);
    setError('');
    try {
      const res = await apiFetch('/api/logs/all', { method: 'DELETE' });
      setClearOpen(false);
      setMsg(`Berhasil menghapus ${res.deleted || 0} catatan log aktivitas.`);
      loadLogs(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setClearBusy(false);
    }
  };

  useEffect(() => {
    loadLogs(1);
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Log Aktivitas Sistem</h1>
          <p className="text-sm text-accent-muted">
            Catatan audit seluruh aktivitas pengguna (Login, Surat, Template, Pengaturan, Backup).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pengguna atau aktivitas..."
            className="px-4 py-2 rounded-xl border border-accent-border bg-white text-sm w-full sm:w-64"
          />
          {logs.length > 0 && (
            <button
              type="button"
              onClick={() => setClearOpen(true)}
              className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
              <span>Hapus Semua</span>
            </button>
          )}
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="bg-white rounded-2xl border border-accent-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-accent-subtle border-b border-accent-border text-[11px] font-bold uppercase text-accent-dark">
                <th className="py-3 px-4">Waktu (WIB)</th>
                <th className="py-3 px-4">Pengguna</th>
                <th className="py-3 px-4">Aktivitas</th>
                <th className="py-3 px-4">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-accent-border">
              {loading ? (
                <tr><td colSpan={4} className="py-8 text-center text-accent-dark">Memuat log aktivitas...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={4} className="py-8 text-center text-accent-dark">Belum ada log aktivitas.</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-accent-subtle">
                    <td className="py-3 px-4 font-mono-code text-xs text-accent-muted whitespace-nowrap">{log.created_at}</td>
                    <td className="py-3 px-4 font-semibold text-[#302820]">
                      {log.user_name}
                      {log.user_role && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-accent-soft text-accent-dark uppercase">
                          {log.user_role}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-lg bg-accent-soft text-accent font-mono-code text-xs font-bold">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-accent-dark">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-accent-border flex items-center justify-between text-xs">
            <span>Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} log)</span>
            <div className="flex gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => loadLogs(pagination.page - 1)}
                className="px-3 py-1 rounded-lg border border-accent-border disabled:opacity-40 cursor-pointer"
              >
                Sebelumnya
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadLogs(pagination.page + 1)}
                className="px-3 py-1 rounded-lg border border-accent-border disabled:opacity-40 cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={clearOpen}
        onClose={() => !clearBusy && setClearOpen(false)}
        onConfirm={handleClearAll}
        title="Hapus Semua Log Aktivitas?"
        description="Seluruh riwayat log aktivitas akan dihapus permanen dan tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus Semua"
        variant="danger"
        loading={clearBusy}
      />
    </div>
  );
}
