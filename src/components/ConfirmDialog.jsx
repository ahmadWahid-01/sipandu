import React from 'react';
import { Modal } from './Modal';

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  detail,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'danger',
  loading = false,
  error = ''
}) {
  const isDanger = variant === 'danger';

  return (
    <Modal open={open} onClose={loading ? () => {} : onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${
              isDanger ? 'bg-red-50 text-red-600' : 'bg-accent-soft text-accent'
            }`}
          >
            <span className="material-symbols-outlined text-[25px]">
              {isDanger ? 'warning' : 'info'}
            </span>
          </div>
          <div className="pt-1">
            <p className="text-sm leading-relaxed text-accent-dark">{description}</p>
            {detail && <p className="text-xs leading-relaxed text-accent-muted mt-2">{detail}</p>}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl border border-accent-border bg-white text-accent-dark text-sm font-semibold hover:bg-accent-subtle disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2.5 rounded-xl text-white text-sm font-bold shadow-sm disabled:opacity-60 cursor-pointer ${
              isDanger ? 'bg-red-600 hover:bg-red-700' : 'bg-accent hover:bg-accent-hover'
            }`}
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
