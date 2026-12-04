import React from 'react';

export function KopSurat({ settings = {}, logoPosition = 'left', showKop = true }) {
  if (!showKop) return null;

  const showLogo = settings.kop_show_logo !== 'false';
  const borderStyle = settings.kop_border_style || 'double';
  const logoSize = Math.max(40, Math.min(130, Number(settings.logo_size || 84)));
  const logoOffsetX = Math.max(-100, Math.min(100, Number(settings.kop_logo_offset_x) || 0));
  const logoOffsetY = Math.max(-100, Math.min(100, Number(settings.kop_logo_offset_y) || 0));
  const layoutClass =
    logoPosition === 'center'
      ? 'flex-col text-center'
      : logoPosition === 'bottom'
      ? 'flex-col-reverse text-center'
      : logoPosition === 'right'
      ? 'flex-row-reverse'
      : 'flex-row';

  const LogoEl = showLogo ? (
    <div
      className="flex items-center justify-center shrink-0"
      style={{
        width: `${logoSize}px`,
        height: `${logoSize}px`,
        transform: `translate(${logoOffsetX}px, ${logoOffsetY}px)`
      }}
    >
      {settings.logo_path ? (
        <img
          src={settings.logo_path}
          alt="Logo Desa Ngimbang"
          className="max-w-full max-h-full object-contain"
          style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
          crossOrigin="anonymous"
        />
      ) : (
        <svg viewBox="0 0 80 88" className="w-[68px] h-[74px]" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M40 4L72 16V44C72 64 56 78 40 84C24 78 8 64 8 44V16L40 4Z"
            fill="#F5EFE6"
            stroke="#302820"
            strokeWidth="2.5"
          />
          <path
            d="M40 12L64 21V43C64 58 52 70 40 75C28 70 16 58 16 43V21L40 12Z"
            fill="none"
            stroke="#593A2B"
            strokeWidth="1.5"
          />
          <circle cx="40" cy="36" r="10" fill="#593A2B" />
          <path d="M24 58H56" stroke="#593A2B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M28 64H52" stroke="#80543B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </div>
  ) : null;

  return (
    <div className="mb-5">
      <div
        className={`flex items-center gap-4 py-1 pb-3 ${layoutClass}`}
      >
        {LogoEl}
        <div className="flex-1 min-w-0 text-center leading-snug text-black">
          <div className="text-[13.5pt] font-bold tracking-wide uppercase whitespace-nowrap">
            {settings.kabupaten || 'PEMERINTAH KABUPATEN TUBAN'}
          </div>
          <div className="text-[13.5pt] font-bold tracking-wide uppercase whitespace-nowrap">
            {settings.kecamatan || 'KECAMATAN PALANG'}
          </div>
          <div className="text-[16pt] font-extrabold tracking-wider uppercase mt-0.5 whitespace-nowrap">
            {settings.village_name || 'PEMERINTAH DESA NGIMBANG'}
          </div>
          <div className="text-[8.5pt] mt-1 font-normal whitespace-nowrap">
            {settings.office_address || 'Jl. Raya Ngimbang No. 01, Desa Ngimbang, Kec. Palang, Kab. Tuban'}
            {settings.postal_code ? ` Kode Pos ${settings.postal_code}` : ''}
          </div>
          {(settings.phone || settings.email || settings.website) && (
            <div className="text-[8pt] mt-0.5 text-neutral-800 whitespace-nowrap">
              {[
                settings.phone ? `Telp. ${settings.phone}` : '',
                settings.email ? `Email: ${settings.email}` : '',
                settings.website ? settings.website : ''
              ]
                .filter(Boolean)
                .join(' | ')}
            </div>
          )}
        </div>
        {showLogo && logoPosition === 'left' && <div className="w-[40px] shrink-0 hidden sm:block" />}
      </div>

      {borderStyle === 'double' ? (
        <div className="border-t-[3px] border-black pt-[2px]">
          <div className="border-t border-black" />
        </div>
      ) : (
        <div className="border-t-[2.5px] border-black" />
      )}
    </div>
  );
}
