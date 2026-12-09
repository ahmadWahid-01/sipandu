import React, { useState, useEffect, useRef } from 'react';
import { apiFetch, BULAN_ID } from '../lib/api';
import { downloadA4Pdf, downloadA4Png, SCAN_FILTERS, SCAN_FILTER_CSS } from '../lib/pdf';
import { downloadAsWordDoc } from '../lib/wordExport';
import { LetterDocument } from '../components/LetterDocument';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DropdownSelect } from '../components/DropdownSelect';

export function LetterHistoryPage({ initialSearch = '', onEditLetter }) {
  const [letters, setLetters] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [settings, setSettings] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState(initialSearch);
  const [templateId, setTemplateId] = useState('');
  const [status, setStatus] = useState('Semua');
  const [date, setDate] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  // Detail / Preview Modal
  const [detailModal, setDetailModal] = useState(null); // { letter, revisions }
  const [scanFilter, setScanFilter] = useState('magic');
  const [scanPreviewActive, setScanPreviewActive] = useState(false);
  const [downloadConfirm, setDownloadConfirm] = useState(null);
  const [cancelModal, setCancelModal] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState('');
  const docRef = useRef(null);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    Promise.all([apiFetch('/api/templates?includeInactive=true'), apiFetch('/api/settings')])
      .then(([tplRes, setRes]) => {
        setTemplates(tplRes.templates || []);
        setSettings(setRes.settings || {});
      })
      .catch(() => {});
  }, []);

  const fetchLetters = async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search.trim()) params.set('search', search.trim());
      if (templateId) params.set('template_id', templateId);
      if (status !== 'Semua') params.set('status', status);
      if (date) params.set('date', date);
      if (month) params.set('month', month);
      if (year) params.set('year', year);

      const res = await apiFetch(`/api/letters?${params.toString()}`);
      setLetters(res.letters || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLetters(1);
  }, [search, templateId, status, date, month, year]);

  const openDetail = async (id) => {
    try {
      const res = await apiFetch(`/api/letters/${id}`);
      setDetailModal(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmDraftAction = async () => {
    if (!pendingAction) return;
    setActionBusy(true);
    try {
      if (pendingAction.type === 'publish') {
        await apiFetch(`/api/letters/${pendingAction.id}/publish`, { method: 'POST' });
      } else {
        await apiFetch(`/api/letters/${pendingAction.id}`, { method: 'DELETE' });
      }
      setPendingAction(null);
      fetchLetters(pagination.page);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelLetter = async (e) => {
    e.preventDefault();
    if (!cancelModal) return;
    try {
      await apiFetch(`/api/letters/${cancelModal.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason })
      });
      setCancelModal(null);
      setCancelReason('');
      fetchLetters(pagination.page);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDownloadPdf = async () => {
    if (!detailModal?.letter) return;
    const l = detailModal.letter;
    const safeName = (l.applicant_name || 'Surat').replace(/[^a-zA-Z0-9]/g, '_');
    await downloadA4Pdf(docRef.current, `${l.letter_number || 'DRAFT'}-${safeName}.pdf`);
  };

  const handleDownloadScanPdf = async () => {
    if (!detailModal?.letter) return;
    const l = detailModal.letter;
    const safeName = (l.applicant_name || 'Surat').replace(/[^a-zA-Z0-9]/g, '_');
    try {
      await downloadA4Pdf(
        docRef.current,
        `${l.letter_number || 'DRAFT'}-${safeName}-Scan.pdf`,
        { scan: true, scanFilter }
      );
    } catch (err) {
      setError('Gagal mengunduh PDF scan: ' + err.message);
    }
  };

  const handleDownloadPng = async () => {
    if (!detailModal?.letter) return;
    const l = detailModal.letter;
    const safeName = (l.applicant_name || 'Surat').replace(/[^a-zA-Z0-9]/g, '_');
    await downloadA4Png(docRef.current, `${l.letter_number || 'DRAFT'}-${safeName}.png`);
  };

  const handleDownloadWord = async () => {
    if (!detailModal?.letter) return;
    const l = detailModal.letter;
    const safeName = (l.applicant_name || 'Surat').replace(/[^a-zA-Z0-9]/g, '_');
    try {
      await downloadAsWordDoc(docRef.current, `${l.letter_number || 'DRAFT'}-${safeName}.doc`);
    } catch (err) {
      setError('Gagal mengekspor ke Word: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 print-page-scope">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Riwayat & Arsip Surat</h1>
          <p className="text-sm text-accent-muted">
            Kelola arsip surat digital Desa Ngimbang, cetak ulang, unduh PDF, atau edit revisi surat.
          </p>
        </div>
        <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-accent-soft text-accent self-start">
          Total Arsip: {pagination.total} Surat
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm no-print">{error}</div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-accent-border shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 no-print">
        <div className="lg:col-span-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIK, atau nomor surat..."
            className="w-full px-3.5 py-2 rounded-xl border border-accent-border bg-accent-subtle text-sm focus:outline-none focus:border-accent"
          />
        </div>
        <DropdownSelect
          value={templateId}
          onChange={setTemplateId}
          ariaLabel="Filter jenis surat"
          options={[
            { value: '', label: 'Semua Jenis Surat' },
            ...templates.map((t) => ({ value: String(t.id), label: t.name }))
          ]}
        />
        <DropdownSelect
          value={status}
          onChange={setStatus}
          ariaLabel="Filter status"
          options={[
            { value: 'Semua', label: 'Semua Status' },
            { value: 'diterbitkan', label: 'Diterbitkan' },
            { value: 'draft', label: 'Draft' },
            { value: 'dibatalkan', label: 'Dibatalkan' }
          ]}
        />
        <DropdownSelect
          value={month}
          onChange={setMonth}
          ariaLabel="Filter bulan"
          options={[
            { value: '', label: 'Semua Bulan' },
            ...BULAN_ID.map((b, idx) => ({ value: String(idx + 1), label: b }))
          ]}
        />
        <div className="flex gap-2">
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Tahun (2026)"
            className="w-full px-3 py-2 rounded-xl border border-accent-border bg-accent-subtle text-sm"
          />
          {(search || templateId || status !== 'Semua' || date || month || year) && (
            <button
              onClick={() => {
                setSearch('');
                setTemplateId('');
                setStatus('Semua');
                setDate('');
                setMonth('');
                setYear('');
              }}
              className="px-3 py-2 rounded-xl bg-accent-soft text-accent text-xs font-bold cursor-pointer"
              title="Reset Filter"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-accent-border shadow-sm overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-accent-subtle border-b border-accent-border text-[11px] font-bold uppercase tracking-wider text-accent-dark">
                <th className="py-3.5 px-4">No</th>
                <th className="py-3.5 px-4">Nomor Surat</th>
                <th className="py-3.5 px-4">Jenis Surat</th>
                <th className="py-3.5 px-4">Nama Pemohon</th>
                <th className="py-3.5 px-4">NIK</th>
                <th className="py-3.5 px-4">Tanggal Dibuat</th>
                <th className="py-3.5 px-4">Petugas</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-accent-border text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-accent-dark">Memuat data surat...</td>
                </tr>
              ) : letters.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-accent-dark">Tidak ada data surat ditemukan.</td>
                </tr>
              ) : (
                letters.map((l, idx) => (
                  <tr key={l.id} className="hover:bg-accent-subtle transition-colors">
                    <td className="py-3 px-4 text-xs text-accent-muted">
                      {(pagination.page - 1) * 15 + idx + 1}
                    </td>
                    <td className="py-3 px-4 font-mono-code text-xs font-bold text-[#302820]">
                      {l.letter_number || <span className="text-amber-700 italic">Belum Bernomor</span>}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#302820]">{l.letter_type_name}</td>
                    <td className="py-3 px-4 font-semibold text-[#302820]">{l.applicant_name}</td>
                    <td className="py-3 px-4 font-mono-code text-xs text-accent-muted">{l.applicant_nik}</td>
                    <td className="py-3 px-4 text-xs text-accent-muted">{l.created_at}</td>
                    <td className="py-3 px-4 text-xs text-accent-dark">{l.officer_name}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          l.status === 'diterbitkan'
                            ? 'bg-emerald-50 text-emerald-700'
                            : l.status === 'dibatalkan'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {l.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openDetail(l.id)}
                          title="Preview / Cetak / PDF"
                          className="p-1.5 rounded-lg text-accent hover:bg-accent-soft cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                        </button>
                        {l.status !== 'dibatalkan' && (
                          <button
                            onClick={() => onEditLetter(l.id)}
                            title="Edit Surat"
                            className="p-1.5 rounded-lg text-accent-dark hover:bg-accent-soft cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                        )}
                        {l.status === 'draft' && (
                          <>
                            <button
                              onClick={() => setPendingAction({ id: l.id, type: 'publish' })}
                              title="Terbitkan Surat"
                              className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[18px]">verified</span>
                            </button>
                            <button
                              onClick={() => setPendingAction({ id: l.id, type: 'delete' })}
                              title="Hapus Draft"
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </>
                        )}
                        {l.status === 'diterbitkan' && (
                          <button
                            onClick={() => setCancelModal(l)}
                            title="Batalkan Surat"
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">block</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-accent-border flex items-center justify-between text-xs">
            <span className="text-accent-muted">
              Halaman {pagination.page} dari {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchLetters(pagination.page - 1)}
                className="px-3 py-1.5 rounded-lg border border-accent-border disabled:opacity-40 cursor-pointer"
              >
                Sebelumnya
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchLetters(pagination.page + 1)}
                className="px-3 py-1.5 rounded-lg border border-accent-border disabled:opacity-40 cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail & Print/PDF Modal */}
      <Modal
        open={!!detailModal}
        onClose={() => setDetailModal(null)}
        title={`Detail & Arsip Surat - ${detailModal?.letter?.letter_number || 'Draft'}`}
        maxWidth="max-w-5xl"
        printable
      >
        {detailModal?.letter && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-accent-border no-print">
              <div className="text-xs text-accent-muted space-y-0.5">
                <div>
                  Jenis: <strong className="text-[#302820]">{detailModal.letter.letter_type_name}</strong> • Petugas:{' '}
                  <strong>{detailModal.letter.officer_name}</strong>
                </div>
                {detailModal.letter.status === 'dibatalkan' && (
                  <div className="text-red-700 font-semibold">
                    Dibatalkan pada {detailModal.letter.cancelled_at}: {detailModal.letter.cancel_reason}
                  </div>
                )}
              </div>
              <div className="export-actions-bar">
                <button
                  onClick={() => setDownloadConfirm({ type: 'pdf', label: 'PDF (A4)' })}
                  className="px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">picture_as_pdf</span>
                  <span>PDF</span>
                </button>
                <div className="inline-flex items-center gap-1 rounded-xl border border-accent-border bg-accent-subtle px-1.5 py-0.5 shrink-0">
                  <select
                    value={scanFilter}
                    onChange={(e) => {
                      setScanFilter(e.target.value);
                      setScanPreviewActive(true);
                    }}
                    aria-label="Filter hasil scan"
                    className="rounded-lg border border-accent-border bg-white px-2 py-1 text-xs font-semibold text-[#302820] focus:outline-none focus:border-accent cursor-pointer"
                  >
                    {SCAN_FILTERS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setScanPreviewActive((v) => !v)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      scanPreviewActive
                        ? 'bg-amber-600 text-white'
                        : 'bg-white text-accent border border-accent-border hover:bg-accent-soft'
                    }`}
                  >
                    {scanPreviewActive ? 'Scan: ON' : 'Preview'}
                  </button>
                  <button
                    onClick={() => setDownloadConfirm({ type: 'scan', label: `PDF Scan (${SCAN_FILTERS.find((f) => f.value === scanFilter)?.label || scanFilter})` })}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-900 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">document_scanner</span>
                    <span>Scan</span>
                  </button>
                </div>
                <button
                  onClick={() => setDownloadConfirm({ type: 'png', label: 'Gambar PNG' })}
                  className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">image</span>
                  <span>PNG</span>
                </button>
                <button
                  onClick={() => setDownloadConfirm({ type: 'word', label: 'Dokumen Word (.doc)' })}
                  className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">description</span>
                  <span>Edit Word</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-accent-soft border border-accent-border text-accent text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">print</span>
                  <span>Cetak</span>
                </button>
              </div>
            </div>

            {detailModal.revisions?.length > 0 && (
              <div className="p-3 rounded-xl bg-accent-subtle border border-accent-border text-xs no-print">
                <div className="font-bold text-accent mb-1">Riwayat Revisi ({detailModal.revisions.length}):</div>
                <ul className="space-y-1 text-accent-muted">
                  {detailModal.revisions.map((rev) => (
                    <li key={rev.id}>
                      • <strong>{rev.created_at}</strong> oleh {rev.user_name}: {rev.note}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="overflow-auto bg-neutral-200 p-4 rounded-xl print-only-container">
              <div style={{ filter: scanPreviewActive ? (SCAN_FILTER_CSS[scanFilter] || 'none') : 'none' }}>
                <LetterDocument
                  ref={docRef}
                  settings={settings}
                  title={detailModal.letter.template_snapshot?.title || detailModal.letter.letter_type_name}
                  letterNumber={detailModal.letter.letter_number || 'DRAFT / BELUM DITERBITKAN'}
                  dateStr={detailModal.letter.published_date_str}
                  bodyHtml={detailModal.letter.rendered_html}
                  signatureMode={detailModal.letter.signature_mode}
                  styleConfig={detailModal.letter.template_snapshot?.style_config || {}}
                  status={detailModal.letter.status}
                  templateCode={detailModal.letter.template_code || ''}
                  applicantName={detailModal.letter.applicant_name || ''}
                  applicantSignature={detailModal.letter.extra_data?.ttd_pengusul || ''}
                />
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={!!cancelModal}
        onClose={() => setCancelModal(null)}
        title="Konfirmasi Pembatalan Surat"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCancelLetter} className="space-y-4">
          <p className="text-sm text-accent-dark">
            Anda akan membatalkan surat nomor{' '}
            <strong className="font-mono-code">{cancelModal?.letter_number}</strong>. Nomor surat ini akan tetap
            tercatat dalam riwayat dan tidak dapat digunakan kembali.
          </p>
          <div>
            <label className="block text-xs font-bold text-accent mb-1">Alasan Pembatalan *</label>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Kesalahan pengajuan pemohon / dokumen diganti"
              className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelModal(null)}
              className="px-4 py-2 rounded-xl border border-accent-border text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
            >
              Ya, Batalkan Surat
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={!!pendingAction}
        onClose={() => {
          if (!actionBusy) setPendingAction(null);
        }}
        onConfirm={handleConfirmDraftAction}
        title={pendingAction?.type === 'publish' ? 'Terbitkan surat ini?' : 'Hapus draft surat?'}
        description={
          pendingAction?.type === 'publish'
            ? 'Surat akan diterbitkan dan mendapatkan nomor surat resmi secara otomatis.'
            : 'Draft surat ini akan dihapus secara permanen dan tidak dapat dipulihkan.'
        }
        confirmLabel={pendingAction?.type === 'publish' ? 'Terbitkan surat' : 'Hapus draft'}
        variant={pendingAction?.type === 'publish' ? 'primary' : 'danger'}
        loading={actionBusy}
        error={error}
      />
      <ConfirmDialog
        open={!!downloadConfirm}
        onClose={() => setDownloadConfirm(null)}
        onConfirm={() => {
          const t = downloadConfirm?.type;
          setDownloadConfirm(null);
          if (t === 'pdf') handleDownloadPdf();
          else if (t === 'scan') handleDownloadScanPdf();
          else if (t === 'png') handleDownloadPng();
          else if (t === 'word') handleDownloadWord();
        }}
        title="Konfirmasi Unduh Dokumen"
        description={`Yakin ingin mengunduh file ${downloadConfirm?.label || 'dokumen'} ini?`}
        confirmLabel="Ya, Unduh"
        cancelLabel="Batal"
      />
    </div>
  );
}
