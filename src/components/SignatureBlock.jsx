import React from 'react';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const SIGNATURE_EFFECTS = [
  { value: 'original', label: 'Asli (Tanpa Efek)' },
  { value: 'bold-black', label: 'Ditebalkan & Hitam Pekat' },
  { value: 'ink-black', label: 'Hitam Kontras Tajam' },
  { value: 'ink-blue', label: 'Tebal & Tinta Biru Tua' },
  { value: 'ink-brown', label: 'Tebal & Tinta Cokelat' }
];

export function getSignatureFilterStyle(effect = 'original') {
  switch (effect) {
    case 'bold-black':
      return 'grayscale(100%) brightness(0.45) contrast(3.2) drop-shadow(0.45px 0 0 #000) drop-shadow(-0.45px 0 0 #000)';
    case 'ink-black':
      return 'grayscale(100%) brightness(0.55) contrast(2.8)';
    case 'ink-blue':
      return 'grayscale(100%) brightness(0.48) contrast(2.4) sepia(100%) hue-rotate(190deg) saturate(4.5) drop-shadow(0.35px 0 0 #1e3a8a)';
    case 'ink-brown':
      return 'grayscale(100%) brightness(0.55) contrast(2.2) sepia(100%) hue-rotate(350deg) saturate(2.5) drop-shadow(0.35px 0 0 #593A2B)';
    default:
      return 'none';
  }
}

export function SignatureBlock({
  settings = {},
  dateStr = '',
  signatureMode = 'basah',
  alignment = 'right',
  className = 'mt-8'
}) {
  const signatureSize = clamp(Number(settings.signature_size || 76), 40, 300);
  const stampSize = clamp(Number(settings.stamp_size || 84), 45, 300);
  const configuredAreaHeight = clamp(Number(settings.signature_area_height || 85), 40, 180);
  const stampHorizontalOffset = clamp(
    Number(settings.signature_stamp_horizontal_offset ?? -60),
    -150,
    150
  );
  const stampVerticalOffset = clamp(
    Number(settings.signature_stamp_vertical_offset || 0),
    -100,
    100
  );
  const signatureAreaHeight = configuredAreaHeight;
  const signatureMaxWidth = Math.round(signatureSize * 2.1);
  const blockWidth = Math.max(205, Number(settings.signature_block_width) || 205);
  const signerName = (settings.kades_name || 'YAYIK ACHMAD WIJAYA').trim();
  const signerDegree = (settings.kades_degree || '').trim().replace(/^,+\s*/, '');
  const signatureDisplayName = signerDegree ? `${signerName}, ${signerDegree}` : signerName;
  const alignmentClass =
    alignment === 'left'
      ? 'justify-start'
      : alignment === 'center'
      ? 'justify-center'
      : 'justify-end';
  const isDigital = signatureMode === 'digital';

  return (
    <div className={`flex w-full ${alignmentClass} ${className}`}>
      <div
        className="relative text-right text-black"
        style={{ width: `${blockWidth}px`, minWidth: `${blockWidth}px`, maxWidth: '100%' }}
      >
        <div className="mb-0.5">{dateStr || 'Ngimbang, .......................'}</div>
        <div className="font-semibold">{settings.kades_title || 'Kepala Desa Ngimbang'}</div>

        <div className="relative flex items-center justify-end my-0.5" style={{ height: `${signatureAreaHeight}px` }}>
          <div
            className="relative w-full shrink-0"
            style={{ height: `${signatureAreaHeight}px` }}
          >
            {isDigital && (
              <>
                {settings.stamp_path ? (
                  <img
                    src={settings.stamp_path}
                    alt="Stempel Desa"
                    crossOrigin="anonymous"
                    className="absolute z-10 object-contain opacity-85 pointer-events-none"
                    style={{
                      width: `${stampSize}px`,
                      height: `${stampSize}px`,
                      right: `${signatureMaxWidth / 2 - stampHorizontalOffset - stampSize / 2}px`,
                      top: `calc(50% + ${stampVerticalOffset}px - ${stampSize / 2}px)`
                    }}
                  />
                ) : (
                  <div
                    className="absolute z-10 rounded-full border-2 border-dashed border-indigo-700/60 flex items-center justify-center text-[8pt] text-indigo-800/70 font-bold -rotate-12 pointer-events-none"
                    style={{
                      width: `${stampSize}px`,
                      height: `${stampSize}px`,
                      right: `${signatureMaxWidth / 2 - stampHorizontalOffset - stampSize / 2}px`,
                      top: `calc(50% + ${stampVerticalOffset}px - ${stampSize / 2}px)`
                    }}
                  >
                    STEMPEL DESA
                  </div>
                )}

                {settings.signature_path ? (
                  <img
                    src={settings.signature_path}
                    alt="Tanda Tangan Kepala Desa"
                    crossOrigin="anonymous"
                    className="absolute right-0 top-1/2 z-10 object-contain pointer-events-none -translate-y-1/2"
                    style={{
                      maxHeight: `${signatureSize}px`,
                      maxWidth: `${signatureMaxWidth}px`,
                      filter: getSignatureFilterStyle(settings.signature_effect)
                    }}
                  />
                ) : (
                  <div className="absolute right-0 top-1/2 z-10 -translate-y-1/2 text-[9pt] italic text-neutral-500 border border-dashed border-neutral-400 px-3 py-2 rounded">
                    [TTD Digital]
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="font-bold underline underline-offset-2 uppercase whitespace-nowrap">
          {signatureDisplayName}
        </div>
        {settings.kades_nip && settings.kades_nip !== '-' && (
          <div className="text-[10pt]">NIP. {settings.kades_nip}</div>
        )}
      </div>
    </div>
  );
}
