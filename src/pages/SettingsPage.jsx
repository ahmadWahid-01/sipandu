import React, { useState, useEffect, useRef } from 'react';
import { apiFetch, BULAN_ID, formatTanggalIndonesia } from '../lib/api';
import { Modal } from '../components/Modal';
import { DropdownSelect } from '../components/DropdownSelect';
import { BatikPattern } from '../components/BatikPattern';
import { NUSANTARA_BATIK_THEMES, isNusantaraBatikTheme } from '../components/BatikNusantaraSvg';
import { KopSurat } from '../components/KopSurat';
import { SignatureBlock, DualSignatureBlock, SIGNATURE_EFFECTS, STAMP_EFFECTS, getSignatureFilterStyle, getStampFilterStyle } from '../components/SignatureBlock';
import { SignaturePadModal } from '../components/SignaturePadModal';
import { SuccessToastPopup } from '../components/SuccessToastPopup';
import { SuperAdminMonitoring } from '../components/SuperAdminMonitoring';
import { normalizeUiFontSize } from '../lib/uiPreferences';

const THEME_PRESETS = [
  { name: 'Cokelat Klasik', color: '#593A2B' },
  { name: 'Biru Dongker', color: '#2B2D5A' },
  { name: 'Merah Marun', color: '#8B1E24' },
  { name: 'Ungu Elegan', color: '#5B2C6F' },
  { name: 'Hijau Zamrud', color: '#1E5631' },
  { name: 'Biru Samudra', color: '#1A4D6E' },
  { name: 'Kuning Emas', color: '#B8860B' },
  { name: 'Oranye Batik', color: '#C0581A' },
  { name: 'Teal Daun', color: '#0D6E6E' },
  { name: 'Merah Kasih', color: '#8B2252' },
  { name: 'Abu Profesional', color: '#374151' },
  { name: 'Biru Langit', color: '#1E6FA8' },
  { name: 'Hijau Daun', color: '#2D6A4F' },
  { name: 'Kuning Pastel', color: '#A67C00' }
];

const BATIK_PATTERNS = [
  { value: 'kawung', label: 'Kawung' },
  { value: 'mega-mendung', label: 'Mega Mendung' },
  { value: 'parang', label: 'Parang' },
  { value: 'sekar-jagad', label: 'Sekar Jagad' },
  { value: 'fauna', label: 'Fauna (Kupu-kupu)' },
  { value: 'ceplok', label: 'Ceplok' },
  { value: 'truntum', label: 'Truntum' }
];

const LOGIN_BATIK_PATTERNS = NUSANTARA_BATIK_THEMES.map(({ value, label }) => ({ value, label }));

const KADES_DEGREES = [
  'S.H.',
  'S.H.I.',
  'S.H., M.H.',
  'S.E.',
  'S.E., M.M.',
  'S.Pd.',
  'S.Pd.I.',
  'S.Ag.',
  'S.Kom.',
  'S.T.',
  'S.IP.',
  'S.Sos.',
  'S.Si.',
  'S.P.',
  'S.Pt.',
  'S.Kep.',
  'S.Kes.',
  'M.Pd.',
  'M.Si.',
  'M.Kom.'
];

function settingsDiffer(current, saved) {
  const keys = new Set([...Object.keys(current || {}), ...Object.keys(saved || {})]);
  return [...keys].some((key) => String(current?.[key] ?? '') !== String(saved?.[key] ?? ''));
}

function getJakartaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function toIsoDate({ year, month, day }) {
  return `${year}-${month}-${day}`;
}

