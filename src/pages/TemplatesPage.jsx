import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../lib/api';
import { LetterDocument } from '../components/LetterDocument';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { DropdownSelect } from '../components/DropdownSelect';
import { useA4PreviewScale } from '../hooks/useA4PreviewScale';
import { buildTemplatePreview } from '../lib/templatePreview';

const VARIABLES = [
  '{{nama}}', '{{nik}}', '{{nomor_kk}}', '{{tempat_lahir}}', '{{tanggal_lahir}}',
  '{{jenis_kelamin}}', '{{agama}}', '{{status_perkawinan}}', '{{pekerjaan}}',
  '{{alamat}}', '{{rt_rw}}', '{{desa}}', '{{kecamatan}}', '{{kabupaten}}',
  '{{nomor_surat}}', '{{tanggal_surat}}', '{{nama_kepala_desa}}', '{{jabatan_kepala_desa}}'
];

export function TemplatesPage({ user, initialTemplateId, onDirtyChange }) {
  const [templates, setTemplates] = useState([]);
  const [settings, setSettings] = useState({});
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');
  const [applyStyleConfirmOpen, setApplyStyleConfirmOpen] = useState(false);
  const [applyStyleBusy, setApplyStyleBusy] = useState(false);
  const [applyStyleError, setApplyStyleError] = useState('');
  const textareaRef = useRef(null);
  const { previewWrapRef, previewScale } = useA4PreviewScale();

  const isAdmin = user?.role === 'admin';

  const loadAll = async (keepId) => {
    const [tplRes, setRes] = await Promise.all([apiFetch('/api/templates'), apiFetch('/api/settings')]);
    const list = tplRes.templates || [];
    setTemplates(list);
    setSettings(setRes.settings || {});
    const targetId = keepId || initialTemplateId || (list[0]?.id ? String(list[0].id) : '');
    if (targetId) {
      const found = list.find((t) => String(t.id) === String(targetId));
      if (found) {
        setSelectedId(String(found.id));
        setForm({ ...found });
      } else if (list.length) {
        setSelectedId(String(list[0].id));
        setForm({ ...list[0] });
        setError('Template yang sebelumnya dipilih sudah tidak tersedia. Template pertama dimuat sebagai pengganti.');
      } else {
        setSelectedId('');
        setForm(null);
      }
    } else {
      setSelectedId('');
      setForm(null);
    }
  };

  useEffect(() => {
    loadAll(initialTemplateId).catch((err) => setError(err.message));
  }, [initialTemplateId]);

  useEffect(() => {
    const orig = templates.find((t) => String(t.id) === String(selectedId));
    if (!orig || !form) {
      onDirtyChange?.(false);
      return;
    }
    const isDirty =
      form.name !== orig.name ||
      form.title !== orig.title ||
      form.body_html !== orig.body_html ||
      JSON.stringify(form.style_config) !== JSON.stringify(orig.style_config);
    onDirtyChange?.(isDirty);
  }, [form, selectedId, templates, onDirtyChange]);

  const handleSelect = (id) => {
    setSelectedId(id);
    const found = templates.find((t) => String(t.id) === String(id));
    if (found) {
      setForm({ ...found });
      setMsg('');
      setError('');
    }
  };

  const insertVariable = (varToken) => {
    if (!isAdmin || !form) return;
    const el = textareaRef.current;
    if (!el) {
      setForm({ ...form, body_html: form.body_html + ' ' + varToken });
      return;
    }
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const nextBody = form.body_html.slice(0, start) + varToken + form.body_html.slice(end);
    setForm({ ...form, body_html: nextBody });
  };

  const wrapTag = (tag) => {
    if (!isAdmin || !form) return;
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selected = form.body_html.slice(start, end) || 'Teks';
    const wrapped = `<${tag}>${selected}</${tag}>`;
    setForm({ ...form, body_html: form.body_html.slice(0, start) + wrapped + form.body_html.slice(end) });
  };

  const handleSave = async () => {
    if (!isAdmin || !form) return;
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await apiFetch(`/api/templates/${form.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: form.name,
          klasifikasi_kode: form.klasifikasi_kode,
          title: form.title,
          description: form.description,
          body_html: form.body_html,
          style_config: form.style_config
        })
      });
      setMsg('Template berhasil disimpan.');
      onDirtyChange?.(false);
      await loadAll(form.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!isAdmin || !form) return;
    try {
      const res = await apiFetch(`/api/templates/${form.id}/duplicate`, { method: 'POST' });
      setMsg('Template berhasil diduplikasi.');
      await loadAll(res.template.id);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetDefault = async () => {
    if (!isAdmin || !form) return;
    setResetBusy(true);
    setResetError('');
    try {
      await apiFetch(`/api/templates/${form.id}/reset`, { method: 'POST' });
      setMsg('Template berhasil direset ke versi bawaan.');
      await loadAll(form.id);
      setResetConfirmOpen(false);
    } catch (err) {
      setResetError(err.message);
    } finally {
      setResetBusy(false);
    }
  };

  const handleApplyStyleToAll = async () => {
    if (!isAdmin || !form) return;
    setApplyStyleBusy(true);
    setApplyStyleError('');
    setMsg('');
    setError('');
    try {
      let result;
      try {
        result = await apiFetch('/api/templates/apply-style', {
          method: 'PUT',
          body: JSON.stringify({ style_config: form.style_config })
        });
      } catch (err) {
        if (err.status !== 404 || err.message !== 'Template surat tidak ditemukan.') throw err;
        const allTemplates = await apiFetch('/api/templates?includeInactive=true');
        const sharedKeys = [
          'fontFamily',
          'fontSize',
          'lineHeight',
          'textAlign',
          'marginTop',
          'marginRight',
          'marginBottom',
          'marginLeft'
        ];
        for (const template of allTemplates.templates || []) {
          const styleConfig = { ...template.style_config };
          for (const key of sharedKeys) styleConfig[key] = form.style_config[key];
          await apiFetch(`/api/templates/${template.id}`, {
            method: 'PUT',
            body: JSON.stringify({ style_config: styleConfig })
          });
        }
        result = { updatedCount: (allTemplates.templates || []).length };
      }
      setMsg(`Font, spasi, perataan, dan margin berhasil diterapkan ke ${result.updatedCount} jenis surat.`);
      await loadAll(form.id);
      setApplyStyleConfirmOpen(false);
    } catch (err) {
      setApplyStyleError(err.message);
    } finally {
      setApplyStyleBusy(false);
    }
  };

  const { previewData, renderedPreviewBody } = buildTemplatePreview(form, settings);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Editor Template Surat</h1>
          <p className="text-sm text-accent-muted">
            {isAdmin
              ? 'Sesuaikan isi dokumen, variabel dinamis, font, margin, dan tata letak surat Desa Ngimbang.'
              : 'Lihat dan pratinjau format template surat resmi Desa Ngimbang.'}
          </p>
        </div>

        {isAdmin && form && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleDuplicate}
              className="px-3.5 py-2 rounded-xl border border-accent-border bg-white text-xs font-bold text-accent hover:bg-accent-soft cursor-pointer"
            >
              Duplikasi
            </button>
            <button
              onClick={() => {
                setResetError('');
                setResetConfirmOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              Reset Bawaan
            </button>
            <button
              onClick={() => {
                setApplyStyleError('');
                setApplyStyleConfirmOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl border border-accent-border bg-white text-xs font-bold text-accent hover:bg-accent-soft cursor-pointer"
            >
              Terapkan Format ke Semua
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Template'}
            </button>
          </div>
        )}
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="bg-white rounded-2xl p-4 border border-accent-border">
        <label className="block text-xs font-bold text-accent mb-1.5">Pilih Template Surat</label>
        <DropdownSelect
          value={selectedId}
          onChange={handleSelect}
          ariaLabel="Pilih template surat"
          placeholder="Pilih template surat"
          options={templates.map((t) => ({
            value: String(t.id),
            label: `[${t.code}] ${t.name} - ${t.category}`
          }))}
          size="large"
        />
      </div>

      {form && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Editor Controls */}
          <div className="xl:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-accent-border space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-accent mb-1">Judul Dokumen Surat</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-bold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">Kode Klasifikasi</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={form.klasifikasi_kode}
                    onChange={(e) => setForm({ ...form, klasifikasi_kode: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-mono-code"
                  />
                </div>
              </div>

              {/* Typography & Layout Settings */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-accent-border">
                <div>
                  <label className="block text-[11px] font-bold text-accent-muted mb-1">Font</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={form.style_config?.fontFamily || 'Times New Roman'}
                    onChange={(value) =>
                      setForm({ ...form, style_config: { ...form.style_config, fontFamily: value } })
                    }
                    ariaLabel="Font template"
                    options={[
                      { value: 'Times New Roman', label: 'Times New Roman' },
                      { value: 'Arial', label: 'Arial' },
                      { value: 'Georgia', label: 'Georgia' },
                      { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans' }
                    ]}
                    size="compact"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-accent-muted mb-1">Ukuran (pt)</label>
                  <input
                    type="number"
                    disabled={!isAdmin}
                    min={9}
                    max={16}
                    value={form.style_config?.fontSize || 12}
                    onChange={(e) =>
                      setForm({ ...form, style_config: { ...form.style_config, fontSize: Number(e.target.value) } })
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-accent-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-accent-muted mb-1">Spasi Baris</label>
                  <input
                    type="number"
                    step="0.1"
                    disabled={!isAdmin}
                    min={1}
                    max={2.5}
                    value={form.style_config?.lineHeight || 1.5}
                    onChange={(e) =>
                      setForm({ ...form, style_config: { ...form.style_config, lineHeight: Number(e.target.value) } })
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-accent-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-accent-muted mb-1">Perataan</label>
                  <DropdownSelect
                    disabled={!isAdmin}
                    value={form.style_config?.textAlign || 'justify'}
                    onChange={(value) =>
                      setForm({ ...form, style_config: { ...form.style_config, textAlign: value } })
                    }
                    ariaLabel="Perataan template"
                    options={[
                      { value: 'justify', label: 'Rata Kiri-Kanan' },
                      { value: 'left', label: 'Rata Kiri' },
                      { value: 'center', label: 'Tengah' }
                    ]}
                    size="compact"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[
                  ['marginTop', 'Atas (cm)', 3],
                  ['marginRight', 'Kanan (cm)', 3],
                  ['marginBottom', 'Bawah (cm)', 3],
                  ['marginLeft', 'Kiri (cm)', 4]
                ].map(([key, label, defaultCm]) => (
                  <div key={key}>
                    <label className="block text-[10px] font-bold text-accent-muted mb-1">{label}</label>
                    <input
                      type="number"
                      disabled={!isAdmin}
                      min={0}
                      max={10}
                      step="0.1"
                      value={((form.style_config?.[key] ?? defaultCm * 10) / 10).toFixed(1)}
                      onChange={(e) =>
                        setForm({ ...form, style_config: { ...form.style_config, [key]: Number(e.target.value) * 10 } })
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-accent-border text-xs"
                    />
                  </div>

                ))}
              </div>

              {/* Formatting & Variables */}
              {isAdmin && (
                <div className="space-y-2 pt-2 border-t border-accent-border">
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => wrapTag('strong')} className="px-2.5 py-1 rounded bg-accent-soft text-xs font-bold cursor-pointer">
                      B
                    </button>
                    <button type="button" onClick={() => wrapTag('em')} className="px-2.5 py-1 rounded bg-accent-soft text-xs italic cursor-pointer">
                      I
                    </button>
                    <button type="button" onClick={() => wrapTag('u')} className="px-2.5 py-1 rounded bg-accent-soft text-xs underline cursor-pointer">
                      U
                    </button>
                    <button type="button" onClick={() => wrapTag('p')} className="px-2.5 py-1 rounded bg-accent-soft text-xs cursor-pointer">
                      Paragraf
                    </button>
                  </div>
                  <div className="text-[11px] font-bold text-accent-dark">Sisipkan Variabel Dinamis:</div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {VARIABLES.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => insertVariable(v)}
                        className="px-2 py-0.5 rounded bg-accent-subtle border border-accent-border hover:bg-accent-soft text-[11px] font-mono-code text-accent cursor-pointer"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-accent mb-1">Isi Template (HTML)</label>
                <textarea
                  ref={textareaRef}
                  rows={14}
                  disabled={!isAdmin}
                  value={form.body_html}
                  onChange={(e) => setForm({ ...form, body_html: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border font-mono-code text-xs leading-relaxed focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>

          {/* Live A4 Preview */}
          <div className="xl:col-span-6" ref={previewWrapRef}>
            <div className="bg-accent-soft-strong rounded-2xl p-4 border border-accent-border">
              <div className="text-xs font-bold text-accent uppercase tracking-wider mb-3">
                Preview Langsung Template (Ukuran A4)
              </div>
              <div className="overflow-y-auto overflow-x-hidden max-h-[calc(100vh-14rem)] rounded-xl border border-accent-border bg-neutral-200 p-3 flex justify-center">
                <div
                  style={{
                    width: `${Math.round(794 * previewScale)}px`,
                    height: `${Math.ceil(1123 * previewScale)}px`
                  }}
                  className="relative shrink-0"
                >
                  <div
                    style={{
                      transform: `scale(${previewScale})`,
                      transformOrigin: 'top left',
                      width: '794px'
                    }}
                  >
                    <LetterDocument
                      settings={settings}
                      title={form.title}
                      letterNumber={previewData.nomor_surat}
                      dateStr={previewData.tanggal_surat}
                      bodyHtml={renderedPreviewBody}
                      signatureMode="digital"
                      styleConfig={form.style_config || {}}
                    />
                  </div>
                </div>
              </div>
              <ConfirmDialog
                open={resetConfirmOpen}
                onClose={() => {
                  if (resetBusy) return;
                  setResetConfirmOpen(false);
                  setResetError('');
                }}
                onConfirm={handleResetDefault}
                title="Pulihkan template bawaan?"
                description={`Isi dan tata letak “${form?.name || 'template ini'}” akan dikembalikan ke versi bawaan. Perubahan template saat ini akan diganti.`}
                detail="Tindakan ini tidak memengaruhi surat yang sudah tersimpan di arsip."
                confirmLabel="Pulihkan bawaan"
                variant="danger"
                loading={resetBusy}
                error={resetError}
              />
              <ConfirmDialog
                open={applyStyleConfirmOpen}
                onClose={() => {
                  if (applyStyleBusy) return;
                  setApplyStyleConfirmOpen(false);
                  setApplyStyleError('');
                }}
                onConfirm={handleApplyStyleToAll}
                title="Terapkan format ke semua surat?"
                description="Font, ukuran huruf, spasi baris, perataan, dan margin halaman dari template ini akan diterapkan ke semua jenis surat."
                detail="Isi template dan tata letak tanda tangan tidak akan diubah."
                confirmLabel="Terapkan ke semua"
                variant="default"
                loading={applyStyleBusy}
                error={applyStyleError}
              />
            </div>
          </div>
        </div>
      )}
      <Modal open={Boolean(msg)} onClose={() => setMsg('')} title="Berhasil" maxWidth="max-w-sm">
        <div className="text-center space-y-4 py-2">
          <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center animate-bounce">
            <span className="material-symbols-outlined text-3xl">check_circle</span>
          </div>
          <p className="text-sm font-semibold text-[#302820]">{msg}</p>
          <button
            type="button"
            onClick={() => setMsg('')}
            className="px-6 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold cursor-pointer"
          >
            Oke
          </button>
        </div>
      </Modal>
    </div>
  );
}
