import React, { useState, useEffect } from 'react';

export function InstallAppButton({ variant = 'header', className = '' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true)
  );

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalled(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (installed || !deferredPrompt) return null;

  const handleInstall = async () => {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  if (variant === 'login') {
    return (
      <button
        type="button"
        onClick={handleInstall}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-accent-border bg-accent-subtle px-4 py-2 text-xs font-bold text-accent hover:bg-accent-soft transition-colors cursor-pointer ${className}`}
      >
        <span className="material-symbols-outlined text-[17px]">install_desktop</span>
        <span>Instal Aplikasi SIPANDU</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleInstall}
      title="Instal SIPANDU di perangkat ini"
      className={`inline-flex items-center gap-1.5 rounded-xl border border-accent-border bg-accent-subtle px-3 py-1.5 text-xs font-bold text-accent hover:bg-accent-soft transition-colors cursor-pointer ${className}`}
    >
      <span className="material-symbols-outlined text-[16px]">download_for_offline</span>
      <span className="hidden sm:inline">Instal App</span>
    </button>
  );
}
