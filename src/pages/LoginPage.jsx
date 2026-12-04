import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';
import { BatikPattern } from '../components/BatikPattern';
import { isNusantaraBatikTheme } from '../components/BatikNusantaraSvg';
import { InstallAppButton } from '../components/InstallAppButton';
import { Modal } from '../components/Modal';

export function LoginPage({
  onLoginSuccess,
  batikPattern = 'kawung',
  loginBatikPattern = 'sekar-nusantara'
}) {
  const [needsSetup, setNeedsSetup] = useState(false);

  // Setup state
  const [adminName, setAdminName] = useState('');
  const [setupPass, setSetupPass] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    apiFetch('/api/auth/setup-status')
      .then((res) => setNeedsSetup(res.needsSetup))
      .catch(() => {});
  }, []);

  const handleSetup = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({
          full_name: adminName,
          password: setupPass,
          confirm_password: setupConfirm
        })
      });
      setNeedsSetup(false);
      setUsername('admin');
      setPassword('');
      setSuccessMsg(res.message || 'Akun Administrator berhasil dibuat. Silakan login.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password, remember })
      });
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const activeLoginBatik = isNusantaraBatikTheme(loginBatikPattern)
    ? loginBatikPattern
    : 'sekar-nusantara';

  return (
    <div className="login-page min-h-screen flex items-center justify-center bg-white relative overflow-x-hidden px-4 py-8 sm:px-8">
      <BatikPattern
        id="login-outer-batik"
        type={activeLoginBatik}
        opacity={0.13}
        color="var(--accent)"
        className="absolute inset-0"
      />
      <div className="login-layout-card relative z-10 flex w-full max-w-[1140px] flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-2xl lg:min-h-[620px] lg:flex-row">
        <div className="login-brand-panel hidden lg:flex lg:w-[40%] relative bg-accent-gradient text-white p-10 xl:p-12 flex-col justify-between overflow-hidden">
          <div aria-hidden="true" className="absolute -top-24 -right-20 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-black/10 blur-3xl" />
          <BatikPattern id="login-batik" type={batikPattern} opacity={0.07} color="var(--accent-contrast)" className="absolute inset-0" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-3 px-3 py-2 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 mb-8">
              <img src="/logos/lambang-kabupaten-tuban.png" alt="Lambang Kabupaten Tuban" className="h-8 w-8 object-contain" />
              <span className="text-xs font-bold tracking-wide">PEMERINTAH DESA<br />NGIMBANG</span>
            </div>
            <h1 className="text-2xl xl:text-3xl font-extrabold tracking-tight leading-tight">
              SIPANDU NGIMBANG
            </h1>
            <p className="mt-4 text-sm xl:text-base text-accent-on-muted leading-relaxed max-w-sm">
              Pelayanan administrasi Desa Ngimbang yang cepat, tertib, dan digital.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-3 border-t border-white/15 pt-5 text-xs font-semibold text-accent-on-muted">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-accent-on">verified_user</span>
              <span>Persuratan Tertib</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-accent-on">picture_as_pdf</span>
              <span>Arsip Digital</span>
            </div>
          </div>
        </div>

        <div className="login-form-panel relative flex flex-1 items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="relative z-10 w-full max-w-md">
            <div className="login-mobile-brand relative -mx-6 -mt-6 mb-7 overflow-hidden bg-accent-gradient px-6 py-6 text-white sm:-mx-10 sm:-mt-10 sm:px-10 lg:hidden">
              <div className="relative z-10 flex items-center gap-3">
                <img src="/logos/lambang-kabupaten-tuban.png" alt="Lambang Kabupaten Tuban" className="h-12 w-12 object-contain" />
                <div>
                  <div className="text-[10px] font-bold tracking-wider text-accent-on-muted">PEMERINTAH DESA NGIMBANG</div>
                  <div className="font-extrabold">SIPANDU NGIMBANG</div>
                </div>
              </div>
              <p className="relative z-10 mt-3 max-w-sm text-xs leading-relaxed text-accent-on-soft">
                Pelayanan administrasi Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban.
              </p>
            </div>

          {needsSetup ? (
            <>
              <div className="mb-6">
                <span className="inline-block px-3 py-1 rounded-full bg-accent-soft text-accent text-xs font-bold mb-2">
                  INSTALASI PERTAMA
                </span>
                <h2 className="text-2xl font-extrabold text-[#302820]">Konfigurasi Administrator</h2>
                <p className="text-sm text-accent-muted mt-1">
                  Buat password yang aman untuk akun utama <code className="font-mono-code font-bold">admin</code> sebelum memulai.
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
              )}

              <form onSubmit={handleSetup} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
                    Username Awal
                  </label>
                  <input
                    type="text"
                    value="admin"
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl bg-accent-soft border border-accent-border text-sm font-mono-code font-bold text-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
                    Nama Lengkap Administrator
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Contoh: Sekretaris Desa Ngimbang"
                    className="w-full px-4 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
                    Password Baru (Min. 8 Karakter)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={setupPass}
                    onChange={(e) => setSetupPass(e.target.value)}
                    placeholder="Masukkan password yang kuat"
                    className="w-full px-4 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
                    Konfirmasi Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    placeholder="Ulangi password"
                    className="w-full px-4 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Menyimpan...' : 'Simpan & Aktifkan Administrator'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-2xl font-extrabold text-[#302820]">Masuk ke Sistem</h2>
                <p className="text-sm text-accent-muted mt-1">
                  Silakan masuk menggunakan akun Administrator atau Perangkat Desa.
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
              )}
              {successMsg && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                  {successMsg}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined text-accent-muted text-[20px] absolute left-3.5 top-1/2 -translate-y-1/2">
                      person
                    </span>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Masukkan username"
                      className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-accent uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined text-accent-muted text-[20px] absolute left-3.5 top-1/2 -translate-y-1/2">
                      lock
                    </span>
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-accent-dark hover:text-accent cursor-pointer"
                      title={showPass ? 'Sembunyikan Password' : 'Tampilkan Password'}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showPass ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-accent-dark">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-accent-border text-accent focus:ring-accent"
                    />
                    <span>Ingat saya</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-accent-dark hover:text-accent font-semibold cursor-pointer"
                  >
                    Lupa password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  <span>{loading ? 'Memproses...' : 'Masuk ke SIPANDU'}</span>
                </button>
              </form>
              <div className="mt-5 flex justify-center">
                <InstallAppButton variant="login" />
              </div>
            </>
          )}
          </div>
        </div>
      </div>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title="Bantuan Lupa Password" maxWidth="max-w-md">
        <div className="space-y-3 text-sm text-accent-dark">
          <p>
            Untuk keamanan data administrasi Pemerintah Desa Ngimbang, pengaturan ulang password akun
            <strong> Perangkat Desa</strong> dilakukan oleh <strong>Administrator</strong> melalui menu
            <em> Manajemen Pengguna</em>.
          </p>
          <p>
            Silakan hubungi Administrator / Sekretaris Desa Ngimbang untuk mendapatkan reset password sementara.
          </p>
          <div className="pt-2 text-right">
            <button
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 rounded-xl bg-accent text-white font-semibold cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
