import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DropdownSelect } from '../components/DropdownSelect';

const CATEGORIES = ['Semua', 'Kependudukan', 'Sosial dan Ekonomi', 'Pertanahan', 'Pengantar', 'Pemerintahan'];

export function LetterTypesPage({ user, onUseTemplate, onEditTemplate }) {
  const [templates, setTemplates] = useState([]);
  const [category, setCategory] = useState('Semua');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // New type form (admin)
  const [form, setForm] = useState({
    code: '',
    category: 'Kependudukan',
    name: '',
    klasifikasi_kode: '470',
    description: '',
    title: ''
  });

  const isAdmin = ['admin', 'super_admin'].includes(user?.role);

  const loadTemplates = () => {
    setLoading(true);
    apiFetch('/api/templates')
      .then((res) => setTemplates(res.templates || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const filtered = templates.filter((t) => {
    const matchCat = category === 'Semua' || t.category === category;
    const q = search.trim().toLowerCase();
    const matchQ = !q || t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handleAddType = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const defaultBody = `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
<p>Nama: <strong>{{nama}}</strong><br/>NIK: {{nik}}<br/>Alamat: {{alamat}}, RT/RW {{rt_rw}}, Desa {{desa}}, Kec. {{kecamatan}}, Kab. {{kabupaten}}</p>
<p>Adalah benar warga Desa Ngimbang. Surat ini dibuat untuk keperluan sebagaimana mestinya.</p>`;

      await apiFetch('/api/templates', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          title: form.title || form.name.toUpperCase(),
          body_html: defaultBody,
          extra_fields: [{ name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Keperluan surat' }]
        })
      });
      setAddModalOpen(false);
      setForm({ code: '', category: 'Kependudukan', name: '', klasifikasi_kode: '470', description: '', title: '' });
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (tpl) => {
    setDeleteTarget(tpl);
    setError('');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiFetch(`/api/templates/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Daftar Jenis Surat</h1>
          <p className="text-sm text-accent-muted">
            Tersedia {templates.length} jenis surat administrasi resmi Desa Ngimbang dalam 5 kategori.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-bold flex items-center gap-2 cursor-pointer self-start"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Tambah Jenis Surat</span>
          </button>
        )}
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-accent-border">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                category === cat ? 'bg-accent text-white' : 'bg-accent-subtle text-accent-muted hover:bg-accent-soft'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari jenis atau kode surat..."
          className="px-3.5 py-2 rounded-xl border border-accent-border bg-accent-subtle text-sm w-full md:w-64 focus:outline-none focus:border-accent"
        />
      </div>

      {loading ? (
        <div className="py-12 text-center text-accent-dark">Memuat jenis surat...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-2xl p-5 border border-accent-border shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-accent-soft text-accent font-mono-code text-xs font-bold">
                    {t.code} • {t.klasifikasi_kode}
                  </span>
                  <span className="text-[11px] font-semibold text-accent-dark">{t.category}</span>
                </div>
                <h3 className="font-bold text-base text-[#302820]">{t.name}</h3>
                <p className="text-xs text-accent-muted mt-1 line-clamp-2">{t.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-accent-border flex items-center justify-between gap-2">
                <button
                  onClick={() => onUseTemplate(t.id)}
                  className="px-3.5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">edit_document</span>
                  <span>Buat Surat</span>
                </button>
                {isAdmin && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => onEditTemplate(t.id)}
                      className="p-2 rounded-lg text-accent-dark hover:bg-accent-soft cursor-pointer"
                      title="Edit Template"
                    >
                      <span className="material-symbols-outlined text-[18px]">tune</span>
                    </button>
                    <button
                      onClick={() => handleDelete(t)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Hapus Jenis Surat"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={addModalOpen} onClose={() => setAddModalOpen(false)} title="Tambah Jenis Surat Baru" maxWidth="max-w-lg">
        <form onSubmit={handleAddType} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-accent mb-1">Kode Unik *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="Misal: SKDU"
                className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-mono-code uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-accent mb-1">Kode Klasifikasi</label>
              <input
                type="text"
                value={form.klasifikasi_kode}
                onChange={(e) => setForm({ ...form, klasifikasi_kode: e.target.value })}
                placeholder="470"
                className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-mono-code"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-accent mb-1">Kategori *</label>
            <DropdownSelect
              value={form.category}
              onChange={(value) => setForm({ ...form, category: value })}
              ariaLabel="Kategori surat"
              options={CATEGORIES.filter((c) => c !== 'Semua').map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-accent mb-1">Nama Jenis Surat *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Surat Keterangan Domisili Usaha"
              className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-accent mb-1">Judul di Dokumen</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="SURAT KETERANGAN DOMISILI USAHA"
              className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-accent mb-1">Deskripsi Singkat</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-accent-border text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-accent text-white text-sm font-bold cursor-pointer"
            >
              Simpan Jenis Surat
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        title="Hapus jenis surat?"
        description={`Jenis surat “${deleteTarget?.name || ''}” akan dihapus atau dinonaktifkan sesuai riwayat penggunaannya.`}
        confirmLabel="Hapus jenis surat"
        variant="danger"
        loading={deleteBusy}
        error={error}
      />
    </div>
  );
}
