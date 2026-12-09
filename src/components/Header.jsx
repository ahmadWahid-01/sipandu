import React, { useState, useEffect } from 'react';
import { InstallAppButton } from './InstallAppButton';

export function Header({ user, onOpenMobile, onQuickSearch }) {
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let lastY = window.scrollY || 0;
    const onScroll = () => {
      const y = window.scrollY || 0;
      if (y > 40 && y > lastY + 4) {
        setHidden(true);
      } else if (y < lastY - 4 || y <= 20) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onQuickSearch) {
      onQuickSearch(query);
    }
  };

  const timeStr = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(now).replace(/\./g, ':');

  const dateStr = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(now);

  return (
    <header
      className={`sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-accent-border px-4 lg:px-7 py-3 flex items-center justify-between gap-4 no-print transition-all duration-300 ease-in-out ${
        hidden ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          onClick={onOpenMobile}
          className="lg:hidden w-10 h-10 rounded-xl border border-accent-border flex items-center justify-center text-accent hover:bg-accent-soft cursor-pointer"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>

        <form onSubmit={handleSubmit} className="relative flex-1 min-w-0 max-w-md hidden sm:block">
          <span className="material-symbols-outlined text-accent-muted text-[20px] absolute left-3.5 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="text"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama pemohon, NIK, atau nomor surat..."
            className="w-full pl-10 pr-4 py-2 bg-accent-subtle border border-accent-border rounded-xl text-sm text-[#302820] placeholder-accent-muted focus:outline-none focus:border-accent focus:bg-white transition-colors"
          />
        </form>
      </div>

      <div className="flex items-center gap-4">
        <InstallAppButton variant="header" />
        {/* Live Clock (Space Mono font matching Nomor Surat) */}
        <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-accent-subtle border border-accent-border">
          <span className="material-symbols-outlined text-[18px] text-accent">schedule</span>
          <div className="leading-tight">
            <div className="font-mono-code text-sm font-bold text-accent tracking-wide">
              {timeStr} <span className="text-[10px] font-semibold">WIB</span>
            </div>
            <div className="text-[10px] text-accent-muted font-medium">{dateStr}</div>
          </div>
        </div>

        {/* User Profile (Name centered with role) */}
        <div className="flex items-center gap-3 pl-4 border-l border-accent-border">
          <div className="hidden sm:flex flex-col items-center justify-center text-center leading-tight">
            <div className="text-sm font-bold text-[#302820]">{user?.full_name}</div>
            <div className="text-[11px] font-semibold text-accent mt-0.5">
              {user?.role === 'super_admin'
                ? 'Super Admin'
                : user?.role === 'admin'
                  ? 'Administrator'
                  : user?.jabatan || 'Perangkat Desa'}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-accent-soft border border-accent-border flex items-center justify-center text-accent font-bold text-sm shrink-0">
            {(user?.full_name || 'A').slice(0, 2).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}
