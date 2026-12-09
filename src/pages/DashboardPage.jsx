import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';
import { BatikPattern } from '../components/BatikPattern';

export function DashboardPage({ user, onNavigate, batikPattern = 'kawung' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const greetingName = user?.role === 'super_admin' ? 'Super Admin' : user?.role === 'admin' ? 'Administrator' : user?.full_name || 'Perangkat Desa';
  const stats = data?.stats || {
    totalSurat: 0,
    suratHariIni: 0,
    suratBulanIni: 0,
    totalJenisSurat: 0,
    suratDiterbitkan: 0,
    suratDibatalkan: 0
  };

  const statCards = [
    { label: 'Total Surat', value: stats.totalSurat, icon: 'folder_copy', accent: 'bg-accent text-white' },
    { label: 'Surat Hari Ini', value: stats.suratHariIni, icon: 'today', accent: 'bg-accent-hover text-white' },
    { label: 'Surat Bulan Ini', value: stats.suratBulanIni, icon: 'calendar_month', accent: 'bg-accent-hover text-white' },
    { label: 'Total Jenis Surat', value: stats.totalJenisSurat, icon: 'category', accent: 'bg-accent-soft text-accent' },
    { label: 'Surat Diterbitkan', value: stats.suratDiterbitkan, icon: 'verified', accent: 'bg-emerald-50 text-emerald-700' },
    { label: 'Surat Dibatalkan', value: stats.suratDibatalkan, icon: 'cancel', accent: 'bg-red-50 text-red-700' }
  ];

  const monthlyMax = Math.max(1, ...(data?.monthlyChart?.map((m) => m.count) || [1]));

  return (
    <div className="space-y-6">
      {/* Greeting & Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-accent-gradient text-white p-6 sm:p-8 shadow-lg">
        <BatikPattern id="banner-batik" type={batikPattern} opacity={0.14} color="var(--accent-contrast)" className="absolute inset-0" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-accent-on mb-3">
              <span className="material-symbols-outlined text-[15px]">waving_hand</span>
              <span>Selamat Datang, {greetingName}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">SIPANDU NGIMBANG</h1>
            <p className="text-accent-on-muted text-sm sm:text-base mt-1 max-w-2xl">
              Sistem Informasi Pelayanan Administrasi Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('buat-surat')}
              className="px-5 py-3 rounded-2xl bg-white hover:bg-accent-soft font-bold text-sm shadow-md transition-colors flex items-center gap-2 cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              <span className="material-symbols-outlined text-[20px]">edit_document</span>
              <span>Buat Surat Baru</span>
            </button>
            <button
              onClick={() => onNavigate('riwayat-surat')}
              className="px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">history_edu</span>
              <span>Riwayat Surat</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6 Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((c) => (
          <div
            key={c.label}
            className="bg-white rounded-2xl p-4 border border-accent-border shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.accent}`}>
                <span className="material-symbols-outlined text-[20px]">{c.icon}</span>
              </div>
            </div>
            <div className="text-2xl font-extrabold text-[#302820]">{loading ? '-' : c.value}</div>
            <div className="text-xs font-medium text-accent-muted mt-0.5">{c.label}</div>
          </div>
        ))}
      </div>

      {/* Numbering Info + Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Monthly Bar Chart */}
        <div className="xl:col-span-2 bg-white rounded-2xl p-6 border border-accent-border shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-bold text-base text-[#302820]">Grafik Jumlah Surat Bulanan</h2>
              <p className="text-xs text-accent-muted">Rekapitulasi pembuatan surat tahun berjalan</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              {new Date().getFullYear()}
            </span>
          </div>

          <div className="h-52 flex items-end justify-between gap-2 pt-4 border-b border-accent-border">
            {(data?.monthlyChart || []).map((item) => {
              const pct = Math.round((item.count / monthlyMax) * 100);
              return (
                <div key={item.month} className="flex-1 flex flex-col items-center gap-1.5 group">
                  <span className="text-[11px] font-bold opacity-80 group-hover:opacity-100" style={{ color: 'var(--accent)' }}>
                    {item.count}
                  </span>
                  <div className="w-full max-w-[32px] h-36 bg-accent-subtle rounded-t-lg flex items-end overflow-hidden">
                    <div
                      className="w-full bg-accent-gradient rounded-t-lg transition-all duration-300"
                      style={{ height: `${Math.max(item.count > 0 ? 8 : 2, pct)}%` }}
                      title={`${item.fullMonth}: ${item.count} surat`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-accent-muted">{item.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Numbering Status + Category Distribution */}
        <div className="space-y-6">
          <div className="relative overflow-hidden bg-white rounded-2xl p-5 border border-accent-border shadow-sm">
            <BatikPattern id="num-batik" type={batikPattern} opacity={0.05} color="var(--accent-muted)" className="absolute inset-0" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm text-[#302820]">Informasi Nomor Surat</h3>
                <button
                  onClick={() => onNavigate('nomor-surat')}
                  className="text-xs font-bold cursor-pointer hover:opacity-70"
                  style={{ color: 'var(--accent)' }}
                >
                  Detail →
                </button>
              </div>
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-accent-subtle border border-accent-border">
                  <div className="text-[11px] text-accent-muted font-medium">Nomor Surat Terakhir</div>
                  <div className="font-mono-code text-sm font-bold text-[#302820] mt-0.5">
                    {data?.numbering?.lastIssued?.letter_number || 'Belum ada surat diterbitkan'}
                  </div>
                </div>
                <div className="p-3 rounded-xl border" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)' }}>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>Nomor Surat Berikutnya</div>
                  <div className="font-mono-code text-sm font-bold mt-0.5" style={{ color: 'var(--accent)' }}>
                    {data?.numbering?.nextFormattedPreview || '470/001/414.303.01/2026'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-accent-border shadow-sm">
            <h3 className="font-bold text-sm text-[#302820] mb-3">Surat Berdasarkan Kategori</h3>
            {data?.categoryChart?.length ? (
              <div className="space-y-2.5">
                {data.categoryChart.map((cat) => {
                  const pct = stats.totalSurat ? Math.round((cat.cnt / stats.totalSurat) * 100) : 0;
                  return (
                    <div key={cat.category}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-[#302820]">{cat.category}</span>
                        <span className="font-bold" style={{ color: 'var(--accent)' }}>{cat.cnt} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-accent-subtle overflow-hidden">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs py-4 text-center" style={{ color: 'var(--accent-hover)' }}>Belum ada data surat tercatat.</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Letters & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-accent-border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-[#302820]">Riwayat Surat Terbaru</h3>
            <button
              onClick={() => onNavigate('riwayat-surat')}
              className="text-xs font-bold cursor-pointer hover:opacity-70"
              style={{ color: 'var(--accent)' }}
            >
              Lihat Semua →
            </button>
          </div>
          {data?.recentLetters?.length ? (
            <div className="divide-y divide-accent-border">
              {data.recentLetters.map((l) => (
                <div key={l.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#302820] truncate">{l.letter_type_name}</div>
                    <div className="text-xs text-accent-muted truncate">
                      {l.applicant_name} • <span className="font-mono-code">{l.letter_number || 'DRAFT'}</span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                      l.status === 'diterbitkan'
                        ? 'bg-emerald-50 text-emerald-700'
                        : l.status === 'dibatalkan'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {l.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-sm" style={{ color: 'var(--accent-hover)' }}>
              Belum ada surat yang dibuat. Klik <strong>Buat Surat Baru</strong> untuk memulai.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-accent-border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-[#302820]">Aktivitas Pengguna Terbaru</h3>
            {['admin', 'super_admin'].includes(user?.role) && (
              <button
                onClick={() => onNavigate('log-aktivitas')}
                className="text-xs font-bold cursor-pointer hover:opacity-70"
                style={{ color: 'var(--accent)' }}
              >
                Lihat Log →
              </button>
            )}
          </div>
          {data?.recentActivities?.length ? (
            <div className="divide-y divide-accent-border">
              {data.recentActivities.map((act) => (
                <div key={act.id} className="py-3 flex items-start gap-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <span className="material-symbols-outlined text-[16px]">history</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#302820]">
                      {act.user_name} <span className="font-normal" style={{ color: 'var(--accent-hover)' }}>• {act.action}</span>
                    </div>
                    <div className="text-xs text-accent-muted mt-0.5">{act.description}</div>
                    <div className="text-[11px] text-accent-muted mt-0.5">{act.created_at}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-sm" style={{ color: 'var(--accent-hover)' }}>Belum ada aktivitas tercatat.</div>
          )}
        </div>
      </div>
    </div>
  );
}
