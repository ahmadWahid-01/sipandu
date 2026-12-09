import React from 'react';
import { BatikPattern } from './BatikPattern';

const QUICK_LINKS = [
  { id: 'dashboard', label: 'Beranda', icon: 'home' },
  { id: 'buat-surat', label: 'Buat surat', icon: 'edit_document' },
  { id: 'riwayat-surat', label: 'Riwayat surat', icon: 'history_edu' },
  { id: 'peta-wilayah', label: 'Peta wilayah', icon: 'map' }
];

export function AppFooter({ onNavigate, batikPattern = 'kawung', villageLogo, extraPartnerLogos = [], appTitle, copyrightText }) {
  return (
    <footer className="relative z-0 isolate overflow-hidden border-t border-white/20 bg-accent-gradient text-white no-print">
      <BatikPattern
        id="app-footer-batik"
        type={batikPattern}
        opacity={0.1}
        color="var(--accent-contrast)"
        className="absolute inset-0 z-0"
      />
      <div className="relative z-10 mx-auto w-full px-4 pt-8 pb-6 sm:px-7 lg:pt-9 lg:pb-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_1fr_1.2fr] lg:gap-9">
          <section aria-labelledby="footer-brand-title">
            <div className="flex items-center gap-2">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center">
                {villageLogo ? (
                  <img src={villageLogo} alt="Lambang Kabupaten Tuban" className="h-full w-full object-contain" />
                ) : (
                  <img src="/logos/sipandu-mark.png" alt="" className="h-full w-full object-contain" />
                )}
              </div>
              <div>
                <h2 id="footer-brand-title" className="text-base font-extrabold tracking-wide">{appTitle || 'SIPANDU NGIMBANG'}</h2>
                <p className="mt-0.5 text-xs text-accent-on-soft">Pelayanan administrasi desa</p>
              </div>
            </div>

            <address className="mt-5 space-y-1 text-sm not-italic leading-relaxed text-accent-on/85">
              <p className="font-semibold text-white">Pemerintah Desa Ngimbang</p>
              <p>Kecamatan Palang, Kabupaten Tuban</p>
              <p>Jawa Timur, Indonesia</p>
            </address>

          </section>

          <nav aria-label="Menu cepat">
            <h2 className="text-sm font-bold text-white">Menu Cepat</h2>
            <ul className="mt-3 space-y-1.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.id)}
                    className="flex items-center gap-2 rounded-md py-1 text-left text-sm text-accent-on/85 transition-colors hover:text-white cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{link.icon}</span>
                    <span>{link.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="footer-services-title">
            <h2 id="footer-services-title" className="text-sm font-bold text-white">Tentang SIPANDU</h2>
            <p className="mt-3 text-sm leading-relaxed text-accent-on/85">
              Satu ruang untuk mendukung pelayanan persuratan dan administrasi Desa Ngimbang.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Persuratan', 'Arsip Digital', 'Peta Wilayah'].map((label) => (
                <span key={label} className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/90">
                  {label}
                </span>
              ))}
            </div>
          </section>

          <aside className="rounded-2xl border border-white/15 bg-black/10 p-4 shadow-sm backdrop-blur-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">volunteer_activism</span>
              Mitra Kami
            </h2>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <img
                src="/logos/itb-tuban.png"
                alt="Logo Institut Teknologi dan Bisnis Tuban"
                className="h-24 w-24 object-contain"
              />
              <img
                src="/logos/logo-garuda.png"
                alt="Lambang Negara Republik Indonesia"
                className="h-24 w-24 object-contain"
              />
              <img
                src="/logos/biru-kuning.png"
                alt="SIPANDU by Valexy"
                className="h-48 w-48 object-contain brightness-0 invert"
              />
              {extraPartnerLogos.map((logoUrl, idx) => (
                <img
                  key={`${logoUrl}-${idx}`}
                  src={logoUrl}
                  alt={`Logo Mitra ${idx + 1}`}
                  className="h-20 w-20 object-contain rounded-lg bg-white/10 p-1"
                />
              ))}
            </div>
          </aside>
        </div>

        <div className="mt-2 lg:-mt-8 flex justify-start" role="group" aria-label="Logo BerAKHLAK">
          <img
            src="/logos/logo-pendukung.png"
            alt="BerAKHLAK, Bangga Melayani Bangsa, dan Bangga Buatan Indonesia"
            className="h-auto w-full max-w-[500px] object-contain"
          />
        </div>
      </div>

      <div className="relative z-10 flex min-h-[64px] flex-col justify-center gap-1 border-t border-white/20 px-4 py-3 text-xs text-accent-on/85 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p>{copyrightText || `Hak Cipta © ${new Date().getFullYear()} Ahmad Wahid Al A`}</p>
        <p className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">spa</span>
          SIPANDU NGIMBANG · Kecamatan Palang, Kabupaten Tuban
        </p>
      </div>
    </footer>
  );
}
