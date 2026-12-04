import React, { useState, useEffect } from 'react';
import { apiFetch, BULAN_ID } from '../lib/api';
import { DropdownSelect } from '../components/DropdownSelect';

export function ReportsPage() {
  const now = new Date();
  const [mode, setMode] = useState('bulanan');
  const [date, setDate] = useState(now.toISOString().slice(0, 10));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [templateId, setTemplateId] = useState('');
  const [userId, setUserId] = useState('');
  const [status, setStatus] = useState('Semua');

  const [templates, setTemplates] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/templates?includeInactive=true')
      .then((res) => setTemplates(res.templates || []))
      .catch(() => {});
  }, []);

  const buildParams = () => {
    const p = new URLSearchParams({ mode, status });
    if (mode === 'harian') p.set('date', date);
    if (mode === 'bulanan') {
      p.set('month', month);
      p.set('year', year);
    }
    if (mode === 'tahunan') p.set('year', year);
    if (templateId) p.set('template_id', templateId);
    if (userId) p.set('user_id', userId);
    return p.toString();
  };

  const fetchReport = () => {
    setLoading(true);
    apiFetch(`/api/reports?${buildParams()}`)
      .then(setReport)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReport();
  }, [mode, date, month, year, templateId, userId, status]);

  const handleExportExcel = () => {
    window.location.href = `/api/reports/export?${buildParams()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Laporan Administrasi Persuratan</h1>
          <p className="text-sm text-accent-muted">
            Rekapitulasi harian, bulanan, tahunan, per jenis surat, dan per petugas dari database.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">table_view</span>
            <span>Export Excel (.xlsx)</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-accent-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 no-print">
        <DropdownSelect
          value={mode}
          onChange={setMode}
          ariaLabel="Periode laporan"
          options={[
            { value: 'harian', label: 'Laporan Harian' },
            { value: 'bulanan', label: 'Laporan Bulanan' },
            { value: 'tahunan', label: 'Laporan Tahunan' },
            { value: 'semua', label: 'Semua Periode' }
          ]}
        />

        {mode === 'harian' && (
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-accent-border text-sm"
          />
        )}
        {mode === 'bulanan' && (
          <DropdownSelect
            value={month}
            onChange={setMonth}
            ariaLabel="Bulan laporan"
            options={BULAN_ID.map((b, i) => ({ value: String(i + 1), label: b }))}
          />
        )}
        {(mode === 'bulanan' || mode === 'tahunan') && (
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-2 rounded-xl border border-accent-border text-sm"
          />
        )}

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
          value={userId}
          onChange={setUserId}
          ariaLabel="Filter petugas"
          options={[
            { value: '', label: 'Semua Petugas' },
            ...(report?.officers || []).map((o) => ({ value: String(o.id), label: o.full_name }))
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
      </div>

      {/* Print Header */}
      <div className="hidden print:block text-center mb-4">
        <h2 className="text-lg font-bold uppercase">LAPORAN PELAYANAN ADMINISTRASI PERSURATAN</h2>
        <p className="text-sm">Pemerintah Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-accent-border">
          <div className="text-xs text-accent-muted">Total Surat</div>
          <div className="text-2xl font-extrabold text-[#302820]">{report?.summary?.total ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-accent-border">
          <div className="text-xs text-emerald-700">Diterbitkan</div>
          <div className="text-2xl font-extrabold text-emerald-700">{report?.summary?.diterbitkan ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-accent-border">
          <div className="text-xs text-amber-700">Draft</div>
          <div className="text-2xl font-extrabold text-amber-700">{report?.summary?.draft ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-accent-border">
          <div className="text-xs text-red-700">Dibatalkan</div>
          <div className="text-2xl font-extrabold text-red-700">{report?.summary?.dibatalkan ?? 0}</div>
        </div>
      </div>

      {/* Breakdown by Type & Officer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-accent-border">
          <h3 className="font-bold text-sm text-[#302820] mb-3">Rekapitulasi Berdasarkan Jenis Surat</h3>
          {report?.byType?.length ? (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-accent-border text-accent-dark">
                  <th className="py-2 text-left">Jenis Surat</th>
                  <th className="py-2 text-right">Terbit</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-accent-border">
                {report.byType.map((r) => (
                  <tr key={r.letter_type_name}>
                    <td className="py-2 font-medium">{r.letter_type_name}</td>
                    <td className="py-2 text-right text-emerald-700 font-bold">{r.diterbitkan}</td>
                    <td className="py-2 text-right font-bold">{r.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-accent-dark py-4 text-center">Belum ada data pada periode ini.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-accent-border">
          <h3 className="font-bold text-sm text-[#302820] mb-3">Rekapitulasi Berdasarkan Petugas</h3>
          {report?.byOfficer?.length ? (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-accent-border text-accent-dark">
                  <th className="py-2 text-left">Nama Petugas</th>
                  <th className="py-2 text-right">Terbit</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-accent-border">
                {report.byOfficer.map((o) => (
                  <tr key={o.officer_name}>
                    <td className="py-2 font-medium">{o.officer_name}</td>
                    <td className="py-2 text-right text-emerald-700 font-bold">{o.diterbitkan}</td>
                    <td className="py-2 text-right font-bold">{o.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-accent-dark py-4 text-center">Belum ada data pada periode ini.</p>
          )}
        </div>
      </div>

      {/* Detailed Rows */}
      <div className="bg-white rounded-2xl border border-accent-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-accent-subtle border-b border-accent-border text-accent-dark uppercase">
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">Nomor Surat</th>
                <th className="py-3 px-4">Jenis Surat</th>
                <th className="py-3 px-4">Pemohon</th>
                <th className="py-3 px-4">Petugas</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Tanggal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-accent-border">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center">Memuat laporan...</td></tr>
              ) : !report?.rows?.length ? (
                <tr><td colSpan={7} className="py-8 text-center text-accent-dark">Tidak ada data surat pada periode ini.</td></tr>
              ) : (
                report.rows.map((r, i) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4">{i + 1}</td>
                    <td className="py-2.5 px-4 font-mono-code font-bold">{r.letter_number || 'DRAFT'}</td>
                    <td className="py-2.5 px-4">{r.letter_type_name}</td>
                    <td className="py-2.5 px-4 font-medium">{r.applicant_name}</td>
                    <td className="py-2.5 px-4">{r.officer_name}</td>
                    <td className="py-2.5 px-4 uppercase font-bold">{r.status}</td>
                    <td className="py-2.5 px-4">{r.created_at}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
