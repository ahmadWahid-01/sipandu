import React, { useId } from 'react';
import { createPortal } from 'react-dom';
import { BatikPattern } from './BatikPattern';

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl', printable = false }) {
  const patternId = useId();
  if (!open) return null;
  const batikPattern = document.documentElement.dataset.batikPattern || 'kawung';

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#302820]/50 backdrop-blur-[2px] ${
        printable ? 'print-modal' : 'no-print'
      }`}
    >
      <div
        className={`relative bg-white rounded-2xl shadow-2xl border border-accent-border w-full ${maxWidth} max-h-[92vh] flex flex-col overflow-hidden print-modal-panel`}
      >
        <div className="relative overflow-hidden border-b border-white/15 bg-accent-gradient print-modal-header">
          <BatikPattern
            id={`modal-${patternId}`}
            type={batikPattern}
            opacity={0.24}
            color="var(--accent-contrast)"
            colorful
            secondaryColor="var(--accent-soft-strong)"
            className="absolute inset-0 z-0 no-print"
          />
          <div className="relative z-10 flex items-center justify-between px-6 py-4">
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
              title="Tutup"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>
        <div className="relative p-6 overflow-y-auto flex-1 print-modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
