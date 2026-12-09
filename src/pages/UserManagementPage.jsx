import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';
import { Modal } from '../components/Modal';
import { DropdownSelect } from '../components/DropdownSelect';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function UserManagementPage({ user, onUserChange, onSwitchUser }) {
  const isSuperAdmin = user?.role === 'super_admin';
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [confirmUser, setConfirmUser] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [switchTarget, setSwitchTarget] = useState(null);
  const [switchBusy, setSwitchBusy] = useState(false);
  const [switchError, setSwitchError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    username: '',
    password: '',
    full_name: '',
    nip: '',
    jabatan: 'Perangkat Desa',
    role: 'perangkat'
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadUsers = () => {
    setLoading(true);
    return apiFetch('/api/users')
      .then((res) => setUsers(res.users || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openAdd = () => {
    setEditUser(null);
    setShowPassword(false);
    setForm({ username: '', password: '', full_name: '', nip: '', jabatan: 'Perangkat Desa', role: 'perangkat' });
    setError('');
    setMsg('');
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditUser(u);
    setShowPassword(false);
    setForm({
      username: u.username,
      password: '',
      full_name: u.full_name,
      nip: u.nip || '',
      jabatan: u.jabatan || 'Perangkat Desa',
      role: u.role
    });
    setError('');
    setMsg('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      if (editUser) {
        const payload = {
          username: form.username,
          full_name: form.full_name,
          nip: form.nip,
          jabatan: form.jabatan,
          role: form.role
        };
        if (form.password.trim()) payload.password = form.password;
        const res = await apiFetch(`/api/users/${editUser.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        if (editUser.id === user?.id) onUserChange?.(res.user);
        setMsg('Data pengguna berhasil diperbarui.');
      } else {
        await apiFetch('/api/users', {
          method: 'POST',
          body: JSON.stringify(form)
        });
        setMsg('Akun pengguna baru berhasil dibuat.');
      }
      setModalOpen(false);
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActive = async (u) => {
    setConfirmError('');
    setConfirmUser({ user: u, action: 'toggle', nextActive: !u.is_active });
  };

  const requestDelete = (u) => {
    setConfirmError('');
    setConfirmUser({ user: u, action: 'delete' });
  };

  const confirmUserAction = async () => {
    if (!confirmUser) return;
    setConfirmBusy(true);
    setConfirmError('');
    try {
      if (confirmUser.action === 'delete') {
        await apiFetch(`/api/users/${confirmUser.user.id}`, { method: 'DELETE' });
        setMsg(`Akun @${confirmUser.user.username} berhasil dihapus.`);
      } else {
        await apiFetch(`/api/users/${confirmUser.user.id}`, {
          method: 'PUT',
          body: JSON.stringify({ is_active: confirmUser.nextActive })
        });
        setMsg(
          confirmUser.nextActive
            ? `Akun @${confirmUser.user.username} berhasil diaktifkan.`
            : `Akun @${confirmUser.user.username} berhasil dinonaktifkan.`
        );
      }
      setConfirmUser(null);
      await loadUsers();
    } catch (err) {
      setConfirmError(err.message);
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">Manajemen Pengguna</h1>
          <p className="text-sm text-accent-muted">
            Kelola akun Administrator dan Perangkat Desa yang berhak mengakses SIPANDU NGIMBANG.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-bold flex items-center gap-2 cursor-pointer self-start"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}
      {error && !modalOpen && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-accent-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-accent-subtle border-b border-accent-border text-[11px] font-bold uppercase tracking-wider text-accent-dark">
                <th className="py-3.5 px-4">Username</th>
                <th className="py-3.5 px-4">Nama Lengkap</th>
                <th className="py-3.5 px-4">NIP</th>
                <th className="py-3.5 px-4">Jabatan</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Login Terakhir</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-accent-border">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-accent-dark">Memuat data pengguna...</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-accent-subtle transition-colors">
                    <td className="py-3 px-4 font-mono-code font-bold text-[#302820]">@{u.username}</td>
                    <td className="py-3 px-4 font-semibold">{u.full_name}</td>
                    <td className="py-3 px-4 text-xs text-accent-muted">{u.nip || '-'}</td>
                    <td className="py-3 px-4 text-xs">{u.jabatan}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          u.role === 'super_admin'
                            ? 'bg-purple-700 text-white'
                            : u.role === 'admin'
                              ? 'bg-accent text-white'
                              : 'bg-accent-soft text-accent'
                        }`}
                      >
                        {u.role === 'super_admin'
                          ? 'SUPER ADMIN'
                          : u.role === 'admin'
                            ? 'ADMINISTRATOR'
                            : 'PERANGKAT DESA'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {u.is_active ? 'AKTIF' : 'NONAKTIF'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-accent-muted">{u.last_login_at || 'Belum pernah login'}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex gap-1 items-center">
                        {u.role === 'super_admin' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold">
                            <span className="material-symbols-outlined text-[14px]">lock</span>
                            Dilindungi
                          </span>
                        ) : (
                          <>
                            {isSuperAdmin && u.id !== user?.id && Boolean(u.is_active) && (
                              <button
                                onClick={() => {
                                  setSwitchError('');
                                  setSwitchTarget(u);
                                }}
                                className="p-1.5 rounded-lg text-purple-700 hover:bg-purple-50 cursor-pointer"
                                title="Ganti Akun (Masuk sebagai pengguna ini)"
                              >
                                <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
                              </button>
                            )}
                            <button
                              onClick={() => openEdit(u)}
                              className="p-1.5 rounded-lg text-accent-dark hover:bg-accent-soft cursor-pointer"
                              title="Edit Pengguna"
                            >
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                            </button>
                            <button
                              onClick={() => toggleActive(u)}
                              disabled={u.id === user?.id}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                u.id === user?.id
                                  ? 'text-accent-muted opacity-40 cursor-not-allowed'
                                  : u.is_active
                                  ? 'text-red-600 hover:bg-red-50'
                                  : 'text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={
                                u.id === user?.id
                                  ? 'Tidak dapat menonaktifkan akun sendiri'
                                  : u.is_active
                                  ? 'Nonaktifkan Akun'
                                  : 'Aktifkan Akun'
                              }
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                {u.is_active ? 'person_off' : 'person'}
                              </span>
                            </button>
                            {u.id !== user?.id && (
                              <button
                                onClick={() => requestDelete(u)}
                                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                                title="Hapus Akun Permanen"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmUser}
        onClose={() => {
          setConfirmUser(null);
          setConfirmError('');
        }}
        onConfirm={confirmUserAction}
        title={
          confirmUser?.action === 'delete'
            ? 'Hapus akun secara permanen?'
            : confirmUser?.nextActive
            ? 'Aktifkan akun pengguna?'
            : 'Nonaktifkan akun pengguna?'
        }
        description={
          confirmUser?.action === 'delete'
            ? `Akun ${confirmUser?.user.full_name} (@${confirmUser?.user.username}) akan dihapus permanen dan tidak bisa digunakan untuk masuk lagi.`
            : confirmUser?.nextActive
            ? `Akun ${confirmUser?.user.full_name} (@${confirmUser?.user.username}) akan dapat digunakan kembali untuk masuk ke SIPANDU.`
            : `Akun ${confirmUser?.user.full_name} (@${confirmUser?.user.username}) tidak dapat digunakan untuk masuk selama dinonaktifkan.`
        }
        detail={
          confirmUser?.action === 'delete'
            ? 'Tindakan ini tidak dapat dibatalkan. Akun dengan riwayat surat tidak bisa dihapus; nonaktifkan akun tersebut agar arsip tetap utuh.'
            : 'Riwayat surat dan aktivitas akun tetap tersimpan.'
        }
        confirmLabel={
          confirmUser?.action === 'delete'
            ? 'Hapus permanen'
            : confirmUser?.nextActive
            ? 'Ya, aktifkan'
            : 'Ya, nonaktifkan'
        }
        variant={
          confirmUser?.action === 'delete' || !confirmUser?.nextActive ? 'danger' : 'primary'
        }
        loading={confirmBusy}
        error={confirmError}
      />

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setShowPassword(false);
        }}
        title={editUser ? `Edit Pengguna: ${editUser.full_name}` : 'Tambah Pengguna Baru'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && modalOpen && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-accent mb-1">Username *</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="Contoh: sekdes_ngimbang"
                className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-mono-code disabled:bg-accent-soft"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-accent mb-1">
                Password {editUser ? '(Kosongkan jika tidak diubah)' : '*'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required={!editUser}
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editUser ? 'Password baru (opsional)' : 'Min. 6 karakter'}
                  className="w-full px-3 pr-11 py-2 rounded-xl border border-accent-border text-sm"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-accent-muted hover:text-accent cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password baru' : 'Tampilkan password baru'}
                  title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  <span className="material-symbols-outlined text-[19px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              {editUser && (
                <p className="mt-1 text-[11px] leading-relaxed text-accent-muted">
                  Password lama tersimpan sebagai hash sehingga tidak dapat dilihat. Isi kolom ini untuk menggantinya.
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-accent mb-1">Nama Lengkap *</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Nama lengkap pengguna"
              className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-accent mb-1">NIP (Opsional)</label>
              <input
                type="text"
                value={form.nip}
                onChange={(e) => setForm({ ...form, nip: e.target.value })}
                placeholder="Nomor Induk Pegawai"
                className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm font-mono-code"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-accent mb-1">Jabatan</label>
              <input
                type="text"
                value={form.jabatan}
                onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                placeholder="Contoh: Sekretaris Desa / Kaur Umum"
                className="w-full px-3 py-2 rounded-xl border border-accent-border text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-accent mb-1">Role Hak Akses</label>
            <DropdownSelect
              value={form.role}
              onChange={(value) => setForm({ ...form, role: value })}
              ariaLabel="Role hak akses"
              options={[
                { value: 'perangkat', label: 'Perangkat Desa (Akses Terbatas)' },
                { value: 'admin', label: 'Administrator (Akses Penuh)' },
                ...(isSuperAdmin ? [{ value: 'super_admin', label: 'Super Admin (Kontrol Penuh Sistem)' }] : [])
              ]}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setShowPassword(false);
              }}
              className="px-4 py-2 rounded-xl border border-accent-border text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-bold cursor-pointer"
            >
              {editUser ? 'Simpan Perubahan' : 'Buat Akun Pengguna'}
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={!!switchTarget}
        onClose={() => {
          if (!switchBusy) {
            setSwitchTarget(null);
            setSwitchError('');
          }
        }}
        onConfirm={async () => {
          if (!switchTarget) return;
          setSwitchBusy(true);
          setSwitchError('');
          try {
            const res = await apiFetch(`/api/users/${switchTarget.id}/impersonate`, { method: 'POST' });
            setSwitchTarget(null);
            if (res.user && onSwitchUser) onSwitchUser(res.user);
          } catch (err) {
            setSwitchError(err.message);
          } finally {
            setSwitchBusy(false);
          }
        }}
        title="Beralih ke Akun Pengguna?"
        description={`Anda akan masuk ke sistem sebagai ${switchTarget?.full_name || ''} (@${switchTarget?.username || ''}).`}
        detail="Untuk kembali ke akun Super Admin nanti, silakan logout lalu login kembali menggunakan akun Super Admin."
        confirmLabel="Ya, Beralih Akun"
        variant="warning"
        loading={switchBusy}
        error={switchError}
      />
    </div>
  );
}
