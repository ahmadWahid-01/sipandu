import React from 'react';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const SIGNATURE_EFFECTS = [
  { value: 'original', label: 'Asli (Tanpa Efek)' },
  { value: 'bold-black', label: 'Ditebalkan & Hitam Pekat' },
  { value: 'ink-black', label: 'Hitam Kontras Tajam' },
  { value: 'ink-blue', label: 'Tebal & Tinta Biru Tua' },
  { value: 'ink-brown', label: 'Tebal & Tinta Cokelat' }
];

export const STAMP_EFFECTS = [
  { value: 'original', label: 'Asli (Tanpa Efek)' },
  { value: 'stamp-blue', label: 'Tebal & Biru Stempel' },
  { value: 'stamp-purple', label: 'Tebal & Ungu Stempel' },
  { value: 'stamp-red', label: 'Tebal & Merah Stempel' },
  { value: 'stamp-black', label: 'Tebal & Hitam Pekat' }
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

export function getStampFilterStyle(effect = 'original') {
  switch (effect) {
    case 'stamp-blue':
      return 'grayscale(100%) brightness(0.6) contrast(2.2) sepia(100%) hue-rotate(190deg) saturate(4.5) drop-shadow(0.35px 0 0 #1d4ed8)';
    case 'stamp-purple':
      return 'grayscale(100%) brightness(0.58) contrast(2.2) sepia(100%) hue-rotate(245deg) saturate(4.2) drop-shadow(0.35px 0 0 #6d28d9)';
    case 'stamp-red':
      return 'grayscale(100%) brightness(0.6) contrast(2.2) sepia(100%) hue-rotate(315deg) saturate(4.8) drop-shadow(0.35px 0 0 #b91c1c)';
    case 'stamp-black':
      return 'grayscale(100%) brightness(0.45) contrast(3) drop-shadow(0.4px 0 0 #000)';
    default:
      return 'none';
  }
}

export function resolveActiveSigner(settings = {}) {
  const isSekdes = settings.active_signer === 'sekdes';
  if (isSekdes) {
    const sekdesName = (settings.sekdes_name || 'Sekretaris Desa').trim();
    return {
      isSekdes: true,
      title: settings.sekdes_title || 'a.n. Kepala Desa Ngimbang / Sekretaris Desa',
      displayName: sekdesName,
      nip: settings.sekdes_nip || '',
      signaturePath: settings.signature_sekdes_path || settings.signature_path || '',
      stampPath: settings.stamp_sekdes_path || settings.stamp_path || ''
    };
  }
  const signerName = (settings.kades_name || 'YAYIK ACHMAD WIJAYA').trim();
  const signerDegree = (settings.kades_degree || '').trim().replace(/^,+\s*/, '');
  return {
    isSekdes: false,
    title: settings.kades_title || 'Kepala Desa Ngimbang',
    displayName: signerDegree ? `${signerName}, ${signerDegree}` : signerName,
    nip: settings.kades_nip || '',
    signaturePath: settings.signature_path || '',
    stampPath: settings.stamp_path || ''
  };
}

export function DualSignatureBlock({
  settings = {},
  dateStr = '',
  signatureMode = 'basah',
  applicantName = '',
  applicantSignature = '',
  className = 'mt-6'
}) {
  const signer = resolveActiveSigner(settings);
  const signatureSize = clamp(Number(settings.signature_size || 76), 40, 300);
  const stampSize = clamp(Number(settings.stamp_size || 84), 45, 300);
  const signatureAreaHeight = clamp(Number(settings.signature_area_height || 85), 40, 180);
  const isDigital = signatureMode === 'digital';
  const resolvedApplicantSig = applicantSignature || settings.signature_applicant_path || '';

  return (
    <div className={`w-full text-black ${className}`}>
      <div className="grid grid-cols-2 gap-6 items-start">
        {/* Kiri: Mengetahui Kepala Desa / Sekretaris Desa */}
        <div className="text-center">
          <div>Mengetahui *),</div>
          <div className="font-semibold">{signer.isSekdes ? signer.title : 'Kepala Desa/Lurah'}</div>
          <div className="relative flex items-center justify-center my-1" style={{ height: `${signatureAreaHeight}px` }}>
            {isDigital && (
              <>
                {signer.stampPath ? (
                  <img
                    src={signer.stampPath}
                    alt="Stempel Desa"
                    crossOrigin="anonymous"
                    className="absolute z-10 object-contain opacity-85 pointer-events-none"
                    style={{
                      width: `${stampSize}px`,
                      height: `${stampSize}px`,
                      left: '26%',
                      filter: getStampFilterStyle(settings.stamp_effect)
                    }}
                  />
                ) : null}
                {signer.signaturePath ? (
                  <img
                    src={signer.signaturePath}
                    alt="Tanda Tangan"
                    crossOrigin="anonymous"
                    className="relative z-20 object-contain pointer-events-none"
                    style={{
                      maxHeight: `${signatureSize}px`,
                      maxWidth: '180px',
                      filter: getSignatureFilterStyle(settings.signature_effect)
                    }}
                  />
                ) : (
                  <div className="text-[9pt] italic text-neutral-500 border border-dashed border-neutral-400 px-3 py-1.5 rounded">
                    [TTD Digital]
                  </div>
                )}
              </>
            )}
          </div>
          <div className="font-bold whitespace-nowrap">({signer.displayName})</div>
        </div>

        {/* Kanan: Yang Mengusulkan */}
        <div className="text-center">
          <div>{dateStr || 'Ngimbang, .......................'}</div>
          <div className="font-semibold">yang mengusulkan</div>
          <div className="relative flex items-center justify-center my-1" style={{ height: `${signatureAreaHeight}px` }}>
            {resolvedApplicantSig ? (
              <img
                src={resolvedApplicantSig}
                alt="Tanda Tangan Pengusul"
                crossOrigin="anonymous"
                className="object-contain pointer-events-none"
                style={{
                  maxHeight: `${Math.min(signatureSize, 78)}px`,
                  maxWidth: '170px',
                  filter: getSignatureFilterStyle(settings.signature_effect)
                }}
              />
            ) : null}
          </div>
          <div className="font-bold whitespace-nowrap">({applicantName || '.................................'})</div>
        </div>
      </div>

      <p className="mt-3 text-[9pt] text-black">
        *) Tanda tangan Kepala Desa/Lurah wajib dilengkapi dengan cap/stempel Desa/Kelurahan
      </p>
    </div>
  );
}

