import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { apiFetch } from './lib/api';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AppFooter } from './components/AppFooter';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ProfileModal } from './components/ProfileModal';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CreateLetterPage } from './pages/CreateLetterPage';
import { LetterHistoryPage } from './pages/LetterHistoryPage';
import { LetterTypesPage } from './pages/LetterTypesPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { LetterNumbersPage } from './pages/LetterNumbersPage';
import { ReportsPage } from './pages/ReportsPage';
import { BackupRestorePage } from './pages/BackupRestorePage';
import { ActivityLogsPage } from './pages/ActivityLogsPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { SettingsPage } from './pages/SettingsPage';
import { MapPage } from './pages/MapPage';
import { normalizeUiFontSize } from './lib/uiPreferences';

const UI_SETTINGS_CACHE_KEY = 'sipandu_ui_preferences_v3';
const SESSION_HINT_KEY = 'sipandu_has_session';
const ACTIVE_PAGE_KEY = 'sipandu_active_page';
const CACHED_UI_SETTING_KEYS = [
  'ui_theme_accent',
  'ui_batik_pattern',
  'ui_login_batik_pattern',
  'ui_font_family',
  'ui_font_size',
  'ui_table_density',
  'ui_sidebar_collapsed',
  'menu_status_json',
  'app_logo_path',
  'app_logos_json',
  'footer_extra_logos_json',
  'global_maintenance_mode',
  'system_banner_enabled',
  'system_banner_text',
  'system_banner_tone',
  'allow_digital_signature',
  'app_title',
  'footer_copyright_text'
];

function readCachedUiSettings() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(UI_SETTINGS_CACHE_KEY) || '{}');
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
    return Object.fromEntries(
      CACHED_UI_SETTING_KEYS
        .filter((key) => typeof stored[key] === 'string')
        .map((key) => [key, stored[key]])
    );
  } catch (error) {
    console.warn('Preferensi tampilan lokal tidak dapat dibaca.', error);
    return {};
  }
}

function cacheUiSettings(settings) {
  const cached = Object.fromEntries(
    CACHED_UI_SETTING_KEYS
      .filter((key) => typeof settings[key] === 'string')
      .map((key) => [key, settings[key]])
  );
  try {
    window.localStorage.setItem(UI_SETTINGS_CACHE_KEY, JSON.stringify(cached));
  } catch (error) {
    console.warn('Preferensi tampilan lokal tidak dapat disimpan.', error);
  }
}

function normalizeHex(hex, fallback = '#593A2B') {
  const clean = String(hex || fallback).replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(clean) ? `#${clean}` : fallback;
}

