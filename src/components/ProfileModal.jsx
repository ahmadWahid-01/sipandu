import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../lib/api';
import { Modal } from './Modal';

function getRoleLabel(role) {
  if (role === 'super_admin') return 'Super Administrator';
  if (role === 'admin') return 'Administrator';
  return 'Perangkat Desa';
}

export function ProfileModal({ open, onClose, user, onUserUpdated }) {
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [nip, setNip] = useState(user?.nip || '');
  const [jabatan, setJabatan] = useState(user?.jabatan || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  // Image crop state
  const [cropSrc, setCropSrc] = useState('');
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const cropImgRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (open && user) {
      setFullName(user.full_name || '');
      setNip(user.nip || '');
      setJabatan(user.jabatan || '');
      setError('');
      setMsg('');
      setCropSrc('');
      setCropZoom(1);
      setCropOffsetX(0);
      setCropOffsetY(0);
    }
  }, [open, user]);

  const handleSelectPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(String(reader.result || ''));
      setCropZoom(1);
      setCropOffsetX(0);
      setCropOffsetY(0);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveCroppedAvatar = async () => {
    const img = cropImgRef.current;
    if (!img || !cropSrc) return;
    setUploadingAvatar(true);
    setError('');
    setMsg('');
    try {
      const size = 320;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);

      const natW = img.naturalWidth || 1;
      const natH = img.naturalHeight || 1;
      const baseScale = Math.max(size / natW, size / natH);
      const scale = baseScale * cropZoom;
      const drawW = natW * scale;
      const drawH = natH * scale;
      const maxShiftX = Math.max(0, (drawW - size) / 2);
      const maxShiftY = Math.max(0, (drawH - size) / 2);
      const dx = (size - drawW) / 2 + (cropOffsetX / 100) * maxShiftX;
      const dy = (size - drawH) / 2 + (cropOffsetY / 100) * maxShiftY;

      ctx.drawImage(img, dx, dy, drawW, drawH);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 0.92));
      if (!blob) throw new Error('Gagal memproses hasil crop foto.');

      const formData = new FormData();
      formData.append('file', blob, 'avatar.png');
      const res = await fetch('/api/auth/profile/avatar', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah foto profil.');
      if (onUserUpdated && data.user) onUserUpdated(data.user);
      setCropSrc('');
      setMsg('Foto profil berhasil diperbarui.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    setError('');
    setMsg('');
    try {
      const res = await apiFetch('/api/auth/profile/avatar', { method: 'DELETE' });
      if (onUserUpdated && res.user) onUserUpdated(res.user);
      setMsg('Foto profil dihapus.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ full_name: fullName, nip, jabatan })
      });
      if (onUserUpdated && res.user) onUserUpdated(res.user);
      setMsg('Profil petugas berhasil disimpan.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.full_name || 'P')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Modal open={open} onClose={onClose} title="Pengaturan Profil Petugas" maxWidth="max-w-lg">
      <div className="space-y-5">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}
        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            {msg}
          </div>
        )}

        {/* Avatar & Crop Section */}
        <div className="rounded-2xl border border-accent-border bg-accent-subtle/40 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-20 h-20 rounded-2xl border-2 border-accent-border bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-sm">
              {user?.avatar_path ? (
                <img src={user.avatar_path} alt={user.full_name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xl font-extrabold text-accent">{initials}</span>
              )}
            </div>
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#302820]">@{user?.username}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-accent text-white">
                  {getRoleLabel(user?.role)} (Tetap)
                </span>
              </div>
              <p className="text-[11px] text-accent-muted">
                Status peran akun bersifat tetap. Anda dapat mengubah nama petugas, jabatan, dan foto profil (dengan crop).
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleSelectPhoto}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                >
                  Pilih &amp; Crop Foto
                </button>
                {user?.avatar_path && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>
          </div>

          {cropSrc && (
            <div className="rounded-xl border border-accent-border bg-white p-4 space-y-3">
              <div className="text-xs font-bold text-accent">Sesuaikan Area Crop Foto Profil</div>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-44 h-44 rounded-2xl overflow-hidden border-2 border-accent bg-neutral-100 shrink-0 flex items-center justify-center">
                  <img
                    ref={cropImgRef}
                    src={cropSrc}
                    alt="Preview Crop"
                    className="max-w-none select-none pointer-events-none"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: `scale(${cropZoom}) translate(${cropOffsetX * 0.35}%, ${cropOffsetY * 0.35}%)`,
                      transformOrigin: 'center center'
                    }}
                  />
                </div>
                <div className="flex-1 w-full space-y-2.5 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold text-[#302820] mb-1">
                      <span>Perbesar (Zoom)</span>
                      <span>{cropZoom.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.05"
                      value={cropZoom}
                      onChange={(e) => setCropZoom(parseFloat(e.target.value))}
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold text-[#302820] mb-1">
                      <span>Geser Horizontal</span>
                      <span>{cropOffsetX}%</span>
                    </div>
                    <input
                      type="range"
                      min="-100"
                      max="100"
                      step="2"
                      value={cropOffsetX}
                      onChange={(e) => setCropOffsetX(parseInt(e.target.value, 10))}
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold text-[#302820] mb-1">
                      <span>Geser Vertikal</span>
                      <span>{cropOffsetY}%</span>
                    </div>
                    <input
                      type="range"
                      min="-100"
                      max="100"
                      step="2"
                      value={cropOffsetY}
                      onChange={(e) => setCropOffsetY(parseInt(e.target.value, 10))}
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={handleSaveCroppedAvatar}
                      className="px-3.5 py-1.5 rounded-xl bg-accent text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {uploadingAvatar ? 'Mengunggah...' : 'Simpan Foto Crop'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropSrc('')}
                      className="px-3 py-1.5 rounded-xl border border-accent-border text-accent-dark font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Name / NIP / Jabatan Form */}
        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-accent mb-1">Nama Petugas</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-accent mb-1">Jabatan</label>
              <input
                type="text"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-accent mb-1">NIP / NIAP</label>
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3.5 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-accent-border text-xs font-semibold text-accent-dark cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