export function SignatureBlock({
  settings = {},
  dateStr = '',
  signatureMode = 'basah',
  alignment = 'right',
  className = 'mt-8'
}) {
  const signer = resolveActiveSigner(settings);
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
        <div className="font-semibold">{signer.title}</div>

        <div className="relative flex items-center justify-end my-0.5" style={{ height: `${signatureAreaHeight}px` }}>
          <div
            className="relative w-full shrink-0"
            style={{ height: `${signatureAreaHeight}px` }}
          >
            {isDigital && (
              <>
                {signer.stampPath ? (
                  <img
                    src={signer.stampPath}
                    alt="Stempel Desa"
                    crossOrigin="anonymous"
                    className="absolute z-10 object-contain opacity-85 pointer-events-none"
                    style={{
                      width: `${stampSize}px`,
                      height: `${stampSize}px`,
                      right: `${signatureMaxWidth / 2 - stampHorizontalOffset - stampSize / 2}px`,
                      top: `calc(50% + ${stampVerticalOffset}px - ${stampSize / 2}px)`,
                      filter: getStampFilterStyle(settings.stamp_effect)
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

                {signer.signaturePath ? (
                  <img
                    src={signer.signaturePath}
                    alt="Tanda Tangan"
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

        <div className="font-bold underline underline-offset-4 uppercase whitespace-nowrap">
          {signer.displayName}
        </div>
        {signer.nip && signer.nip !== '-' && (
          <div className="text-[10pt] mt-0.5">NIP. {signer.nip}</div>
        )}
      </div>
    </div>
  );
}