export function SettingsPage({
  user,
  onSettingsChange,
  onDirtyChange,
  navigationPending,
  onConfirmNavigation,
  onCancelNavigation
}) {
  const [settings, setSettings] = useState({});
  const [savedSettings, setSavedSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sigPadTarget, setSigPadTarget] = useState(null);
  const [previewTemplates, setPreviewTemplates] = useState([]);
  const [previewTemplateId, setPreviewTemplateId] = useState('');
  const [activeTab, setActiveTab] = useState('identitas');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const { year, month } = getJakartaDateParts();
    return new Date(Number(year), Number(month) - 1, 1);
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [degreeSearch, setDegreeSearch] = useState('');
  const [degreeDropdownOpen, setDegreeDropdownOpen] = useState(false);
  const degreePickerRef = useRef(null);

  const isAdmin = ['admin', 'super_admin'].includes(user?.role);
  const isSuperAdmin = user?.role === 'super_admin';
  const signatureAreaHeight = Math.max(
    40,
    Math.min(180, Number(settings.signature_area_height) || 85)
  );
  const previewTemplate = previewTemplates.find(
    (template) => String(template.id) === String(previewTemplateId)
  );
  const previewFontFamily =
    previewTemplate?.style_config?.fontFamily || settings.default_font_family || 'Times New Roman';
  const filteredKadesDegrees = KADES_DEGREES.filter((degree) =>
    degree.toLowerCase().includes(degreeSearch.trim().toLowerCase())
  );
  const todayISO = toIsoDate(getJakartaDateParts());
  const calendarYear = calendarMonth.getFullYear();
  const calendarMonthIndex = calendarMonth.getMonth();
  const calendarDaysInMonth = new Date(calendarYear, calendarMonthIndex + 1, 0).getDate();
  const calendarStartOffset = new Date(calendarYear, calendarMonthIndex, 1).getDay();
  const calendarCells = Array.from(
    { length: Math.ceil((calendarStartOffset + calendarDaysInMonth) / 7) * 7 },
    (_, index) => {
      const day = index - calendarStartOffset + 1;
      return day < 1 || day > calendarDaysInMonth
        ? null
        : toIsoDate({
            year: String(calendarYear),
            month: String(calendarMonthIndex + 1).padStart(2, '0'),
            day: String(day).padStart(2, '0')
          });
    }
  );
  const effectiveLetterDate =
    settings.date_override_enabled === 'true' && settings.date_override_value
      ? settings.date_override_value
      : todayISO;
  const renderTemplateSelector = () => (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label className="mb-1 block text-xs font-bold text-accent">Pilih template untuk pratinjau</label>
        <DropdownSelect
          value={previewTemplateId}
          onChange={setPreviewTemplateId}
          ariaLabel="Pilih template untuk pratinjau pengaturan"
          searchable
          placeholder={previewTemplates.length ? 'Pilih template' : 'Belum ada template'}
          options={previewTemplates.map((template) => ({
            value: String(template.id),
            label: `[${template.code}] ${template.name}`
          }))}
        />
      </div>
      <p className="pb-2 text-xs text-accent-muted">
        Font: <span className="font-semibold">{previewFontFamily}</span>
      </p>
    </div>
  );

  useEffect(() => {
    if (!msg) return undefined;
    const timer = window.setTimeout(() => setMsg(''), 1000);
    return () => window.clearTimeout(timer);
  }, [msg]);

  const loadSettings = () => {
    setLoading(true);
    apiFetch('/api/settings')
      .then((res) => {
        const loadedSettings = res.settings || {};
        setSettings(loadedSettings);
        setSavedSettings(loadedSettings);
        onDirtyChange?.(false);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch('/api/templates?includeInactive=true')
      .then((res) => {
        if (!active) return;
        const templates = res.templates || [];
        setPreviewTemplates(templates);
        setPreviewTemplateId((current) =>
          current && templates.some((template) => String(template.id) === String(current))
            ? current
            : String(templates[0]?.id || '')
        );
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!degreeDropdownOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!degreePickerRef.current?.contains(event.target)) {
        setDegreeDropdownOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [degreeDropdownOpen]);

  const updateField = (key, value) => {
    if (saving || uploading) return;
    const next = { ...settings, [key]: value };
    setSettings(next);
    if (onSettingsChange && key.startsWith('ui_')) onSettingsChange(next, key);
    onDirtyChange?.(settingsDiffer(next, savedSettings));
  };

  const selectCalendarDate = (date) => {
    if (!isAdmin || saving || uploading) return;
    const next = {
      ...settings,
      date_override_enabled: 'true',
      date_override_value: date
    };
    setSettings(next);
    onDirtyChange?.(settingsDiffer(next, savedSettings));
  };

  const selectKadesDegree = (degree) => {
    if (saving || uploading) return;
    updateField('kades_degree', degree);
    setDegreeSearch('');
    setDegreeDropdownOpen(false);
  };

  const handleSaveChanges = async (continueAfterSave = false) => {
    if (!isAdmin) return;
    const settingsChanged = settingsDiffer(settings, savedSettings);
    setSaving(true);
    setMsg('');
    setError('');
    let shouldContinue = false;
    try {
      let nextSavedSettings = savedSettings;
      if (settingsChanged) {
        await apiFetch('/api/settings', {
          method: 'PUT',
          body: JSON.stringify(settings)
        });
        nextSavedSettings = settings;
        setSavedSettings(nextSavedSettings);
        if (onSettingsChange) onSettingsChange(settings);
      }
      const hasUnsavedChanges = settingsDiffer(settings, nextSavedSettings);
      onDirtyChange?.(hasUnsavedChanges);
      setMsg(settingsChanged
        ? 'Pengaturan berhasil disimpan dan diterapkan.'
        : 'Tidak ada perubahan untuk disimpan.');
      shouldContinue = continueAfterSave && !hasUnsavedChanges;
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
    if (shouldContinue) onConfirmNavigation?.();
  };

  const handleSave = () => handleSaveChanges();

  const handleUpload = async (type, appLogoSlotIndex = null) => {
    if (!isAdmin || saving || uploading) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml';
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('file', file);
      setUploading(true);
      onDirtyChange?.(true);
      try {
        const res = await apiFetch(`/api/settings/upload/${type}`, { method: 'POST', body: fd });
        if (type === 'app_logo') {
          let currentAppLogos = [];
          try {
            currentAppLogos = JSON.parse(settings.app_logos_json || '[]');
            if (!Array.isArray(currentAppLogos)) currentAppLogos = [];
          } catch {
            currentAppLogos = [];
          }
          if (currentAppLogos.length === 0 && settings.app_logo_path) {
            currentAppLogos = [settings.app_logo_path];
          }
          const nextLogos = [...currentAppLogos];
          if (appLogoSlotIndex !== null && appLogoSlotIndex >= 0 && appLogoSlotIndex < nextLogos.length) {
            const wasActive = settings.app_logo_path === nextLogos[appLogoSlotIndex];
            nextLogos[appLogoSlotIndex] = res.path;
            const next = {
              ...settings,
              app_logos_json: JSON.stringify(nextLogos.slice(0, 3)),
              app_logo_path: wasActive || !settings.app_logo_path ? res.path : settings.app_logo_path
            };
            setSettings(next);
            onDirtyChange?.(settingsDiffer(next, savedSettings));
          } else {
            if (nextLogos.length >= 3) {
              setError('Maksimal 3 logo aplikasi yang dapat disimpan.');
              return;
            }
            nextLogos.push(res.path);
            const next = {
              ...settings,
              app_logos_json: JSON.stringify(nextLogos),
              app_logo_path: settings.app_logo_path || nextLogos[0]
            };
            setSettings(next);
            onDirtyChange?.(settingsDiffer(next, savedSettings));
          }
          setMsg('Logo aplikasi berhasil diperbarui.');
        } else if (type === 'footer_logo') {
          let currentLogos = [];
          try {
            currentLogos = JSON.parse(settings.footer_extra_logos_json || '[]');
            if (!Array.isArray(currentLogos)) currentLogos = [];
          } catch {
            currentLogos = [];
          }
          const next = { ...settings, footer_extra_logos_json: JSON.stringify([...currentLogos, res.path]) };
          setSettings(next);
          onDirtyChange?.(settingsDiffer(next, savedSettings));
          setMsg('Logo mitra footer berhasil ditambahkan.');
        } else {
          const UPLOAD_KEY_MAP = {
            logo: 'logo_path',
            app_logo: 'app_logo_path',
            signature: 'signature_path',
            stamp: 'stamp_path',
            signature_sekdes: 'signature_sekdes_path',
            stamp_sekdes: 'stamp_sekdes_path',
            signature_applicant: 'signature_applicant_path'
          };
          const key = UPLOAD_KEY_MAP[type] || 'stamp_path';
          const next = { ...settings, [key]: res.path };
          setSettings(next);
          onDirtyChange?.(settingsDiffer(next, savedSettings));
          setMsg(`Gambar ${type} berhasil diunggah.`);
        }
      } catch (err) {
        setError(err.message);
        onDirtyChange?.(settingsDiffer(settings, savedSettings));
      } finally {
        setUploading(false);
      }
    };
    input.click();
  };

  const handleSaveDrawnSignature = async (blob) => {
    const target = sigPadTarget;
    if (!target || !isAdmin || saving || uploading) return;
    setSigPadTarget(null);
    const fd = new FormData();
    fd.append('file', blob, `${target}.png`);
    setUploading(true);
    onDirtyChange?.(true);
    try {
      const res = await apiFetch(`/api/settings/upload/${target}`, { method: 'POST', body: fd });
      const UPLOAD_KEY_MAP = {
        signature: 'signature_path',
        signature_sekdes: 'signature_sekdes_path',
        signature_applicant: 'signature_applicant_path'
      };
      const key = UPLOAD_KEY_MAP[target] || 'signature_path';
      const next = { ...settings, [key]: res.path };
      setSettings(next);
      onDirtyChange?.(settingsDiffer(next, savedSettings));
      setMsg('Tanda tangan baru berhasil dibuat dan disimpan.');
    } catch (err) {
      setError(err.message);
      onDirtyChange?.(settingsDiffer(settings, savedSettings));
    } finally {
      setUploading(false);
    }
  };

  const handleDiscardAndLeave = () => {
    setSettings(savedSettings);
    setError('');
    setMsg('');
    onSettingsChange?.(savedSettings, 'ui_sidebar_collapsed');
    onDirtyChange?.(false);
    onConfirmNavigation?.();
  };

  const tabs = [
    { id: 'identitas', label: 'Identitas Desa', icon: 'location_city' },
    { id: 'kop', label: 'Logo & Kop Surat', icon: 'badge' },
    { id: 'ttd', label: 'Tanda Tangan & Stempel', icon: 'draw' },
    { id: 'tampilan', label: 'Pengaturan Tampilan', icon: 'palette' },
    { id: 'tanggal', label: 'Pengaturan Tanggal', icon: 'event' },
    ...(isSuperAdmin ? [{ id: 'superadmin', label: 'Super Admin & Menu', icon: 'admin_panel_settings' }] : [])
  ];

  if (loading) {
    return <div className="py-16 text-center text-accent-dark">Memuat pengaturan aplikasi...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Pengaturan Aplikasi</h1>
          <p className="text-sm text-accent-muted">Kelola identitas desa, kop surat, tanda tangan, dan tampilan SIPANDU.</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleSave}
            disabled={saving || uploading}
            className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-bold shadow-sm flex items-center gap-2 cursor-pointer self-start disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            <span>{uploading ? 'Mengunggah...' : saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}</span>
          </button>
        )}
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Tab Navigation */}
        <div className="lg:w-56 shrink-0">
          <div className="bg-white rounded-2xl border border-accent-border p-2 space-y-1 lg:sticky lg:top-24">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-accent text-white'
                    : 'text-accent-dark hover:bg-accent-soft'
                }`}
              >
                <span className={`material-symbols-outlined text-[18px] ${activeTab === tab.id ? 'text-accent-on' : 'text-accent-dark'}`}>
                  {tab.icon}
                </span>
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 min-w-0 bg-white rounded-2xl p-6 border border-accent-border shadow-sm">
          {activeTab === 'identitas' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <section className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-5 space-y-4">
              <h2 className="text-lg font-bold text-[#302820] mb-4">Identitas Pemerintah Desa Ngimbang</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  ['village_name', 'Nama Pemerintah Desa (Kop)', 'PEMERINTAH DESA NGIMBANG'],
                  ['kabupaten', 'Nama Kabupaten (Kop)', 'PEMERINTAH KABUPATEN TUBAN'],
                  ['kecamatan', 'Nama Kecamatan (Kop)', 'KECAMATAN PALANG'],
                  ['desa_short', 'Nama Desa (Pendek)', 'Ngimbang'],
                  ['kecamatan_short', 'Kecamatan (Pendek)', 'Palang'],
                  ['kabupaten_short', 'Kabupaten (Pendek)', 'Tuban'],
                  ['provinsi', 'Provinsi', 'Jawa Timur'],
                  ['postal_code', 'Kode Pos', '62391'],
                  ['phone', 'Nomor Telepon', '(0356) 321xxx'],
                  ['email', 'Email Resmi', 'pemdes.ngimbang@tubankab.go.id'],
                  ['website', 'Website', 'https://ngimbang-palang.desa.id']
                ].map(([key, label, placeholder]) => (
                  <div key={key}>
                    <label className="block text-xs font-bold text-accent mb-1">{label}</label>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={settings[key] || ''}
                      onChange={(e) => updateField(key, e.target.value)}
                      placeholder={placeholder}
                      className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm disabled:bg-accent-subtle"
                    />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-accent mb-1">Alamat Kantor Desa</label>
                  <input
                    type="text"
                    autoComplete="off"
                    disabled={!isAdmin}
                    value={settings.office_address || ''}
                    onChange={(e) => updateField('office_address', e.target.value)}
                    placeholder="Jl. Raya Ngimbang No. 01, Desa Ngimbang, Kec. Palang, Kab. Tuban"
                    className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm disabled:bg-accent-subtle"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-accent-border">
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">
                    Nama Kepala Desa (digunakan di isi dan tanda tangan)
                  </label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={settings.kades_name || ''}
                    onChange={(e) => updateField('kades_name', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-bold uppercase disabled:bg-accent-subtle"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">
                    Gelar Kepala Desa (pilih atau ketik sendiri)
                  </label>
                  <div className="relative" ref={degreePickerRef}>
                    <div className="relative">
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={degreeDropdownOpen ? degreeSearch : settings.kades_degree || ''}
                        onFocus={() => {
                          setDegreeSearch(settings.kades_degree || '');
                          setDegreeDropdownOpen(true);
                        }}
                        onChange={(e) => {
                          setDegreeSearch(e.target.value);
                          setDegreeDropdownOpen(true);
                        }}
                        placeholder="Pilih atau ketik gelar (contoh: S.H.)..."
                        autoComplete="off"
                        aria-expanded={degreeDropdownOpen}
                        aria-controls="kades-degree-options"
                        className="w-full px-3 pr-10 py-2 rounded-xl border border-accent-border bg-accent-subtle text-sm font-semibold uppercase text-[#302820] focus:outline-none focus:border-accent focus:bg-white disabled:bg-accent-subtle"
                      />
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          if (degreeDropdownOpen) {
                            setDegreeDropdownOpen(false);
                          } else {
                            setDegreeSearch(settings.kades_degree || '');
                            setDegreeDropdownOpen(true);
                          }
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-accent-dark cursor-pointer disabled:cursor-not-allowed"
                        aria-label={degreeDropdownOpen ? 'Tutup pilihan gelar' : 'Buka pilihan gelar'}
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {degreeDropdownOpen ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>
                    </div>
                    {degreeDropdownOpen && isAdmin && (
                      <div
                        id="kades-degree-options"
                        className="absolute left-0 right-0 mt-1.5 bg-white border border-accent-border rounded-2xl shadow-xl z-30 max-h-64 overflow-y-auto divide-y divide-accent-border"
                      >
                        <button
                          type="button"
                          onClick={() => selectKadesDegree('')}
                          className="w-full text-left px-4 py-2.5 text-sm text-accent-muted hover:bg-accent-soft transition-colors cursor-pointer"
                        >
                          Tanpa gelar
                        </button>
                        {degreeSearch.trim() &&
                          !KADES_DEGREES.some(
                            (degree) => degree.toLowerCase() === degreeSearch.trim().toLowerCase()
                          ) && (
                            <button
                              type="button"
                              onClick={() => selectKadesDegree(degreeSearch.trim())}
                              className="w-full text-left px-4 py-2.5 text-sm font-semibold text-accent hover:bg-accent-soft transition-colors cursor-pointer"
                            >
                              Gunakan gelar manual: {degreeSearch.trim()}
                            </button>
                          )}
                        {filteredKadesDegrees.length === 0 && !degreeSearch.trim() ? (
                          <div className="p-4 text-xs text-center text-accent-dark">
                            Tidak ada gelar yang cocok.
                          </div>
                        ) : (
                          filteredKadesDegrees.map((degree) => (
                            <button
                              key={degree}
                              type="button"
                              onClick={() => selectKadesDegree(degree)}
                              className={`w-full text-left px-4 py-2.5 text-sm font-semibold text-[#302820] hover:bg-accent-soft transition-colors cursor-pointer ${
                                settings.kades_degree === degree ? 'bg-accent-soft' : ''
                              }`}
                            >
                              {degree}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">NIP Kepala Desa</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={settings.kades_nip || ''}
                    onChange={(e) => updateField('kades_nip', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-mono-code disabled:bg-accent-subtle"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Jabatan di Surat</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={settings.kades_title || ''}
                    onChange={(e) => updateField('kades_title', e.target.value)}
                    placeholder="Kepala Desa Ngimbang"
                    className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm disabled:bg-accent-subtle"
                  />
                </div>
              </div>
              </section>
              <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#302820]">Pratinjau Identitas & Kop</h3>
                  <p className="mt-1 text-xs text-accent-muted">
                    Perubahan identitas langsung terlihat pada contoh kop surat di bawah. Font:{' '}
                    <span className="font-semibold">{previewFontFamily}</span>
                  </p>
                </div>
                <div
                  className="overflow-x-auto rounded-xl border border-accent-border bg-white p-4"
                  style={{
                    fontFamily: `"${previewFontFamily}", Georgia, serif`,
                    zoom: Math.max(0.85, Math.min(1.35, Number(settings.ui_font_size || 17) / 17))
                  }}
                >
                  <KopSurat settings={settings} logoPosition={settings.kop_logo_position || 'left'} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-accent-subtle p-3">
                    <p className="text-xs font-semibold text-accent-muted">Kepala Desa</p>
                    <p className="mt-1 font-bold text-[#302820]">{settings.kades_name || 'Nama belum diisi'}</p>
                    <p className="text-xs text-accent-dark">{settings.kades_title || 'Kepala Desa Ngimbang'}</p>
                  </div>
                  <div className="rounded-xl bg-accent-subtle p-3">
                    <p className="text-xs font-semibold text-accent-muted">Alamat Kantor</p>
                    <p className="mt-1 text-xs leading-relaxed text-accent-dark">
                      {settings.office_address || 'Alamat kantor desa belum diisi'}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'kop' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <section className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-5 space-y-5">
              <h2 className="text-lg font-bold text-[#302820]">Logo & Kop Surat</h2>
              <div className="flex flex-col sm:flex-row items-start gap-6">
                <div className="w-36 h-36 rounded-2xl border-2 border-dashed border-accent-border bg-accent-subtle flex items-center justify-center overflow-hidden p-2">
                  {settings.logo_path ? (
                    <img
                      src={settings.logo_path}
                      alt="Logo Desa"
                      className="object-contain"
                      style={{
                        width: `${Math.min(120, Number(settings.logo_size || 74))}px`,
                        height: `${Math.min(120, Number(settings.logo_size || 74))}px`
                      }}
                    />
                  ) : (
                    <span className="material-symbols-outlined text-[40px] text-accent-muted">image</span>
                  )}
                </div>
                <div className="space-y-3 flex-1">
                  <h3 className="font-bold text-sm text-[#302820]">Logo Kabupaten / Pemerintah Desa</h3>
                  <p className="text-xs text-accent-muted">Format: PNG, JPG, SVG. Maks 2 MB.</p>
                  {isAdmin && (
                    <button
                      onClick={() => handleUpload('logo')}
                      className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                    >
                      Unggah Logo
                    </button>
                  )}
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-accent mb-1">
                      Ukuran Logo di Kop Surat: <span className="font-mono-code">{settings.logo_size || 74} px</span>
                    </label>
                    <input
                      type="range"
                      min={40}
                      max={130}
                      disabled={!isAdmin}
                      value={settings.logo_size || 74}
                      onChange={(e) => updateField('logo_size', e.target.value)}
                      className="w-full max-w-xs accent-theme cursor-pointer"
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-accent-border">
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Tampilkan Logo di Kop</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={settings.kop_show_logo || 'true'}
                    onChange={(value) => updateField('kop_show_logo', value)}
                    ariaLabel="Tampilkan logo di kop"
                    options={[
                      { value: 'true', label: 'Ya, Tampilkan' },
                      { value: 'false', label: 'Tidak (Tanpa Logo)' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Posisi Logo</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={settings.kop_logo_position || 'left'}
                    onChange={(value) => updateField('kop_logo_position', value)}
                    ariaLabel="Posisi logo"
                    options={[
                      { value: 'left', label: 'Kiri' },
                      { value: 'center', label: 'Atas (tengah)' },
                      { value: 'right', label: 'Kanan' },
                      { value: 'bottom', label: 'Bawah (tengah)' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">
                    Geser Logo Horizontal: <span className="font-mono-code">{settings.kop_logo_offset_x || 0} px</span>
                  </label>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={1}
                    disabled={!isAdmin || settings.kop_show_logo === 'false'}
                    value={settings.kop_logo_offset_x || 0}
                    onChange={(e) => updateField('kop_logo_offset_x', e.target.value)}
                    className="w-full accent-theme cursor-pointer disabled:cursor-not-allowed"
                  />
                  <p className="text-[11px] text-accent-muted">Nilai negatif ke kiri, positif ke kanan.</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">
                    Geser Logo Vertikal: <span className="font-mono-code">{settings.kop_logo_offset_y || 0} px</span>
                  </label>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={1}
                    disabled={!isAdmin || settings.kop_show_logo === 'false'}
                    value={settings.kop_logo_offset_y || 0}
                    onChange={(e) => updateField('kop_logo_offset_y', e.target.value)}
                    className="w-full accent-theme cursor-pointer disabled:cursor-not-allowed"
                  />
                  <p className="text-[11px] text-accent-muted">Nilai negatif ke atas, positif ke bawah.</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Garis Bawah Kop</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={settings.kop_border_style || 'double'}
                    onChange={(value) => updateField('kop_border_style', value)}
                    ariaLabel="Garis bawah kop"
                    options={[
                      { value: 'double', label: 'Garis Ganda (Double)' },
                      { value: 'single', label: 'Garis Tunggal' }
                    ]}
                  />
                </div>
              </div>
              </section>
              <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#302820]">Pratinjau Kop Surat</h3>
                  <p className="text-xs text-accent-muted">
                    Font: <span className="font-semibold">{previewFontFamily}</span>
                  </p>
                </div>
                <div
                  className="overflow-x-auto rounded-xl border border-accent-border bg-white p-4"
                  style={{
                    fontFamily: `"${previewFontFamily}", Georgia, serif`,
                    zoom: Math.max(0.85, Math.min(1.35, Number(settings.ui_font_size || 17) / 17))
                  }}
                >
                  <KopSurat settings={settings} logoPosition={settings.kop_logo_position || 'left'} />
                </div>
              </section>
            </div>
          )}

          {activeTab === 'ttd' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <section className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-5 space-y-5">
              <h2 className="text-lg font-bold text-[#302820]">Tanda Tangan & Stempel Digital</h2>
              <div className="rounded-xl border border-accent-border bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#302820]">Penandatangan Aktif (Digunakan di Surat)</div>
                  <p className="text-[11px] text-accent-muted mt-0.5">
                    Pilih Kepala Desa atau Sekretaris Desa beserta TTD &amp; stempelnya.
                  </p>
                </div>
                <DropdownSelect
                  disabled={!isAdmin}
                  value={settings.active_signer || 'kades'}
                  onChange={(value) => updateField('active_signer', value)}
                  ariaLabel="Pilih penandatangan aktif"
                  className="w-full sm:w-56"
                  options={[
                    { value: 'kades', label: 'Kepala Desa' },
                    { value: 'sekdes', label: 'Sekretaris Desa (a.n. Kades)' }
                  ]}
                />
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <strong>Catatan:</strong> Penggunaan tanda tangan dan stempel digital harus berdasarkan kewenangan dan
                persetujuan Kepala Desa Ngimbang. Atur ukuran TTD dan Stempel sesuai proporsi dokumen A4.
              </div>
              <div className="rounded-xl border border-accent-border bg-accent-subtle p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-bold text-accent">
                    Tinggi ruang TTD antara jabatan dan nama
                  </label>
                  <span className="font-mono-code text-xs text-accent-dark">{signatureAreaHeight} px</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={180}
                  step={1}
                  disabled={!isAdmin}
                  value={signatureAreaHeight}
                  onChange={(e) => updateField('signature_area_height', e.target.value)}
                  className="w-full accent-theme cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="flex justify-center">
                  <div
                    className="w-40 max-w-full rounded-lg border border-dashed border-accent bg-white flex items-center justify-center text-[11px] font-semibold text-accent-dark"
                    style={{ height: `${signatureAreaHeight}px` }}
                  >
                    {signatureAreaHeight} px
                  </div>
                </div>
                <p className="text-[11px] text-accent-muted">
                  Ukuran TTD dan stempel tidak mengubah tinggi ruang atau posisi teks. Keduanya dapat menimpa tanggal, jabatan, atau nama; atur offset stempel untuk mengubah posisinya.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="font-bold text-sm text-[#302820]">Tanda Tangan Kepala Desa</h3>
                  <div className="h-32 w-full max-w-56 rounded-xl border-2 border-dashed border-accent-border bg-accent-subtle flex items-center justify-center overflow-hidden p-2">
                    {settings.signature_path ? (
                      <img
                        src={settings.signature_path}
                        alt="Tanda Tangan"
                        className="max-w-full object-contain"
                        style={{
                          maxHeight: `${Math.min(115, Number(settings.signature_size || 76))}px`,
                          filter: getSignatureFilterStyle(settings.signature_effect)
                        }}
                      />
                    ) : (
                      <span className="text-xs text-accent-muted italic">Belum diunggah</span>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpload('signature')}
                        className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                      >
                        Unggah Tanda Tangan
                      </button>
                      <button
                        type="button"
                        onClick={() => setSigPadTarget('signature')}
                        className="px-4 py-2 rounded-xl border border-accent-border bg-white text-accent hover:bg-accent-soft text-xs font-bold cursor-pointer"
                      >
                        Buat TTD
                      </button>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-accent mb-1">
                      Ukuran Tanda Tangan: <span className="font-mono-code">{settings.signature_size || 76} px</span>
                    </label>
                    <input
                      type="range"
                      min={40}
                      max={300}
                      disabled={!isAdmin}
                      value={settings.signature_size || 76}
                      onChange={(e) => updateField('signature_size', e.target.value)}
                      className="w-full max-w-xs accent-theme cursor-pointer"
                    />
                  </div>
                  <div className="max-w-xs">
                    <label className="block text-xs font-bold text-accent mb-1">
                      Efek &amp; Warna Tanda Tangan
                    </label>
                    <DropdownSelect
                      disabled={!isAdmin}
                      value={settings.signature_effect || 'original'}
                      onChange={(value) => updateField('signature_effect', value)}
                      ariaLabel="Efek tanda tangan"
                      options={SIGNATURE_EFFECTS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-w-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-accent mb-1">
                        Horizontal: <span className="font-mono-code">{settings.signature_offset_x || 0}px</span>
                      </label>
                      <input
                        type="range"
                        min={-150}
                        max={150}
                        disabled={!isAdmin}
                        value={settings.signature_offset_x || 0}
                        onChange={(e) => updateField('signature_offset_x', e.target.value)}
                        className="w-full accent-theme cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-accent mb-1">
                        Vertikal: <span className="font-mono-code">{settings.signature_offset_y || 0}px</span>
                      </label>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        disabled={!isAdmin}
                        value={settings.signature_offset_y || 0}
                        onChange={(e) => updateField('signature_offset_y', e.target.value)}
                        className="w-full accent-theme cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="font-bold text-sm text-[#302820]">Stempel Desa</h3>
                  <div className="w-36 h-36 rounded-xl border-2 border-dashed border-accent-border bg-accent-subtle flex items-center justify-center overflow-hidden p-2">
                    {settings.stamp_path ? (
                      <img
                        src={settings.stamp_path}
                        alt="Stempel"
                        className="object-contain"
                        style={{
                          width: `${Math.min(125, Number(settings.stamp_size || 84))}px`,
                          height: `${Math.min(125, Number(settings.stamp_size || 84))}px`,
                          filter: getStampFilterStyle(settings.stamp_effect)
                        }}
                      />
                    ) : (
                      <span className="text-xs text-accent-muted italic">Belum diunggah</span>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleUpload('stamp')}
                      className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                    >
                      Unggah Stempel
                    </button>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-accent mb-1">
                      Ukuran Stempel: <span className="font-mono-code">{settings.stamp_size || 84} px</span>
                    </label>
                    <input
                      type="range"
                      min={45}
                      max={300}
                      disabled={!isAdmin}
                      value={settings.stamp_size || 84}
                      onChange={(e) => updateField('stamp_size', e.target.value)}
                      className="w-full max-w-xs accent-theme cursor-pointer"
                    />
                  </div>
                  <div className="max-w-xs">
                    <label className="block text-xs font-bold text-accent mb-1">
                      Efek &amp; Warna Stempel
                    </label>
                    <DropdownSelect
                      disabled={!isAdmin}
                      value={settings.stamp_effect || 'original'}
                      onChange={(value) => updateField('stamp_effect', value)}
                      ariaLabel="Efek stempel"
                      options={STAMP_EFFECTS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-w-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-accent mb-1">
                        Horizontal: <span className="font-mono-code">{settings.signature_stamp_horizontal_offset ?? -45}px</span>
                      </label>
                      <input
                        type="range"
                        min={-150}
                        max={150}
                        disabled={!isAdmin}
                        value={settings.signature_stamp_horizontal_offset ?? -45}
                        onChange={(e) => updateField('signature_stamp_horizontal_offset', e.target.value)}
                        className="w-full accent-theme cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-accent mb-1">
                        Vertikal: <span className="font-mono-code">{settings.signature_stamp_vertical_offset || 0}px</span>
                      </label>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        disabled={!isAdmin}
                        value={settings.signature_stamp_vertical_offset || 0}
                        onChange={(e) => updateField('signature_stamp_vertical_offset', e.target.value)}
                        className="w-full accent-theme cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sekretaris Desa TTD & Stempel */}
              <div className="pt-6 border-t border-accent-border space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-[#302820]">Tanda Tangan &amp; Stempel Sekretaris Desa</h3>
                  <p className="text-xs text-accent-muted mt-0.5">
                    Digunakan apabila penandatangan aktif dipilih sebagai Sekretaris Desa.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-accent mb-1">Nama Sekretaris Desa</label>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={settings.sekdes_name || ''}
                      onChange={(e) => updateField('sekdes_name', e.target.value)}
                      placeholder="Contoh: BUDI SANTOSO, S.AP"
                      className="w-full px-3 py-2 rounded-xl border border-accent-border bg-accent-subtle text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-accent mb-1">Jabatan Penandatangan</label>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={settings.sekdes_title || 'a.n. Kepala Desa Ngimbang / Sekretaris Desa'}
                      onChange={(e) => updateField('sekdes_title', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-accent-border bg-accent-subtle text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="h-28 w-full max-w-56 rounded-xl border-2 border-dashed border-accent-border bg-accent-subtle flex items-center justify-center overflow-hidden p-2">
                      {settings.signature_sekdes_path ? (
                        <img
                          src={settings.signature_sekdes_path}
                          alt="TTD Sekretaris Desa"
                          className="max-w-full max-h-24 object-contain"
                          style={{ filter: getSignatureFilterStyle(settings.sekdes_signature_effect || settings.signature_effect) }}
                        />
                      ) : (
                        <span className="text-xs text-accent-muted italic">Belum diunggah</span>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpload('signature_sekdes')}
                          className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                        >
                          Unggah TTD Sekdes
                        </button>
                        <button
                          type="button"
                          onClick={() => setSigPadTarget('signature_sekdes')}
                          className="px-4 py-2 rounded-xl border border-accent-border bg-white text-accent hover:bg-accent-soft text-xs font-bold cursor-pointer"
                        >
                          Buat TTD
                        </button>
                      </div>
                    )}
                    <div className="max-w-xs">
                      <label className="block text-[11px] font-bold text-accent mb-1">
                        Efek &amp; Warna TTD Sekdes
                      </label>
                      <DropdownSelect
                        disabled={!isAdmin}
                        value={settings.sekdes_signature_effect || settings.signature_effect || 'original'}
                        onChange={(value) => updateField('sekdes_signature_effect', value)}
                        ariaLabel="Efek tanda tangan Sekretaris Desa"
                        options={SIGNATURE_EFFECTS}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 max-w-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-accent mb-1">
                          Horizontal TTD: <span className="font-mono-code">{settings.sekdes_signature_offset_x || 0}px</span>
                        </label>
                        <input
                          type="range"
                          min={-150}
                          max={150}
                          disabled={!isAdmin}
                          value={settings.sekdes_signature_offset_x || 0}
                          onChange={(e) => updateField('sekdes_signature_offset_x', e.target.value)}
                          className="w-full accent-theme cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-accent mb-1">
                          Vertikal TTD: <span className="font-mono-code">{settings.sekdes_signature_offset_y || 0}px</span>
                        </label>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          disabled={!isAdmin}
                          value={settings.sekdes_signature_offset_y || 0}
                          onChange={(e) => updateField('sekdes_signature_offset_y', e.target.value)}
                          className="w-full accent-theme cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="w-28 h-28 rounded-xl border-2 border-dashed border-accent-border bg-accent-subtle flex items-center justify-center overflow-hidden p-2">
                      {settings.stamp_sekdes_path ? (
                        <img
                          src={settings.stamp_sekdes_path}
                          alt="Stempel Sekdes"
                          className="max-w-24 max-h-24 object-contain"
                          style={{ filter: getStampFilterStyle(settings.sekdes_stamp_effect || settings.stamp_effect) }}
                        />
                      ) : (
                        <span className="text-xs text-accent-muted italic text-center">Pakai stempel desa</span>
                      )}
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleUpload('stamp_sekdes')}
                        className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                      >
                        Unggah Stempel Khusus Sekdes
                      </button>
                    )}
                    <div className="max-w-xs">
                      <label className="block text-[11px] font-bold text-accent mb-1">
                        Efek &amp; Warna Stempel Sekdes
                      </label>
                      <DropdownSelect
                        disabled={!isAdmin}
                        value={settings.sekdes_stamp_effect || settings.stamp_effect || 'original'}
                        onChange={(value) => updateField('sekdes_stamp_effect', value)}
                        ariaLabel="Efek stempel Sekretaris Desa"
                        options={STAMP_EFFECTS}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 max-w-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-accent mb-1">
                          Horizontal Stempel: <span className="font-mono-code">{settings.sekdes_stamp_offset_x ?? -45}px</span>
                        </label>
                        <input
                          type="range"
                          min={-150}
                          max={150}
                          disabled={!isAdmin}
                          value={settings.sekdes_stamp_offset_x ?? -45}
                          onChange={(e) => updateField('sekdes_stamp_offset_x', e.target.value)}
                          className="w-full accent-theme cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-accent mb-1">
                          Vertikal Stempel: <span className="font-mono-code">{settings.sekdes_stamp_offset_y || 0}px</span>
                        </label>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          disabled={!isAdmin}
                          value={settings.sekdes_stamp_offset_y || 0}
                          onChange={(e) => updateField('sekdes_stamp_offset_y', e.target.value)}
                          className="w-full accent-theme cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* TTD Pengusul / Yang Mengajukan (khusus surat 2 TTD seperti DTSEN) */}
              <div className="pt-6 border-t border-accent-border space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-[#302820]">Tanda Tangan Saya Sebagai Yang Mengajukan (Pengusul)</h3>
                  <p className="text-xs text-accent-muted mt-0.5">
                    Digunakan otomatis pada kolom kanan (Yang Mengusulkan) untuk surat seperti DTSEN apabila tidak diunggah per surat.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="h-24 w-48 rounded-xl border-2 border-dashed border-accent-border bg-accent-subtle flex items-center justify-center overflow-hidden p-2">
                    {settings.signature_applicant_path ? (
                      <img
                        src={settings.signature_applicant_path}
                        alt="TTD Pengusul"
                        className="max-w-full max-h-20 object-contain"
                        style={{ filter: getSignatureFilterStyle(settings.applicant_signature_effect || 'original') }}
                      />
                    ) : (
                      <span className="text-xs text-accent-muted italic">Belum diunggah</span>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpload('signature_applicant')}
                        className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                      >
                        Unggah TTD Pengusul
                      </button>
                      <button
                        type="button"
                        onClick={() => setSigPadTarget('signature_applicant')}
                        className="px-4 py-2 rounded-xl border border-accent-border bg-white text-accent hover:bg-accent-soft text-xs font-bold cursor-pointer"
                      >
                        Buat TTD
                      </button>
                      {settings.signature_applicant_path && (
                        <button
                          type="button"
                          onClick={() => updateField('signature_applicant_path', '')}
                          className="px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="max-w-xs">
                  <label className="block text-[11px] font-bold text-accent mb-1">
                    Efek &amp; Warna TTD Pengusul / Pemohon
                  </label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={settings.applicant_signature_effect || 'original'}
                    onChange={(value) => updateField('applicant_signature_effect', value)}
                    ariaLabel="Efek tanda tangan pengusul"
                    options={SIGNATURE_EFFECTS}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-accent-border bg-accent-subtle p-3">
                  <div>
                    <label className="block text-[11px] font-bold text-accent mb-1">
                      Ukuran TTD Pengusul: <span className="font-mono-code">{settings.applicant_signature_size || 76} px</span>
                    </label>
                    <input
                      type="range"
                      min={30}
                      max={260}
                      disabled={!isAdmin}
                      value={settings.applicant_signature_size || 76}
                      onChange={(e) => updateField('applicant_signature_size', e.target.value)}
                      className="w-full accent-theme cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-accent mb-1">
                      Horizontal Pengusul: <span className="font-mono-code">{settings.applicant_signature_offset_x || 0} px</span>
                    </label>
                    <input
                      type="range"
                      min={-150}
                      max={150}
                      disabled={!isAdmin}
                      value={settings.applicant_signature_offset_x || 0}
                      onChange={(e) => updateField('applicant_signature_offset_x', e.target.value)}
                      className="w-full accent-theme cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-accent mb-1">
                      Vertikal Pengusul: <span className="font-mono-code">{settings.applicant_signature_offset_y || 0} px</span>
                    </label>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      disabled={!isAdmin}
                      value={settings.applicant_signature_offset_y || 0}
                      onChange={(e) => updateField('applicant_signature_offset_y', e.target.value)}
                      className="w-full accent-theme cursor-pointer"
                    />
                  </div>
                </div>
              </div>
              </section>
              <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-4 xl:sticky xl:top-6">
                <div>
                  <h3 className="text-base font-bold text-[#302820]">Pratinjau Tanda Tangan & Stempel</h3>
                  <p className="mt-1 text-xs text-accent-muted">
                    Pratinjau hanya menampilkan tanda tangan dan stempel sesuai pengaturan surat.
                  </p>
                </div>
                {renderTemplateSelector()}
                <div className="flex min-h-[280px] items-center overflow-x-auto rounded-xl border border-accent-border bg-white px-5 py-7">
                  <div
                    className="w-full"
                    style={{
                      fontFamily: `"${previewFontFamily}", Georgia, serif`,
                      zoom: Math.max(0.85, Math.min(1.35, Number(settings.ui_font_size || 17) / 17))
                    }}
                  >
                    {previewTemplate?.code === 'DTSEN' || previewTemplate?.style_config?.dualSignature ? (
                      <DualSignatureBlock
                        settings={settings}
                        dateStr={`${settings.desa_short || 'Ngimbang'}, ${formatTanggalIndonesia(effectiveLetterDate)}`}
                        signatureMode="digital"
                        applicantName="Pemohon / Pengusul"
                        className=""
                      />
                    ) : (
                      <SignatureBlock
                        settings={settings}
                        dateStr={`${settings.desa_short || 'Ngimbang'}, ${formatTanggalIndonesia(effectiveLetterDate)}`}
                        signatureMode="digital"
                        alignment={previewTemplate?.style_config?.signatureAlign || 'right'}
                        className=""
                      />
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'tampilan' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <section className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-5 space-y-5">
              <h2 className="text-lg font-bold text-[#302820]">Pengaturan Tampilan Antarmuka</h2>
              <p className="text-xs text-accent-muted">
                Perubahan warna tema, font, dan kepadatan tabel langsung diterapkan ke seluruh antarmuka aplikasi. Klik
                <strong> Simpan Semua Pengaturan</strong> agar tersimpan permanen.
              </p>

              <div>
                <label className="block text-xs font-bold text-accent mb-2">Pilihan Tema Warna Utama</label>
                <div className="flex flex-wrap gap-2.5 mb-3">
                  {THEME_PRESETS.map((preset) => {
                    const active = (settings.ui_theme_accent || '#593A2B').toLowerCase() === preset.color.toLowerCase();
                    return (
                      <button
                        key={preset.color}
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => updateField('ui_theme_accent', preset.color)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          active ? 'border-accent ring-2 ring-accent-border bg-accent-subtle' : 'border-accent-border bg-white hover:bg-accent-subtle'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full shrink-0 border border-black/15" style={{ backgroundColor: preset.color }} />
                        <span>{preset.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    disabled={!isAdmin}
                    value={settings.ui_theme_accent || '#593A2B'}
                    onChange={(e) => updateField('ui_theme_accent', e.target.value)}
                    className="w-10 h-10 rounded-lg border border-accent-border cursor-pointer"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#302820]">Warna Kustom (Bebas Pilih)</div>
                    <div className="font-mono-code text-xs text-accent-muted">{settings.ui_theme_accent || '#593A2B'}</div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-accent mb-2">Corak Batik Antarmuka</label>
                <p className="text-xs text-accent-muted mb-3">
                  Pilih satu corak untuk digunakan seragam pada banner, sidebar, dan ornamen aplikasi.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {BATIK_PATTERNS.map((pattern) => {
                    const active = (settings.ui_batik_pattern || 'kawung') === pattern.value;
                    return (
                      <button
                        key={pattern.value}
                        type="button"
                        disabled={!isAdmin}
                        aria-pressed={active}
                        onClick={() => updateField('ui_batik_pattern', pattern.value)}
                        className={`rounded-xl border p-2 text-left transition-all cursor-pointer disabled:cursor-not-allowed ${
                          active
                            ? 'border-accent ring-2 ring-accent-border bg-accent-subtle'
                            : 'border-accent-border bg-white hover:bg-accent-subtle'
                        }`}
                      >
                        <div className="relative h-12 overflow-hidden rounded-lg bg-accent-gradient">
                          <BatikPattern
                            id={`settings-batik-${pattern.value}`}
                            type={pattern.value}
                            opacity={0.65}
                            color="var(--accent-contrast)"
                            className="absolute inset-0"
                          />
                        </div>
                        <span className="mt-2 block text-[11px] font-bold text-accent-dark">{pattern.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-accent-border bg-white p-4 sm:grid-cols-[1fr_1.2fr] sm:items-center">
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Corak Batik Khusus Halaman Login</label>
                  <p className="text-xs text-accent-muted">
                    Corak ini hanya tampil pada area putih login dan tidak mengubah corak halaman lain.
                  </p>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={isNusantaraBatikTheme(settings.ui_login_batik_pattern) ? settings.ui_login_batik_pattern : 'sekar-nusantara'}
                    onChange={(value) => updateField('ui_login_batik_pattern', value)}
                    ariaLabel="Corak batik halaman login"
                    options={LOGIN_BATIK_PATTERNS}
                  />
                </div>
                <div className="relative h-24 overflow-hidden rounded-xl border border-accent-border bg-white">
                  <BatikPattern
                    id="settings-login-batik-preview"
                    type={isNusantaraBatikTheme(settings.ui_login_batik_pattern) ? settings.ui_login_batik_pattern : 'sekar-nusantara'}
                    opacity={0.32}
                    color="var(--accent)"
                    className="absolute inset-0"
                  />
                  <span className="absolute bottom-2 right-3 rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold text-accent-dark">
                    Pratinjau latar login
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-accent-border">
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Font UI Aplikasi</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={settings.ui_font_family || 'Plus Jakarta Sans'}
                    onChange={(value) => updateField('ui_font_family', value)}
                    ariaLabel="Font UI aplikasi"
                    options={[
                      { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans' },
                      { value: 'Inter', label: 'Inter' },
                      { value: 'Space Mono', label: 'Space Mono' },
                      { value: 'system-ui', label: 'System Default' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Ukuran Font UI</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={normalizeUiFontSize(settings.ui_font_size)}
                    onChange={(value) => updateField('ui_font_size', value)}
                    ariaLabel="Ukuran font UI"
                    options={[
                      { value: '15', label: 'Paling Kecil (15px)' },
                      { value: '17', label: 'Default / Rapi (17px)' },
                      { value: '19', label: 'Sedang (19px)' },
                      { value: '21', label: 'Besar (21px)' },
                      { value: '23', label: 'Ekstra Besar (23px)' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Kepadatan Tabel</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={settings.ui_table_density || 'normal'}
                    onChange={(value) => updateField('ui_table_density', value)}
                    ariaLabel="Kepadatan tabel"
                    options={[
                      { value: 'compact', label: 'Kompak (Padat)' },
                      { value: 'normal', label: 'Normal' },
                      { value: 'comfortable', label: 'Luas (Nyaman)' }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Sidebar Default</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={settings.ui_sidebar_collapsed || 'false'}
                    onChange={(value) => updateField('ui_sidebar_collapsed', value)}
                    ariaLabel="Sidebar default"
                    options={[
                      { value: 'false', label: 'Terbuka (Normal)' },
                      { value: 'true', label: 'Diciutkan (Ikon Saja)' }
                    ]}
                  />
                </div>
              </div>
              </section>
              <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#302820]">Pratinjau Tampilan</h3>
                  <p className="mt-1 text-xs text-accent-muted">
                    Contoh warna tema, corak batik, font, dan kepadatan tabel yang sedang dipilih.
                  </p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-accent-border bg-white">
                  <div
                    className="relative h-28 overflow-hidden px-5 py-4 text-white"
                    style={{ backgroundColor: settings.ui_theme_accent || '#593A2B' }}
                  >
                    <BatikPattern
                      id="settings-theme-live-preview"
                      type={settings.ui_batik_pattern || 'kawung'}
                      opacity={0.45}
                      color="rgba(255,255,255,0.7)"
                      className="absolute inset-0"
                    />
                    <div className="relative z-10">
                      <p className="text-xs font-semibold opacity-90">SIPANDU NGIMBANG</p>
                      <p className="mt-1 text-lg font-extrabold">Pelayanan Desa</p>
                    </div>
                  </div>
                  <div
                    className="space-y-4 p-5"
                    style={{
                      fontFamily: settings.ui_font_family || 'Plus Jakarta Sans',
                      fontSize: `${normalizeUiFontSize(settings.ui_font_size)}px`
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-[#302820]">Contoh tampilan form</p>
                        <p className="text-xs text-accent-muted">Font dan warna mengikuti pilihan di sebelah kiri.</p>
                      </div>
                      <button
                        type="button"
                        className="rounded-xl border-2 bg-white px-4 py-2 text-sm font-bold"
                        style={{
                          borderColor: settings.ui_theme_accent || '#593A2B',
                          color: settings.ui_theme_accent || '#593A2B'
                        }}
                      >
                        Tombol Aksi
                      </button>
                    </div>
                    <div className="overflow-hidden rounded-xl border border-accent-border">
                      <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-accent-border bg-accent-subtle px-3 py-2 text-xs font-bold text-accent-dark">
                        <span>Jenis layanan</span>
                        <span>Status</span>
                      </div>
                      {['Surat Keterangan', 'Surat Pengantar'].map((label, index) => {
                        const density = settings.ui_table_density || 'normal';
                        const rowPadding = density === 'compact' ? '6px' : density === 'comfortable' ? '16px' : '10px';
                        return (
                          <div
                            key={label}
                            className={`grid grid-cols-[1fr_auto] gap-3 px-3 text-xs ${index === 0 ? 'border-b border-accent-border' : ''}`}
                            style={{ paddingBlock: rowPadding }}
                          >
                            <span className="text-[#302820]">{label}</span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: `${settings.ui_theme_accent || '#593A2B'}18`,
                                color: settings.ui_theme_accent || '#593A2B'
                              }}
                            >
                              Aktif
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-accent-subtle p-3">
                    <p className="text-accent-muted">Tema aktif</p>
                    <p className="mt-1 font-bold text-[#302820]">{settings.ui_theme_accent || '#593A2B'}</p>
                  </div>
                  <div className="rounded-xl bg-accent-subtle p-3">
                    <p className="text-accent-muted">Corak batik</p>
                    <p className="mt-1 font-bold capitalize text-[#302820]">
                      {(settings.ui_batik_pattern || 'kawung').replace('-', ' ')}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'tanggal' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <section className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-5 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[#302820]">Pengaturan Tanggal Surat</h2>
                  <p className="mt-1 text-xs text-accent-muted">
                    Zona waktu tanggal surat mengikuti Asia/Jakarta. Tanggal manual hanya dapat diatur Administrator.
                  </p>
                </div>
                <div className="rounded-xl border border-accent-border bg-white p-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="date-override"
                      disabled={!isAdmin}
                      checked={settings.date_override_enabled === 'true'}
                      onChange={(e) => updateField('date_override_enabled', e.target.checked ? 'true' : 'false')}
                      className="mt-0.5 h-4 w-4 accent-theme"
                    />
                    <label htmlFor="date-override" className="cursor-pointer">
                      <span className="block text-sm font-bold text-[#302820]">Gunakan tanggal surat manual</span>
                      <span className="mt-1 block text-xs text-accent-muted">
                        Jika dimatikan, surat otomatis memakai tanggal hari ini.
                      </span>
                    </label>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-accent" htmlFor="date-override-value">
                      Tanggal surat
                    </label>
                    <input
                      id="date-override-value"
                      type="date"
                      disabled={!isAdmin || settings.date_override_enabled !== 'true'}
                      value={settings.date_override_value || ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        updateField('date_override_value', value);
                        if (value) {
                          const [year, month] = value.split('-');
                          setCalendarMonth(new Date(Number(year), Number(month) - 1, 1));
                        }
                      }}
                      className="w-full max-w-sm rounded-xl border border-accent-border px-3 py-2 text-sm disabled:bg-accent-subtle"
                    />
                    <p className="mt-2 text-[11px] text-accent-muted">
                      Tanggal ini akan digunakan pada surat sampai pengaturan manual dinonaktifkan.
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-accent-border bg-white p-4">
                  <p className="text-xs font-semibold text-accent-muted">Tanggal yang digunakan pada surat</p>
                  <p className="mt-1 text-base font-bold text-[#302820]">
                    Ngimbang, {formatTanggalIndonesia(effectiveLetterDate)}
                  </p>
                  <span className="mt-2 inline-flex rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent">
                    {settings.date_override_enabled === 'true' && settings.date_override_value ? 'Manual' : 'Otomatis'}
                  </span>
                </div>
              </section>

              <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#302820]">Kalender Tanggal Surat</h3>
                    <p className="mt-1 text-xs text-accent-muted">Pilih tanggal untuk mengisi tanggal manual.</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label="Bulan sebelumnya"
                      onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-border text-accent-dark hover:bg-accent-subtle"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Bulan berikutnya"
                      onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-border text-accent-dark hover:bg-accent-subtle"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                </div>
                <div className="rounded-xl border border-accent-border p-3 sm:p-4">
                  <div className="mb-3 text-center text-sm font-bold text-accent-dark">
                    {BULAN_ID[calendarMonthIndex]} {calendarYear}
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
                      <span key={day} className="py-2 text-[11px] font-bold text-accent-muted">{day}</span>
                    ))}
                    {calendarCells.map((date, index) => {
                      if (!date) return <span key={`empty-${index}`} className="aspect-square" />;
                      const selected = date === effectiveLetterDate;
                      const today = date === todayISO;
                      return (
                        <button
                          key={date}
                          type="button"
                          disabled={!isAdmin}
                          aria-label={formatTanggalIndonesia(date)}
                          aria-pressed={selected}
                          onClick={() => selectCalendarDate(date)}
                          className={`relative aspect-square rounded-lg text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                            selected
                              ? 'bg-accent text-white'
                              : 'text-[#302820] hover:bg-accent-soft'
                          } ${today && !selected ? 'ring-1 ring-accent' : ''}`}
                        >
                          {Number(date.slice(-2))}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="rounded-xl bg-accent-subtle p-3 text-xs text-accent-dark">
                  {settings.date_override_enabled === 'true'
                    ? 'Tanggal yang dipilih akan digunakan setelah pengaturan disimpan.'
                    : 'Tanggal otomatis tetap aktif. Memilih hari pada kalender akan mengaktifkan tanggal manual.'}
                </p>
              </section>
            </div>
          )}

          {activeTab === 'superadmin' && isSuperAdmin && (() => {
            let menuStatus = {};
            try {
              menuStatus = JSON.parse(settings.menu_status_json || '{}') || {};
            } catch {
              menuStatus = {};
            }
            let extraFooterLogos = [];
            try {
              const parsed = JSON.parse(settings.footer_extra_logos_json || '[]');
              if (Array.isArray(parsed)) extraFooterLogos = parsed;
            } catch {
              extraFooterLogos = [];
            }
            let appLogos = [];
            try {
              const parsedAppLogos = JSON.parse(settings.app_logos_json || '[]');
              if (Array.isArray(parsedAppLogos)) appLogos = parsedAppLogos.filter(Boolean).slice(0, 3);
            } catch {
              appLogos = [];
            }
            if (appLogos.length === 0 && settings.app_logo_path) {
              appLogos = [settings.app_logo_path];
            }
            const updateMenuStatus = (menuId, statusVal) => {
              const nextMap = { ...menuStatus, [menuId]: statusVal };
              if (statusVal === 'active') delete nextMap[menuId];
              updateField('menu_status_json', JSON.stringify(nextMap));
            };
            const menuList = [
              { id: 'buat-surat', label: 'Buat Surat' },
              { id: 'riwayat-surat', label: 'Riwayat Surat' },
              { id: 'jenis-surat', label: 'Jenis Surat' },
              { id: 'template-surat', label: 'Template Surat' },
              { id: 'nomor-surat', label: 'Nomor Surat' },
              { id: 'peta-wilayah', label: 'Peta Wilayah' },
              { id: 'laporan', label: 'Laporan' },
              { id: 'backup-restore', label: 'Backup & Restore' },
              { id: 'log-aktivitas', label: 'Log Aktivitas' },
              { id: 'manajemen-pengguna', label: 'Manajemen Pengguna' }
            ];
            return (
              <div className="space-y-6">
                <SuperAdminMonitoring />
                <section className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-5 space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#302820]">Kontrol Status Menu (Super Admin)</h2>
                    <p className="text-xs text-accent-muted mt-0.5">
                      Nonaktifkan menu sementara untuk perbaikan atau tandai sebagai fitur segera rilis. Menu yang dinonaktifkan akan tampil buram (blur) bagi pengguna.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {menuList.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-white px-4 py-2.5">
                        <span className="text-xs font-bold text-[#302820]">{m.label}</span>
                        <DropdownSelect
                          value={menuStatus[m.id] || 'active'}
                          onChange={(nextVal) => updateMenuStatus(m.id, nextVal)}
                          ariaLabel={`Status menu ${m.label}`}
                          options={[
                            { value: 'active', label: 'Aktif (Normal)' },
                            { value: 'maintenance', label: 'Sedang Perbaikan' },
                            { value: 'coming_soon', label: 'Segera Rilis' }
                          ]}
                          className="min-w-[175px]"
                          buttonClassName="rounded-lg border border-accent-border bg-accent-subtle px-3 py-1.5 text-xs font-semibold text-[#302820]"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-[#302820]">Kustomisasi Logo Aplikasi &amp; Footer Mitra</h3>
                    <p className="text-xs text-accent-muted mt-0.5">
                      Ubah logo aplikasi di Sidebar/Footer atau tambahkan logo mitra tambahan pada bagian Footer.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3 rounded-xl border border-accent-border bg-accent-subtle/40 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold text-accent">Logo Aplikasi (Maks. 3 Logo)</div>
                        {appLogos.length < 3 && (
                          <button
                            type="button"
                            onClick={() => handleUpload('app_logo')}
                            className="px-3 py-1 rounded-lg bg-accent text-white text-[11px] font-bold cursor-pointer"
                          >
                            + Tambah Logo ({appLogos.length}/3)
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-accent-muted">
                        Logo No. 1 menjadi pilihan default. Pilih logo yang ingin ditampilkan di Sidebar &amp; Brand Footer.
                      </p>
                      <div className="space-y-2">
                        {appLogos.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-accent-border bg-white p-4 text-center text-xs text-accent-muted">
                            Belum ada logo aplikasi khusus (saat ini memakai Logo Desa default).
                          </div>
                        ) : (
                          appLogos.map((logoUrl, idx) => {
                            const isSelected = (settings.app_logo_path || appLogos[0]) === logoUrl;
                            return (
                              <div
                                key={`${logoUrl}-${idx}`}
                                className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 bg-white ${
                                  isSelected ? 'border-accent ring-1 ring-accent' : 'border-accent-border'
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-12 h-12 rounded-lg border border-accent-border bg-accent-subtle/40 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                    <img src={logoUrl} alt={`Logo ${idx + 1}`} className="max-w-full max-h-full object-contain" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-[#302820] flex items-center gap-1.5">
                                      <span>Logo {idx + 1}</span>
                                      {idx === 0 && (
                                        <span className="px-1.5 py-0.5 rounded bg-accent-soft text-accent text-[10px] font-bold">
                                          Default
                                        </span>
                                      )}
                                      {isSelected && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                          Dipakai
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {!isSelected && (
                                    <button
                                      type="button"
                                      onClick={() => updateField('app_logo_path', logoUrl)}
                                      className="px-2.5 py-1 rounded-lg bg-accent text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Pilih
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleUpload('app_logo', idx)}
                                    className="px-2.5 py-1 rounded-lg border border-accent-border bg-accent-subtle text-accent text-[11px] font-bold cursor-pointer"
                                  >
                                    Ubah
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextLogos = appLogos.filter((_, i) => i !== idx);
                                      const nextActive =
                                        settings.app_logo_path === logoUrl
                                          ? nextLogos[0] || ''
                                          : settings.app_logo_path;
                                      const next = {
                                        ...settings,
                                        app_logos_json: JSON.stringify(nextLogos),
                                        app_logo_path: nextActive
                                      };
                                      setSettings(next);
                                      onDirtyChange?.(settingsDiffer(next, savedSettings));
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 text-[11px] font-bold cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                      {settings.app_logo_path && (
                        <button
                          type="button"
                          onClick={() => updateField('app_logo_path', '')}
                          className="px-3 py-1 rounded-lg border border-accent-border bg-white text-accent-dark text-[11px] font-semibold cursor-pointer"
                        >
                          Pakai Logo Desa Bawaan
                        </button>
                      )}
                    </div>

                    <div className="space-y-3 rounded-xl border border-accent-border bg-accent-subtle/40 p-4">
                      <div className="text-xs font-bold text-accent">Logo Mitra Tambahan di Footer</div>
                      <div className="flex flex-wrap gap-2 min-h-[5rem] items-center">
                        {extraFooterLogos.length === 0 ? (
                          <span className="text-xs text-accent-muted italic">Belum ada logo mitra tambahan.</span>
                        ) : (
                          extraFooterLogos.map((url, idx) => (
                            <div key={`${url}-${idx}`} className="relative group w-16 h-16 rounded-lg border border-accent-border bg-white p-1 flex items-center justify-center">
                              <img src={url} alt={`Mitra ${idx + 1}`} className="max-w-full max-h-full object-contain" />
                              <button
                                type="button"
                                onClick={() => {
                                  const filtered = extraFooterLogos.filter((_, i) => i !== idx);
                                  updateField('footer_extra_logos_json', JSON.stringify(filtered));
                                }}
                                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer"
                                title="Hapus logo"
                              >
                                ×
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUpload('footer_logo')}
                        className="px-3.5 py-1.5 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                      >
                        + Tambah Logo Footer
                      </button>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-[#302820]">Mode Pemeliharaan &amp; Pengumuman Sistem</h3>
                    <p className="text-xs text-accent-muted mt-0.5">
                      Kelola pemeliharaan global aplikasi serta banner pengumuman di bagian atas layar untuk seluruh pengguna.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-subtle/40 px-4 py-3">
                      <div>
                        <div className="text-xs font-bold text-[#302820]">Mode Pemeliharaan Global</div>
                        <p className="text-[11px] text-accent-muted mt-0.5">
                          Jika aktif, hanya Super Admin yang dapat mengakses aplikasi; pengguna lain melihat layar pemeliharaan.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'global_maintenance_mode',
                            settings.global_maintenance_mode === 'true' ? 'false' : 'true'
                          )
                        }
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                          settings.global_maintenance_mode === 'true'
                            ? 'bg-red-600 text-white'
                            : 'bg-white border border-accent-border text-accent'
                        }`}
                      >
                        {settings.global_maintenance_mode === 'true' ? 'Aktif (Terkunci)' : 'Nonaktif'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-subtle/40 px-4 py-3">
                      <div>
                        <div className="text-xs font-bold text-[#302820]">Tampilkan Banner Pengumuman</div>
                        <p className="text-[11px] text-accent-muted mt-0.5">
                          Tampilkan pesan informasi atau peringatan penting di atas halaman utama.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'system_banner_enabled',
                            settings.system_banner_enabled === 'true' ? 'false' : 'true'
                          )
                        }
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                          settings.system_banner_enabled === 'true'
                            ? 'bg-accent text-white'
                            : 'bg-white border border-accent-border text-accent'
                        }`}
                      >
                        {settings.system_banner_enabled === 'true' ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4">
                    <div>
                      <label className="block text-xs font-bold text-accent mb-1">Teks Pengumuman Sistem</label>
                      <input
                        type="text"
                        value={settings.system_banner_text || ''}
                        onChange={(e) => updateField('system_banner_text', e.target.value)}
                        placeholder="Contoh: Pemeliharaan rutin sistem dijadwalkan pukul 22.00 WIB."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border text-xs focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-accent mb-1">Warna / Tingkat Banner</label>
                      <DropdownSelect
                        value={settings.system_banner_tone || 'info'}
                        onChange={(val) => updateField('system_banner_tone', val)}
                        ariaLabel="Warna banner pengumuman"
                        options={[
                          { value: 'info', label: 'Informasi (Biru)' },
                          { value: 'success', label: 'Sukses (Hijau)' },
                          { value: 'warning', label: 'Peringatan (Kuning)' },
                          { value: 'danger', label: 'Darurat (Merah)' }
                        ]}
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-accent-border bg-white p-5 space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-[#302820]">Identitas Aplikasi, Footer &amp; Kebijakan Digital</h3>
                    <p className="text-xs text-accent-muted mt-0.5">
                      Sesuaikan nama aplikasi pada Sidebar/Footer, teks hak cipta, serta kebijakan tanda tangan digital.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-accent mb-1">Nama Aplikasi (Sidebar &amp; Footer)</label>
                      <input
                        type="text"
                        value={settings.app_title || ''}
                        onChange={(e) => updateField('app_title', e.target.value)}
                        placeholder="SIPANDU NGIMBANG"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border text-xs focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-accent mb-1">Teks Hak Cipta Footer</label>
                      <input
                        type="text"
                        value={settings.footer_copyright_text || ''}
                        onChange={(e) => updateField('footer_copyright_text', e.target.value)}
                        placeholder={`Hak Cipta © ${new Date().getFullYear()} Ahmad Wahid Al A`}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border text-xs focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-accent mb-1">Durasi Sesi Login (Hari)</label>
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={settings.session_duration_days || '7'}
                        onChange={(e) => updateField('session_duration_days', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border text-xs focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-subtle/40 px-4 py-3">
                    <div>
                      <div className="text-xs font-bold text-[#302820]">Izinkan Tanda Tangan &amp; Stempel Digital</div>
                      <p className="text-[11px] text-accent-muted mt-0.5">
                        Aktifkan atau nonaktifkan fitur pembubuhan tanda tangan digital pada seluruh layanan surat.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'allow_digital_signature',
                          settings.allow_digital_signature === 'false' ? 'true' : 'false'
                        )
                      }
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                        settings.allow_digital_signature !== 'false'
                          ? 'bg-accent text-white'
                          : 'bg-white border border-accent-border text-accent'
                      }`}
                    >
                      {settings.allow_digital_signature !== 'false' ? 'Diizinkan' : 'Dinonaktifkan'}
                    </button>
                  </div>
                </section>
              </div>
            );
          })()}
        </div>
      </div>

      <Modal
        open={navigationPending}
        onClose={onCancelNavigation}
        title="Simpan perubahan pengaturan?"
        maxWidth="max-w-md"
      >
        <p className="text-sm text-accent-dark">
          Ada perubahan yang belum disimpan. Simpan sebelum berpindah menu?
        </p>
        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={handleDiscardAndLeave}
            disabled={saving || uploading}
            className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-sm font-bold hover:bg-red-50 disabled:opacity-50"
          >
            Tidak, buang perubahan
          </button>
          <button
            type="button"
            onClick={onCancelNavigation}
            disabled={saving || uploading}
            className="px-4 py-2 rounded-xl border border-accent-border text-accent-dark text-sm font-bold hover:bg-accent-subtle disabled:opacity-50"
          >
            Tetap di sini
          </button>
          <button
            type="button"
            onClick={() => handleSaveChanges(true)}
            disabled={saving || uploading}
            className="px-4 py-2 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Ya, simpan & lanjut'}
          </button>
        </div>
      </Modal>
      <SuccessToastPopup message={msg} />
      <SignaturePadModal
        open={!!sigPadTarget}
        onClose={() => setSigPadTarget(null)}
        onSave={handleSaveDrawnSignature}
        title={
          sigPadTarget === 'signature_sekdes'
            ? 'Buat Tanda Tangan Sekretaris Desa'
            : sigPadTarget === 'signature_applicant'
              ? 'Buat Tanda Tangan Pengusul'
              : 'Buat Tanda Tangan Kepala Desa'
        }
      />
    </div>
  );
}
