import React from 'react';

export function SuccessToastPopup({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none px-4"
    >
      <div className="bg-white border-2 border-emerald-200 rounded-3xl shadow-2xl px-8 py-6 flex flex-col items-center gap-3 max-w-sm w-full animate-[popIn_0.22s_ease-out]">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-emerald-100" />
          <div className="success-popup-ring absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-500 border-r-emerald-400" />
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <span className="success-popup-check material-symbols-outlined text-4xl">check_circle</span>
          </div>
        </div>
        <p className="text-sm font-bold text-[#302820] text-center">{message}</p>
      </div>
    </div>
  );
}
