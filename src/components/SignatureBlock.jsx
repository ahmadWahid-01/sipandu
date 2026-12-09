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
  { value: 'stamp-blue', label: 'Biru Stempel' },
  { value: 'stamp-sky', label: 'Biru Muda / Tinta' },
  { value: 'stamp-purple', label: 'Ungu Stempel' },
  { value: 'stamp-red', label: 'Merah Stempel' },
  { value: 'stamp-black', label: 'Hitam Pekat' }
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
      return 'grayscale(100%) sepia(100%) hue-rotate(190deg) saturate(4.2)';
    case 'stamp-sky':
      return 'grayscale(100%) sepia(100%) hue-rotate(175deg) saturate(4.5)';
    case 'stamp-purple':
      return 'grayscale(100%) sepia(100%) hue-rotate(245deg) saturate(4)';
    case 'stamp-red':
      return 'grayscale(100%) sepia(100%) hue-rotate(315deg) saturate(4.5)';
    case 'stamp-black':
      return 'grayscale(100%)';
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
      stampPath: settings.stamp_sekdes_path || settings.stamp_path || '',
      sigEffect: settings.sekdes_signature_effect || settings.signature_effect || 'original',
      stampEffect: settings.sekdes_stamp_effect || settings.stamp_effect || 'original',
      sigOffsetX: clamp(Number(settings.sekdes_signature_offset_x || 0), -150, 150),
      sigOffsetY: clamp(Number(settings.sekdes_signature_offset_y || 0), -100, 100),
      stampOffsetX: clamp(Number(settings.sekdes_stamp_offset_x ?? settings.signature_stamp_horizontal_offset ?? -45), -150, 150),
      stampOffsetY: clamp(Number(settings.sekdes_stamp_offset_y ?? settings.signature_stamp_vertical_offset ?? 0), -100, 100)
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
    stampPath: settings.stamp_path || '',
    sigEffect: settings.signature_effect || 'original',
    stampEffect: settings.stamp_effect || 'original',
    sigOffsetX: clamp(Number(settings.signature_offset_x || 0), -150, 150),
    sigOffsetY: clamp(Number(settings.signature_offset_y || 0), -100, 100),
    stampOffsetX: clamp(Number(settings.signature_stamp_horizontal_offset ?? -45), -150, 150),
    stampOffsetY: clamp(Number(settings.signature_stamp_vertical_offset || 0), -100, 100)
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
  const signatureSize = clamp(Number(settings.signature_size || 76), 35, 300);
  const sigOffsetX = signer.sigOffsetX;
  const sigOffsetY = signer.sigOffsetY;

  const stampSize = clamp(Number(settings.stamp_size || 84), 45, 300);
  const stampOffsetX = signer.stampOffsetX;
  const stampOffsetY = signer.stampOffsetY;

  const appSigSize = clamp(Number(settings.applicant_signature_size || 76), 30, 260);
  const appSigOffsetX = clamp(Number(settings.applicant_signature_offset_x || 0), -150, 150);
  const appSigOffsetY = clamp(Number(settings.applicant_signature_offset_y || 0), -100, 100);

  const signatureAreaHeight = clamp(Number(settings.signature_area_height || 90), 40, 180);
  const isDigital = signatureMode === 'digital';
  const resolvedApplicantSig = applicantSignature || settings.signature_applicant_path || '';

  return (
    <div className={`w-full text-black ${className}`}>
      <div className="grid grid-cols-2 gap-6 items-start">
        {/* Kiri: Mengetahui Kepala Desa / Sekretaris Desa */}
        <div className="text-center">
          <div>Mengetahui *),</div>
          <div>{signer.isSekdes ? signer.title : 'Kepala Desa/Lurah'}</div>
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
                      transform: `translate(${stampOffsetX}px, ${stampOffsetY}px)`,
                      filter: getStampFilterStyle(signer.stampEffect)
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
                      maxWidth: `${Math.round(signatureSize * 2.2)}px`,
                      transform: `translate(${sigOffsetX}px, ${sigOffsetY}px)`,
                      filter: getSignatureFilterStyle(signer.sigEffect)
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
          <div className="whitespace-nowrap">{dateStr || 'Ngimbang, .......................'}</div>
          <div>yang mengusulkan</div>
          <div className="relative flex items-center justify-center my-1" style={{ height: `${signatureAreaHeight}px` }}>
            {resolvedApplicantSig ? (
              <img
                src={resolvedApplicantSig}
                alt="Tanda Tangan Pengusul"
                crossOrigin="anonymous"
                className="relative z-20 object-contain pointer-events-none"
                style={{
                  maxHeight: `${appSigSize}px`,
                  maxWidth: `${Math.round(appSigSize * 2.2)}px`,
                  transform: `translate(${appSigOffsetX}px, ${appSigOffsetY}px)`,
                  filter: getSignatureFilterStyle(settings.applicant_signature_effect || 'original')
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
  const signatureSize = clamp(Number(settings.signature_size || 76), 35, 300);
  const sigOffsetX = signer.sigOffsetX;
  const sigOffsetY = signer.sigOffsetY;

  const stampSize = clamp(Number(settings.stamp_size || 84), 45, 300);
  const configuredAreaHeight = clamp(Number(settings.signature_area_height || 90), 40, 180);
  const stampHorizontalOffset = signer.stampOffsetX;
  const stampVerticalOffset = signer.stampOffsetY;
  const signatureAreaHeight = configuredAreaHeight;
  const signatureMaxWidth = Math.round(signatureSize * 2.2);
  const blockMinWidth = Math.max(260, Number(settings.signature_block_width) || 260);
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
        style={{ minWidth: `${blockMinWidth}px`, maxWidth: '100%' }}
      >
        <div className="mb-0.5 whitespace-nowrap">{dateStr || 'Ngimbang, .......................'}</div>
        <div className="font-semibold whitespace-nowrap">{signer.title}</div>

        <div className="relative flex items-center justify-end my-1" style={{ height: `${signatureAreaHeight}px` }}>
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
                      right: `${Math.max(0, signatureMaxWidth / 2 - stampHorizontalOffset - stampSize / 2)}px`,
                      top: '50%',
                      transform: `translateY(calc(-50% + ${stampVerticalOffset}px))`,
                      filter: getStampFilterStyle(signer.stampEffect)
                    }}
                  />
                ) : (
                  <div
                    className="absolute z-10 rounded-full border-2 border-dashed border-indigo-700/60 flex items-center justify-center text-[8pt] text-indigo-800/70 font-bold -rotate-12 pointer-events-none"
                    style={{
                      width: `${stampSize}px`,
                      height: `${stampSize}px`,
                      right: `${Math.max(0, signatureMaxWidth / 2 - stampHorizontalOffset - stampSize / 2)}px`,
                      top: '50%',
                      transform: `translateY(calc(-50% + ${stampVerticalOffset}px))`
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
                    className="absolute right-0 top-1/2 z-20 object-contain pointer-events-none"
                    style={{
                      maxHeight: `${signatureSize}px`,
                      maxWidth: `${signatureMaxWidth}px`,
                      transform: `translate(${sigOffsetX}px, calc(-50% + ${sigOffsetY}px))`,
                      filter: getSignatureFilterStyle(signer.sigEffect)
                    }}
                  />
                ) : (
                  <div className="absolute right-0 top-1/2 z-20 -translate-y-1/2 text-[9pt] italic text-neutral-500 border border-dashed border-neutral-400 px-3 py-2 rounded">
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
          <div className="text-[10pt] mt-0.5 whitespace-nowrap">NIP. {signer.nip}</div>
        )}
      </div>
    </div>
  );
}
