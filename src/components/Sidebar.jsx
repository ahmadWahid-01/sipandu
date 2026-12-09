import React from 'react';
import { BatikPattern } from './BatikPattern';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', adminOnly: false },
  { id: 'buat-surat', label: 'Buat Surat', icon: 'edit_document', adminOnly: false },
  { id: 'riwayat-surat', label: 'Riwayat Surat', icon: 'history_edu', adminOnly: false },
  { id: 'jenis-surat', label: 'Jenis Surat', icon: 'category', adminOnly: false },
  { id: 'template-surat', label: 'Template Surat', icon: 'article', adminOnly: false },
  { id: 'nomor-surat', label: 'Nomor Surat', icon: 'pin', adminOnly: false },
  { id: 'peta-wilayah', label: 'Peta Wilayah', icon: 'map', adminOnly: false },
  { id: 'laporan', label: 'Laporan', icon: 'analytics', adminOnly: false },
  { id: 'backup-restore', label: 'Backup & Restore', icon: 'backup', adminOnly: true },
  { id: 'log-aktivitas', label: 'Log Aktivitas', icon: 'receipt_long', adminOnly: true },
  { id: 'manajemen-pengguna', label: 'Manajemen Pengguna', icon: 'group', adminOnly: true },
  { id: 'pengaturan', label: 'Pengaturan', icon: 'settings', adminOnly: true }
];

export function Sidebar({
  activePage,
  onNavigate,
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
  batikPattern = 'kawung',
  villageLogo,
  appTitle = 'SIPANDU',
  menuStatusMap = {}
}) {
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);
  const visibleItems = MENU_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#302820]/40 lg:hidden no-print"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-40 flex flex-col bg-white border-r border-accent-border transition-all duration-200 ease-in-out no-print shrink-0 ${
          collapsed ? 'w-[78px]' : 'w-[264px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Top Batik Kawung Header */}
        <div className="relative overflow-hidden bg-accent-gradient text-white px-3 py-4 shrink-0">
          <BatikPattern id="sidebar-batik" type={batikPattern} opacity={0.14} color="var(--accent-contrast)" className="absolute inset-0" />
          <div className={`relative z-10 flex items-center ${collapsed ? 'flex-col gap-2' : 'justify-between gap-2 px-1'}`}>
            <button
              type="button"
              onClick={collapsed ? onToggleCollapse : undefined}
              title={collapsed ? 'Perluas Sidebar' : undefined}
              aria-label={collapsed ? 'Perluas menu dengan logo desa' : 'Logo SIPANDU Desa Ngimbang'}
              className={`flex items-center gap-3 min-w-0 ${collapsed ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className="w-14 h-14 flex items-center justify-center shrink-0">
                {villageLogo ? (
                  <img src={villageLogo} alt="" className="w-full h-full object-contain p-1" />
                ) : (
                  <img src="/logos/sipandu-mark.png" alt="" className="w-full h-full object-contain p-1" />
                )}
              </div>
              {!collapsed && (
                <div className="min-w-0 text-left">
                  <div className="font-extrabold tracking-tight text-sm leading-tight truncate">{appTitle || 'SIPANDU'}</div>
                  <div className="text-[11px] text-accent-on/85 font-medium truncate">Desa Ngimbang</div>
                </div>
              )}
            </button>

            {!collapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden lg:flex w-8 h-8 rounded-lg items-center justify-center bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
                title="Ciutkan Sidebar"
                aria-label="Ciutkan menu"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleItems.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-accent-dark hover:bg-accent-soft hover:text-accent'
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <span className={`material-symbols-outlined text-[20px] shrink-0 ${active ? 'text-accent-on' : 'text-accent-dark'}`}>
                  {item.icon}
                </span>
                {!collapsed && (
                  <span className="flex-1 flex items-center justify-between gap-1.5 min-w-0">
                    <span className="truncate">{item.label}</span>
                    {menuStatusMap[item.id] === 'maintenance' && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                        Perbaikan
                      </span>
                    )}
                    {menuStatusMap[item.id] === 'coming_soon' && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[9px] font-bold shrink-0">
                        Segera
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-accent-border bg-accent-subtle">
          <button
            onClick={onLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#9B2C2C] hover:bg-[#FEEBC8]/50 transition-colors cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <span className="material-symbols-outlined text-[20px] shrink-0">logout</span>
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
