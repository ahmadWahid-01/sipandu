import React, { useEffect, useId, useRef, useState } from 'react';

const SIZE_CLASSES = {
  normal: 'px-3 py-2 rounded-xl text-sm',
  compact: 'px-2 py-1.5 rounded-lg text-xs',
  large: 'px-4 py-2.5 rounded-xl text-sm font-semibold'
};

export function DropdownSelect({
  value,
  options,
  onChange,
  disabled = false,
  className = '',
  buttonClassName = '',
  size = 'normal',
  placeholder = 'Pilih...',
  ariaLabel = 'Pilih opsi'
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const listId = useId();
  const selectedValue = String(value ?? '');
  const selectedOption = options.find((option) => String(option.value) === selectedValue);

  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);

  const selectOption = (option) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
          if (event.key === 'ArrowDown') setOpen(true);
        }}
        className={`w-full flex items-center justify-between gap-3 border border-accent-border bg-accent-subtle text-left text-[#302820] focus:outline-none focus:border-accent disabled:opacity-60 disabled:cursor-not-allowed ${SIZE_CLASSES[size] || SIZE_CLASSES.normal} ${buttonClassName}`}
      >
        <span className="truncate">{selectedOption?.label ?? placeholder}</span>
        <span className="material-symbols-outlined text-[20px] text-accent-dark shrink-0">
          {open ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {open && !disabled && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 bg-white border border-accent-border rounded-2xl shadow-xl z-40 max-h-64 overflow-y-auto divide-y divide-accent-border"
        >
          {options.map((option) => {
            const selected = String(option.value) === selectedValue;
            return (
              <button
                key={String(option.value)}
                type="button"
                role="option"
                aria-selected={selected}
                disabled={option.disabled}
                onClick={() => selectOption(option)}
                className={`w-full text-left px-4 py-2.5 text-sm text-[#302820] hover:bg-accent-soft transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  selected ? 'bg-accent-soft font-semibold' : ''
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
