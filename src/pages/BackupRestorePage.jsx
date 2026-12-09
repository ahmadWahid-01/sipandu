import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function BackupRestorePage() {
  const [backups, setBackups] = useState([]);
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [intervalHours, setIntervalHours] = useState(24);
  const [lastAuto, setLastAuto] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [clearAllBusy, setClearAllBusy] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [uploadRestoreFile, setUploadRestoreFile] = useState(null);
  const [uploadRestoreBusy, setUploadRestoreBusy] = useState(false);
  const [uploadRestoreError, setUploadRestoreError] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadBackups = () => {
    setLoading(true);
    apiFetch('/api/backup')
      .then((res) => {
        setBackups(res.backups || []);
        setAutoEnabled(!!res.schedule?.auto_backup_enabled);
        setIntervalHours(res.schedule?.auto_backup_interval_hours || 24);
        setLastAuto(res.schedule?.last_auto_backup_at || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBackups();
  }, []);

  const handleCreateBackup = async () => {
    setCreating(true);
    setMsg('');
    setError('');
    try {
      const res = await apiFetch('/api/backup/create', { method: 'POST' });
      setMsg(`Backup berhasil dibuat: ${res.filename}`);
      loadBackups();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteBackup = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError('');
    setMsg('');
    setError('');
    try {
      await apiFetch(`/api/backup/${encodeURIComponent(deleteTarget.filename)}`, { method: 'DELETE' });
      setMsg(`File backup ${deleteTarget.filename} berhasil dihapus.`);
      setDeleteTarget(null);
      loadBackups();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await apiFetch('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({
          auto_backup_enabled: autoEnabled ? 'true' : 'false',
          auto_backup_interval_hours: String(intervalHours)
        })
      });
      setMsg('Pengaturan jadwal backup otomatis berhasil disimpan.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmRestore = async (e) => {
    e.preventDefault();
    if (confirmText !== 'RESTORE') {
      setError('Ketik kata RESTORE dengan huruf kapital untuk konfirmasi.');
      return;
    }
    setError('');
    try {
      const res = await apiFetch(`/api/backup/restore/${encodeURIComponent(restoreTarget.filename)}`, {
        method: 'POST'
      });
      setRestoreTarget(null);
      setConfirmText('');
      setMsg(res.message);
      loadBackups();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadRestore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadRestoreError('');
    setUploadRestoreFile(file);
    e.target.value = '';
  };

  const confirmUploadRestore = async () => {
    if (!uploadRestoreFile) return;
    const fd = new FormData();
    fd.append('file', uploadRestoreFile);
    setUploadRestoreBusy(true);
    setUploadRestoreError('');
    try {
      const res = await apiFetch('/api/backup/upload-restore', { method: 'POST', body: fd });
      setUploadRestoreFile(null);
      setMsg(res.message);
      loadBackups();
    } catch (err) {
      setUploadRestoreError(err.message);
    } finally {
      setUploadRestoreBusy(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Backup & Restore Database</h1>
          <p className="text-sm text-accent-muted">
            Cadangkan seluruh database surat, template, pengaturan, dan file aset Desa Ngimbang dalam format ZIP.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {backups.length > 0 && (
            <button
              type="button"
              onClick={() => setClearAllOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
              <span>Hapus Semua</span>
            </button>
          )}
          <label className="px-4 py-2.5 rounded-xl border border-accent-border bg-white hover:bg-accent-soft text-xs font-bold text-accent cursor-pointer flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            <span>Restore dari File (.zip)</span>
            <input type="file" accept=".zip" onChange={handleUploadRestore} className="hidden" />
          </label>
          <button
            onClick={handleCreateBackup}
            disabled={creating}
            className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">backup</span>
            <span>{creating ? 'Membuat Backup...' : 'Buat Backup Sekarang'}</span>
          </button>
        </div>
      </div>

      {msg && <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}
      {error && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      {/* Auto Backup Schedule */}
      <form onSubmit={handleSaveSchedule} className="bg-white rounded-2xl p-5 border border-accent-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="auto-backup"
            checked={autoEnabled}
            onChange={(e) => setAutoEnabled(e.target.checked)}
            className="w-4 h-4 accent-theme"
          />
          <label htmlFor="auto-backup" className="text-sm font-bold text-[#302820] cursor-pointer">
            Aktifkan Backup Otomatis Terjadwal
          </label>
          {lastAuto && (
            <span className="text-xs text-accent-muted">(Terakhir: {new Date(lastAuto).toLocaleString('id-ID')})</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-accent-muted">Interval (jam):</span>
          <input
            type="number"
            min={1}
            max={720}
            value={intervalHours}
            onChange={(e) => setIntervalHours(Number(e.target.value))}
            className="w-20 px-3 py-1.5 rounded-xl border border-accent-border text-sm font-mono-code"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-accent-soft hover:bg-accent-soft-strong text-accent text-xs font-bold cursor-pointer"
          >
            Simpan Jadwal
          </button>
        </div>
      </form>

      {/* Backup List */}
      <div className="bg-white rounded-2xl border border-accent-border overflow-hidden">
        <div className="px-6 py-4 border-b border-accent-border bg-accent-subtle">
          <h2 className="font-bold text-base text-[#302820]">Daftar File Backup Tersimpan</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-accent-border text-[11px] font-bold uppercase text-accent-dark">
                <th className="py-3 px-4">Nama File Backup</th>
                <th className="py-3 px-4">Ukuran</th>
                <th className="py-3 px-4">Waktu Dibuat</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-accent-border">
              {loading ? (
                <tr><td colSpan={4} className="py-8 text-center text-accent-dark">Memuat daftar backup...</td></tr>
              ) : backups.length === 0 ? (
                <tr><td colSpan={4} className="py-8 text-center text-accent-dark">Belum ada file backup.</td></tr>
              ) : (
                backups.map((b) => (
                  <tr key={b.filename} className="hover:bg-accent-subtle">
                    <td className="py-3 px-4 font-mono-code text-xs font-bold text-[#302820]">{b.filename}</td>
                    <td className="py-3 px-4 text-xs text-accent-muted">{formatBytes(b.size)}</td>
                    <td className="py-3 px-4 text-xs text-accent-muted">
                      {new Date(b.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex gap-2">
                        <a
                          href={`/api/backup/download/${encodeURIComponent(b.filename)}`}
                          className="px-3 py-1.5 rounded-lg bg-accent-soft text-accent text-xs font-bold hover:bg-accent-soft-strong"
                        >
                          Download
                        </a>
                        <button
                          onClick={() => {
                            setRestoreTarget(b);
                            setConfirmText('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                        >
                          Restore
                        </button>
                        <button
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(b);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-bold hover:bg-red-100 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={!!restoreTarget}
        onClose={() => setRestoreTarget(null)}
        title="Konfirmasi Restore Database"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmRestore} className="space-y-4">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            <strong>Peringatan:</strong> Restore akan mengganti seluruh database aktif dengan data dari{' '}
            <span className="font-mono-code font-bold">{restoreTarget?.filename}</span>. Sistem akan otomatis membuat
            backup pengaman sebelum menimpa data.
          </div>
          <div>
            <label className="block text-xs font-bold text-accent mb-1">
              Ketik <code className="font-mono-code bg-accent-soft px-1.5 py-0.5 rounded">RESTORE</code> untuk melanjutkan:
            </label>
            <input
              type="text"
              required
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="RESTORE"
              className="w-full px-3.5 py-2 rounded-xl border border-accent-border font-mono-code text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRestoreTarget(null)}
              className="px-4 py-2 rounded-xl border border-accent-border text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
            >
              Pulihkan Database
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={!!uploadRestoreFile}
        onClose={() => {
          if (!uploadRestoreBusy) setUploadRestoreFile(null);
        }}
        onConfirm={confirmUploadRestore}
        title="Pulihkan database dari file?"
        description={`Database akan dipulihkan dari “${uploadRestoreFile?.name || ''}”. Data aktif saat ini akan dicadangkan terlebih dahulu.`}
        detail="Pastikan file ZIP merupakan backup SIPANDU yang valid."
        confirmLabel="Pulihkan database"
        variant="danger"
        loading={uploadRestoreBusy}
        error={uploadRestoreError}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => {
          if (!deleteBusy) {
            setDeleteTarget(null);
            setDeleteError('');
          }
        }}
        onConfirm={handleDeleteBackup}
        title="Hapus file backup?"
        description={`File “${deleteTarget?.filename || ''}” akan dihapus permanen dan tidak dapat dipulihkan.`}
        detail="Pastikan file tersebut sudah tidak diperlukan sebelum melanjutkan."
        confirmLabel="Hapus file backup"
        variant="danger"
        loading={deleteBusy}
        error={deleteError}
      />
      <ConfirmDialog
        open={clearAllOpen}
        onClose={() => !clearAllBusy && setClearAllOpen(false)}
        onConfirm={async () => {
          setClearAllBusy(true);
          setError('');
          try {
            const res = await apiFetch('/api/backup/all', { method: 'DELETE' });
            setClearAllOpen(false);
            setMsg(`Berhasil menghapus ${res.deleted || 0} file backup.`);
            loadBackups();
          } catch (err) {
            setError(err.message);
          } finally {
            setClearAllBusy(false);
          }
        }}
        title="Hapus Semua File Backup?"
        description="Seluruh file cadangan (.zip) di server akan dihapus permanen dan tidak dapat dipulihkan."
        confirmLabel="Ya, Hapus Semua"
        variant="danger"
        loading={clearAllBusy}
      />
    </div>
  );
}
