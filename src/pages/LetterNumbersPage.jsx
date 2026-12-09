import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';

export function LetterNumbersPage({ user }) {
  const [data, setData] = useState(null);
  const [pattern, setPattern] = useState('');
  const [adminYear, setAdminYear] = useState(new Date().getFullYear());
  const [currentNumber, setCurrentNumber] = useState(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const isAdmin = ['admin', 'super_admin'].includes(user?.role);

  const loadData = async (page = 1) => {
    try {
      const res = await apiFetch(`/api/letters/numbers?page=${page}`);
      setData(res);
      setPattern(res.sequence?.pattern || '');
      setAdminYear(res.sequence?.adminYear || new Date().getFullYear());
      setCurrentNumber(res.sequence?.lastSequence || 0);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData(1);
  }, []);

  const handleSaveFormat = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await apiFetch('/api/settings/numbering', {
        method: 'PUT',
        body: JSON.stringify({
          format_pattern: pattern,
          admin_year: Number(adminYear),
          current_number: Number(currentNumber)
        })
      });
      setMsg('Pengaturan penomoran surat berhasil disimpan.');
      loadData(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#302820]">Sistem Penomoran Surat Otomatis</h1>
        <p className="text-sm text-accent-muted">
          Satu urutan penomoran terpusat untuk seluruh jenis surat Desa Ngimbang. Nomor ditetapkan saat surat diterbitkan.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-accent-border shadow-sm">
          <div className="text-xs font-semibold text-accent-dark">Urutan Nomor Terakhir</div>
          <div className="text-3xl font-extrabold font-mono-code text-[#302820] mt-1">
            {String(data?.sequence?.lastSequence || 0).padStart(3, '0')}
          </div>
          <div className="text-xs text-accent-muted mt-1">Nomor yang sudah terpakai</div>
        </div>

        <div className="bg-accent text-white rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-semibold text-accent-on/85">Nomor Urut Berikutnya</div>
          <div className="text-3xl font-extrabold font-mono-code mt-1">
            {String(data?.sequence?.nextSequence || 1).padStart(3, '0')}
          </div>
          <div className="text-xs font-mono-code text-accent-on mt-1 truncate">
            {data?.sequence?.formatted || '470/001/414.303.01/2026'}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-accent-border shadow-sm">
          <div className="text-xs font-semibold text-accent-dark">Periode Tahun Administrasi</div>
          <div className="text-3xl font-extrabold font-mono-code text-[#302820] mt-1">
            {data?.sequence?.adminYear || 2026}
          </div>
          <div className="text-xs text-accent-muted mt-1">Zona waktu: Asia/Jakarta</div>
        </div>
      </div>

      {isAdmin && (
        <form onSubmit={handleSaveFormat} className="bg-white rounded-2xl p-6 border border-accent-border shadow-sm space-y-4">
          <h2 className="font-bold text-base text-[#302820]">Konfigurasi Format Nomor Surat (Administrator)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-accent mb-1">Pola Format Nomor</label>
              <input
                type="text"
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-accent-border font-mono-code text-sm"
              />
              <p className="text-[11px] text-accent-muted mt-1">
                Placeholder: <code>{'{klasifikasi}'}</code>, <code>{'{nomor_3}'}</code> (001), <code>{'{nomor}'}</code> (1),{' '}
                <code>{'{bulan_romawi}'}</code>, <code>{'{tahun}'}</code>.
              </p>
            </div>
            <div>
              <label className="block text-xs font-bold text-accent mb-1">Tahun Administrasi</label>
              <input
                type="number"
                value={adminYear}
                onChange={(e) => setAdminYear(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-accent-border font-mono-code text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-bold cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Format Nomor'}
            </button>
          </div>
        </form>
      )}

      {/* Usage History */}
      <div className="bg-white rounded-2xl border border-accent-border shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-accent-border bg-accent-subtle">
          <h2 className="font-bold text-base text-[#302820]">Riwayat Penggunaan Nomor Surat</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-accent-border text-[11px] font-bold uppercase text-accent-dark">
                <th className="py-3 px-4">Urut</th>
                <th className="py-3 px-4">Nomor Surat</th>
                <th className="py-3 px-4">Jenis Surat</th>
                <th className="py-3 px-4">Pemohon</th>
                <th className="py-3 px-4">Petugas Penerbit</th>
                <th className="py-3 px-4">Waktu Terbit</th>
                <th className="py-3 px-4">Status Nomor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-accent-border text-sm">
              {!data?.logs?.length ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-accent-dark">Belum ada nomor surat yang diterbitkan.</td>
                </tr>
              ) : (
                data.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-accent-subtle">
                    <td className="py-3 px-4 font-mono-code font-bold text-xs">
                      {String(log.sequence_number).padStart(3, '0')}
                    </td>
                    <td className="py-3 px-4 font-mono-code font-bold text-xs text-accent">{log.letter_number}</td>
                    <td className="py-3 px-4">{log.letter_type_name}</td>
                    <td className="py-3 px-4 font-medium">{log.applicant_name}</td>
                    <td className="py-3 px-4 text-xs text-accent-muted">{log.issued_by}</td>
                    <td className="py-3 px-4 text-xs text-accent-muted">{log.issued_at}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          log.status === 'aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {log.status === 'aktif' ? 'DIGUNAKAN' : 'DIBATALKAN (TERKUNCI)'}
                      </span>
                    </td>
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