function adjustHex(hex, amount) {
  const clean = normalizeHex(hex).slice(1);
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function mixHex(base, color, weight) {
  const baseHex = normalizeHex(base).slice(1);
  const colorHex = normalizeHex(color).slice(1);
  const channels = [16, 8, 0].map((shift) => {
    const baseValue = (parseInt(baseHex, 16) >> shift) & 0xff;
    const colorValue = (parseInt(colorHex, 16) >> shift) & 0xff;
    return Math.round(baseValue * (1 - weight) + colorValue * weight);
  });
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function relativeLuminance(hex) {
  const clean = normalizeHex(hex).slice(1);
  const channels = [16, 8, 0].map((shift) => {
    const channel = ((parseInt(clean, 16) >> shift) & 0xff) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function applyUiSettings(s = {}) {
  const accent = normalizeHex(s.ui_theme_accent);
  const luminance = relativeLuminance(accent);
  const accentFill = luminance > 0.18 ? adjustHex(accent, -45) : accent;
  const hover = luminance > 0.18 ? adjustHex(accentFill, 14) : adjustHex(accentFill, 26);
  const soft = mixHex('#FFFFFF', accent, 0.12);
  const subtle = mixHex('#FFFFFF', accent, 0.04);
  const softStrong = mixHex('#FFFFFF', accent, 0.20);
  const border = mixHex('#FFFFFF', accent, 0.24);
  const readableAccent = luminance > 0.18 ? adjustHex(accent, -55) : accent;
  const dark = mixHex(readableAccent, '#302820', 0.35);
  const muted = mixHex('#6E5D4F', readableAccent, 0.35);

  document.documentElement.style.setProperty('--accent', accent);
  document.documentElement.style.setProperty('--accent-fill', accentFill);
  document.documentElement.style.setProperty('--accent-hover', hover);
  document.documentElement.style.setProperty('--accent-soft', soft);
  document.documentElement.style.setProperty('--accent-subtle', subtle);
  document.documentElement.style.setProperty('--accent-soft-strong', softStrong);
  document.documentElement.style.setProperty('--accent-border', border);
  document.documentElement.style.setProperty('--accent-readable', readableAccent);
  document.documentElement.style.setProperty('--accent-dark', dark);
  document.documentElement.style.setProperty('--accent-muted', muted);
  document.documentElement.style.setProperty('--accent-contrast', '#FFFFFF');
  document.documentElement.style.setProperty('--color-dark-brown', accent);
  document.documentElement.style.setProperty('--color-brown', hover);
  document.documentElement.style.setProperty('--color-soft-brown', muted);
  document.documentElement.style.setProperty('--color-cream', soft);
  document.documentElement.style.setProperty('--color-light-bg', subtle);
  document.documentElement.dataset.batikPattern = s.ui_batik_pattern || 'kawung';

  try {
    window.localStorage.setItem('sipandu_css_vars_v1', JSON.stringify({
      '--accent': accent,
      '--accent-fill': accentFill,
      '--accent-hover': hover,
      '--accent-soft': soft,
      '--accent-subtle': subtle,
      '--accent-soft-strong': softStrong,
      '--accent-border': border,
      '--accent-readable': readableAccent,
      '--accent-dark': dark,
      '--accent-muted': muted,
      '--accent-contrast': '#FFFFFF'
    }));
  } catch {}

  const font = s.ui_font_family || 'Plus Jakarta Sans';
  document.body.style.fontFamily = `'${font}', 'Inter', system-ui, sans-serif`;

  const fontSize = normalizeUiFontSize(s.ui_font_size);
  document.documentElement.style.fontSize = `${fontSize}px`;

  document.body.classList.remove('density-compact', 'density-normal', 'density-comfortable');
  document.body.classList.add(`density-${s.ui_table_density || 'normal'}`);
}

export default function App() {
  const [initialUiSettings] = useState(readCachedUiSettings);
  const [hadSession] = useState(() => {
    try {
      return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [activePage, setActivePage] = useState(() => {
    try {
      return window.sessionStorage.getItem(ACTIVE_PAGE_KEY) || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => initialUiSettings.ui_sidebar_collapsed === 'true'
  );
  const [uiSettings, setUiSettings] = useState(initialUiSettings);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsExitPending, setSettingsExitPending] = useState(false);
  const [pageExitPending, setPageExitPending] = useState(false);
  const [superBypassMenu, setSuperBypassMenu] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [switchNotice, setSwitchNotice] = useState(null);
  const settingsDirtyRef = useRef(false);
  const pageDirtyRef = useRef(false);
  const pendingSettingsActionRef = useRef(null);

  // Page-specific state
  const [editLetterId, setEditLetterId] = useState(null);
  const [preselectedTemplateId, setPreselectedTemplateId] = useState(null);
  const [initialTemplateId, setInitialTemplateId] = useState(null);
  const [quickSearch, setQuickSearch] = useState('');

  const applySettingsToApp = useCallback((settings = {}, changedKey) => {
    applyUiSettings(settings);
    setUiSettings(settings);
    cacheUiSettings(settings);
    if (changedKey === 'ui_sidebar_collapsed') {
      setSidebarCollapsed(settings.ui_sidebar_collapsed === 'true');
    }
  }, []);

  const loadAndApplySettings = useCallback(() => {
    apiFetch('/api/settings')
      .then((res) => {
        const s = res.settings || {};
        applySettingsToApp(s);
        setSidebarCollapsed(s.ui_sidebar_collapsed === 'true');
      })
      .catch(() => {});
  }, [applySettingsToApp]);

  useLayoutEffect(() => {
    applyUiSettings(uiSettings);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initializeApp = async () => {
      let authenticatedUser = null;
      try {
        const response = await apiFetch('/api/auth/me');
        authenticatedUser = response.user;
        try {
          window.localStorage.setItem(SESSION_HINT_KEY, authenticatedUser ? '1' : '0');
        } catch {}
      } catch {
        try {
          window.localStorage.removeItem(SESSION_HINT_KEY);
        } catch {}
      }

      try {
        const response = await apiFetch(
          authenticatedUser ? '/api/settings' : '/api/settings/public'
        );
        const settings = response.settings || {};
        if (!cancelled) {
          applySettingsToApp(settings);
          if (authenticatedUser) {
            setSidebarCollapsed(settings.ui_sidebar_collapsed === 'true');
          }
        }
      } catch (error) {
        console.warn('Preferensi tampilan tidak dapat dimuat.', error);
      }

      if (!cancelled) {
        setUser(authenticatedUser);
        setChecking(false);
      }
    };

    initializeApp();
    return () => {
      cancelled = true;
    };
  }, [applySettingsToApp]);

  const handleLoginSuccess = useCallback((u) => {
    setUser(u);
    setActivePage('dashboard');
    try {
      window.localStorage.setItem(SESSION_HINT_KEY, '1');
      window.sessionStorage.setItem(ACTIVE_PAGE_KEY, 'dashboard');
    } catch {}
    loadAndApplySettings();
  }, [loadAndApplySettings]);

  const navigateNow = useCallback((page, opts = {}) => {
    setActivePage(page);
    setSuperBypassMenu(false);
    try {
      window.sessionStorage.setItem(ACTIVE_PAGE_KEY, page);
    } catch {}
    setMobileMenuOpen(false);

    // Reset page-specific state unless explicitly passed
    if (page !== 'buat-surat') {
      setEditLetterId(null);
      setPreselectedTemplateId(null);
    }
    if (page !== 'template-surat') {
      setInitialTemplateId(null);
    }
    if (page !== 'riwayat-surat') {
      setQuickSearch('');
    }

    // Apply opts
    if (opts.editLetterId) setEditLetterId(opts.editLetterId);
    if (opts.preselectedTemplateId) setPreselectedTemplateId(opts.preselectedTemplateId);
    if (opts.initialTemplateId) setInitialTemplateId(opts.initialTemplateId);
    if (opts.quickSearch) setQuickSearch(opts.quickSearch);

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const requestSettingsExit = useCallback((action) => {
    if (activePage === 'pengaturan' && settingsDirtyRef.current) {
      pendingSettingsActionRef.current = action;
      setSettingsExitPending(true);
      return;
    }
    if ((activePage === 'buat-surat' || activePage === 'template-surat') && pageDirtyRef.current) {
      pendingSettingsActionRef.current = action;
      setPageExitPending(true);
      return;
    }
    pageDirtyRef.current = false;
    action();
  }, [activePage]);

  const completeSettingsExit = useCallback(() => {
    const action = pendingSettingsActionRef.current;
    pendingSettingsActionRef.current = null;
    setSettingsExitPending(false);
    setPageExitPending(false);
    settingsDirtyRef.current = false;
    pageDirtyRef.current = false;
    action?.();
  }, []);

  const cancelSettingsExit = useCallback(() => {
    pendingSettingsActionRef.current = null;
    setSettingsExitPending(false);
    setPageExitPending(false);
  }, []);

  const setSettingsDirty = useCallback((dirty) => {
    settingsDirtyRef.current = dirty;
  }, []);

  const setPageDirty = useCallback((dirty) => {
    pageDirtyRef.current = dirty;
  }, []);

  const navigate = useCallback(
    (page, opts = {}) => requestSettingsExit(() => navigateNow(page, opts)),
    [navigateNow, requestSettingsExit]
  );

  const handleLogout = useCallback(() => {
    requestSettingsExit(() => {
      setLogoutError('');
      setLogoutDialogOpen(true);
    });
  }, [requestSettingsExit]);

  const confirmLogout = useCallback(async () => {
    setLogoutBusy(true);
    setLogoutError('');
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      setLogoutDialogOpen(false);
      setUser(null);
      setActivePage('dashboard');
      try {
        window.localStorage.removeItem(SESSION_HINT_KEY);
        window.sessionStorage.removeItem(ACTIVE_PAGE_KEY);
      } catch {}
    } catch (error) {
      setLogoutError(error.message);
    } finally {
      setLogoutBusy(false);
    }
  }, []);

  const handleEditLetter = useCallback(
    (letterId) => navigate('buat-surat', { editLetterId: letterId }),
    [navigate]
  );

  const handleUseTemplate = useCallback(
    (templateId) => navigate('buat-surat', { preselectedTemplateId: templateId }),
    [navigate]
  );

  const handleEditTemplate = useCallback(
    (templateId) => navigate('template-surat', { initialTemplateId: templateId }),
    [navigate]
  );

  const handleQuickSearch = useCallback((q) => {
    if (q && q.trim()) {
      navigate('riwayat-surat', { quickSearch: q.trim() });
    }
  }, [navigate]);

  if (checking) {
    if (!hadSession) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white px-4 py-8 sm:px-8">
          <div className="flex w-full max-w-[1140px] flex-col overflow-hidden rounded-[28px] border border-accent-border bg-white shadow-2xl lg:min-h-[620px] lg:flex-row">
            <div className="hidden lg:flex lg:w-[40%] skeleton-shimmer p-12 flex-col justify-between">
              <div className="space-y-4">
                <div className="h-12 w-44 rounded-2xl bg-white/40" />
                <div className="h-8 w-64 rounded-lg bg-white/40" />
                <div className="h-4 w-56 rounded bg-white/40" />
              </div>
              <div className="h-8 w-48 rounded-lg bg-white/40" />
            </div>
            <div className="flex-1 flex items-center justify-center p-8 sm:p-12">
              <div className="w-full max-w-md space-y-5">
                <div className="h-7 w-48 rounded-lg skeleton-shimmer" />
                <div className="h-4 w-64 rounded skeleton-shimmer" />
                <div className="h-12 w-full rounded-xl skeleton-shimmer" />
                <div className="h-12 w-full rounded-xl skeleton-shimmer" />
                <div className="h-12 w-full rounded-xl skeleton-shimmer" />
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex bg-accent-subtle">
        <div
          className={`hidden lg:flex flex-col border-r border-accent-border bg-white p-3 gap-3 shrink-0 ${
            sidebarCollapsed ? 'w-[78px]' : 'w-[264px]'
          }`}
        >
          <div className="h-[88px] rounded-xl skeleton-shimmer" />
          <div className="space-y-2 mt-1 flex-1">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="h-10 rounded-xl skeleton-shimmer" />
            ))}
          </div>
          <div className="h-11 rounded-xl skeleton-shimmer" />
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-16 border-b border-accent-border bg-white px-6 flex items-center justify-between">
            <div className="h-5 w-48 rounded-lg skeleton-shimmer" />
            <div className="h-9 w-32 rounded-xl skeleton-shimmer" />
          </div>
          <div className="p-4 lg:p-7 space-y-6 flex-1">
            <div className="h-32 rounded-2xl skeleton-shimmer border border-accent-border" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 rounded-2xl bg-white border border-accent-border p-4 space-y-3">
                  <div className="h-4 w-24 rounded skeleton-shimmer" />
                  <div className="h-7 w-16 rounded skeleton-shimmer" />
                </div>
              ))}
            </div>
            <div className="h-64 rounded-2xl bg-white border border-accent-border p-6 space-y-4">
              <div className="h-5 w-40 rounded skeleton-shimmer" />
              <div className="h-4 w-full rounded skeleton-shimmer" />
              <div className="h-4 w-5/6 rounded skeleton-shimmer" />
              <div className="h-4 w-2/3 rounded skeleton-shimmer" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        batikPattern={uiSettings.ui_batik_pattern}
        loginBatikPattern={uiSettings.ui_login_batik_pattern}
      />
    );
  }

  // Guard admin-only pages
  const isAdmin = ['admin', 'super_admin'].includes(user.role);
  const isSuperAdmin = user.role === 'super_admin';
  const adminPages = ['backup-restore', 'log-aktivitas', 'manajemen-pengguna', 'pengaturan'];
  const currentPage = adminPages.includes(activePage) && !isAdmin ? 'dashboard' : activePage;

  let menuStatusMap = {};
  try {
    menuStatusMap = JSON.parse(uiSettings.menu_status_json || '{}') || {};
  } catch {
    menuStatusMap = {};
  }
  let footerExtraLogos = [];
  try {
    const parsedLogos = JSON.parse(uiSettings.footer_extra_logos_json || '[]');
    if (Array.isArray(parsedLogos)) footerExtraLogos = parsedLogos;
  } catch {
    footerExtraLogos = [];
  }
  const activeMenuState = menuStatusMap[currentPage] || 'active';
  const isGlobalMaintenance = uiSettings.global_maintenance_mode === 'true' && !isSuperAdmin;
  const isMenuBlocked =
    isGlobalMaintenance ||
    ((activeMenuState === 'maintenance' || activeMenuState === 'coming_soon') &&
      !(isSuperAdmin && superBypassMenu));
  const bannerEnabled = uiSettings.system_banner_enabled === 'true' && Boolean(String(uiSettings.system_banner_text || '').trim());
  const bannerToneClass =
    uiSettings.system_banner_tone === 'danger'
      ? 'bg-red-50 border-red-200 text-red-800'
      : uiSettings.system_banner_tone === 'warning'
        ? 'bg-amber-50 border-amber-200 text-amber-800'
        : uiSettings.system_banner_tone === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-sky-50 border-sky-200 text-sky-800';

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage user={user} onNavigate={navigate} batikPattern={uiSettings.ui_batik_pattern} />;
      case 'buat-surat':
        return (
          <CreateLetterPage
            editLetterId={editLetterId}
            preselectedTemplateId={preselectedTemplateId}
            onDoneEdit={() => setEditLetterId(null)}
            onNavigate={navigate}
            batikPattern={uiSettings.ui_batik_pattern}
            onDirtyChange={setPageDirty}
          />
        );
      case 'riwayat-surat':
        return (
          <LetterHistoryPage
            initialSearch={quickSearch}
            onEditLetter={handleEditLetter}
          />
        );
      case 'jenis-surat':
        return (
          <LetterTypesPage
            user={user}
            onUseTemplate={handleUseTemplate}
            onEditTemplate={handleEditTemplate}
          />
        );
      case 'template-surat':
        return <TemplatesPage user={user} initialTemplateId={initialTemplateId} onDirtyChange={setPageDirty} />;
      case 'nomor-surat':
        return <LetterNumbersPage user={user} />;
      case 'peta-wilayah':
        return <MapPage />;
      case 'laporan':
        return <ReportsPage />;
      case 'backup-restore':
        return <BackupRestorePage />;
      case 'log-aktivitas':
        return <ActivityLogsPage />;
      case 'manajemen-pengguna':
        return (
          <UserManagementPage
            user={user}
            onUserChange={setUser}
            onSwitchUser={(switchedUser) => {
              setUser(switchedUser);
              setActivePage('dashboard');
              loadAndApplySettings();
              setSwitchNotice({
                username: switchedUser.username,
                fullName: switchedUser.full_name,
                role: switchedUser.role
              });
              setTimeout(() => setSwitchNotice(null), 4000);
            }}
          />
        );
      case 'pengaturan':
        return (
          <SettingsPage
            user={user}
            onSettingsChange={applySettingsToApp}
            onDirtyChange={setSettingsDirty}
            navigationPending={settingsExitPending}
            onConfirmNavigation={completeSettingsExit}
            onCancelNavigation={cancelSettingsExit}
          />
        );
      default:
        return <DashboardPage user={user} onNavigate={navigate} batikPattern={uiSettings.ui_batik_pattern} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-accent-subtle">
      <Sidebar
        activePage={currentPage}
        onNavigate={navigate}
        user={user}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((s) => !s)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
        batikPattern={uiSettings.ui_batik_pattern}
        villageLogo={uiSettings.app_logo_path || uiSettings.logo_path}
        appTitle={uiSettings.app_title}
        menuStatusMap={menuStatusMap}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Header
          user={user}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onNavigate={navigate}
          onQuickSearch={handleQuickSearch}
          onOpenProfile={() => setProfileModalOpen(true)}
        />

        {switchNotice && (
          <div className="fixed top-20 right-5 z-50 max-w-sm rounded-2xl border border-emerald-200 bg-white/95 backdrop-blur-md shadow-2xl p-4 flex items-start gap-3 no-print animate-[popIn_0.2s_ease-out]">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined">swap_horiz</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-extrabold text-[#302820]">Berhasil Beralih Akun</div>
              <p className="text-[11px] text-accent-muted mt-0.5">
                Sekarang Anda masuk sebagai <strong className="text-[#302820]">{switchNotice.fullName}</strong> (@{switchNotice.username}).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSwitchNotice(null)}
              className="text-accent-muted hover:text-[#302820] cursor-pointer text-xs font-bold"
            >
              ×
            </button>
          </div>
        )}

        {bannerEnabled && (
          <div className={`mx-4 lg:mx-7 mt-4 rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 no-print ${bannerToneClass}`}>
            <span className="material-symbols-outlined text-[18px] shrink-0">campaign</span>
            <span>{uiSettings.system_banner_text}</span>
          </div>
        )}

        <main className="relative z-20 flex-1 p-4 lg:p-7">
          {isMenuBlocked ? (
            <div className="relative min-h-[60vh]">
              <div className="relative z-10 blur-sm pointer-events-none select-none opacity-60">
                {renderPage()}
              </div>
              <div
                className={`fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-auto ${
                  sidebarCollapsed ? 'lg:left-[78px]' : 'lg:left-[264px]'
                }`}
              >
                <div className="max-w-md w-full rounded-3xl border border-accent-border bg-white/95 backdrop-blur-md p-7 text-center shadow-2xl space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
                    <span className="material-symbols-outlined text-3xl">
                      {activeMenuState === 'coming_soon' ? 'rocket_launch' : 'build_circle'}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold text-[#302820]">
                    {isGlobalMaintenance
                      ? 'Sistem Sedang Dalam Pemeliharaan'
                      : activeMenuState === 'coming_soon'
                        ? 'Menu Ini Akan Segera Rilis'
                        : 'Menu Sedang Dalam Perbaikan'}
                  </h2>
                  <p className="text-xs text-accent-muted leading-relaxed">
                    {isGlobalMaintenance
                      ? 'Super Admin mengaktifkan mode pemeliharaan global sementara. Silakan coba beberapa saat lagi.'
                      : activeMenuState === 'coming_soon'
                        ? 'Fitur baru sedang disiapkan oleh tim pengembang dan akan segera hadir untuk Anda.'
                        : 'Menu ini sedang dinonaktifkan sementara untuk perbaikan sistem. Silakan gunakan menu lain.'}
                  </p>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => setSuperBypassMenu(true)}
                      className="mt-2 px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                    >
                      Buka Menu (Mode Super Admin)
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative z-10">{renderPage()}</div>
          )}
        </main>

        <AppFooter
          onNavigate={navigate}
          batikPattern={uiSettings.ui_batik_pattern}
          villageLogo={uiSettings.app_logo_path || uiSettings.logo_path}
          extraPartnerLogos={footerExtraLogos}
          appTitle={uiSettings.app_title}
          copyrightText={uiSettings.footer_copyright_text}
        />
      </div>
      <ConfirmDialog
        open={logoutDialogOpen}
        onClose={() => {
          setLogoutDialogOpen(false);
          setLogoutError('');
        }}
        onConfirm={confirmLogout}
        title="Keluar dari SIPANDU?"
        description="Anda akan keluar dari akun saat ini. Pastikan pekerjaan yang sedang dilakukan sudah tersimpan."
        confirmLabel="Ya, logout"
        variant="danger"
        loading={logoutBusy}
        error={logoutError}
      />
      <ConfirmDialog
        open={pageExitPending}
        onClose={cancelSettingsExit}
        onConfirm={completeSettingsExit}
        title="Perubahan Belum Disimpan"
        description="Anda memiliki isian atau perubahan yang belum disimpan. Yakin ingin meninggalkan halaman ini?"
        confirmLabel="Ya, Tinggalkan"
        cancelLabel="Batal (Tetap di Halaman)"
        variant="warning"
      />
      <ProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        onUserUpdated={(updatedUser) => setUser((prev) => ({ ...(prev || {}), ...updatedUser }))}
      />
    </div>
  );
}
