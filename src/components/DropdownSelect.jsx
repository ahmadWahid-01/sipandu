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
  ariaLabel = 'Pilih opsi',
  searchable = false
}) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listId = useId();
  const selectedValue = String(value ?? '');
  const selectedOption = options.find((option) => String(option.value) === selectedValue);
  const filteredOptions = searchable
    ? options.filter((option) =>
        `${option.label ?? ''} ${option.value ?? ''}`
          .toLocaleLowerCase('id')
          .includes(searchQuery.trim().toLocaleLowerCase('id'))
      )
    : options;

  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);

  useEffect(() => {
    if (open && searchable) searchInputRef.current?.focus();
  }, [open, searchable]);

  const selectOption = (option) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
    setSearchQuery('');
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
        onClick={() => {
          setSearchQuery('');
          setOpen((current) => !current);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false);
            setSearchQuery('');
          }
          if (event.key === 'ArrowDown') {
            setSearchQuery('');
            setOpen(true);
          }
        }}
        className={`w-full flex items-center justify-between gap-3 border border-accent-border bg-accent-subtle text-left text-[#302820] focus:outline-none focus:border-accent disabled:opacity-60 disabled:cursor-not-allowed ${SIZE_CLASSES[size] || SIZE_CLASSES.normal} ${buttonClassName}`}
      >
        <span className="truncate">{selectedOption?.label ?? placeholder}</span>
        <span className="material-symbols-outlined text-[20px] text-accent-dark shrink-0">
          {open ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-accent-border rounded-2xl shadow-xl z-50 overflow-hidden">
          {searchable && (
            <div className="border-b border-accent-border p-2">
              <input
                ref={searchInputRef}
                type="text"
                autoComplete="off"
                aria-label={`Cari ${ariaLabel.toLowerCase()}`}
                placeholder="Ketik untuk mencari..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setOpen(false);
                    setSearchQuery('');
                  }
                }}
                className="w-full rounded-lg border border-accent-border bg-white px-3 py-2 text-sm text-[#302820] focus:border-accent focus:outline-none"
              />
            </div>
          )}
          <div
            id={listId}
            role="listbox"
            className="max-h-64 overflow-y-auto divide-y divide-accent-border"
          >
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-center text-xs text-accent-muted">
                Tidak ada hasil yang cocok.
              </div>
            ) : (
              filteredOptions.map((option) => {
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
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
