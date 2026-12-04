import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';

export function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const loadLogs = (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (search.trim()) params.set('search', search.trim());
    apiFetch(`/api/logs?${params.toString()}`)
      .then((res) => {
        setLogs(res.logs || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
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
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama pengguna atau aktivitas..."
          className="px-4 py-2 rounded-xl border border-accent-border bg-white text-sm w-full sm:w-72"
        />
      </div>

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
    </div>
  );
}
