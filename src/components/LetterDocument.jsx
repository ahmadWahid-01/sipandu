import React from 'react';
import { KopSurat } from './KopSurat';
import { SignatureBlock, DualSignatureBlock } from './SignatureBlock';

function formatDtsenSignatureDate(dateStr) {
  const match = String(dateStr || '').match(/^(.*?,\s*)(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (!match) return dateStr;
  return `${match[1]}${match[2].padStart(2, '0')}-${match[3].toLocaleLowerCase('id')}-${match[4]}`;
}

export const LetterDocument = React.forwardRef(function LetterDocument(
  {
    settings = {},
    title = 'SURAT KETERANGAN',
    letterNumber = 'DRAFT / BELUM DITERBITKAN',
    dateStr = '',
    bodyHtml = '',
    signatureMode = 'basah',
    styleConfig = {},
    status = 'draft',
    templateCode = '',
    applicantName = '',
    applicantSignature = ''
  },
  ref
) {
  const fontFamily = styleConfig.fontFamily || settings.default_font_family || 'Times New Roman';
  const fontSize = Number(styleConfig.fontSize || settings.default_font_size || 12);
  const lineHeight = Number(styleConfig.lineHeight || settings.default_line_height || 1.5);
  const marginTop = Number(styleConfig.marginTop ?? settings.default_margin_top ?? 30);
  const marginRight = Number(styleConfig.marginRight ?? settings.default_margin_right ?? 30);
  const marginBottom = Number(styleConfig.marginBottom ?? settings.default_margin_bottom ?? 30);
  const marginLeft = Number(styleConfig.marginLeft ?? settings.default_margin_left ?? 40);
  const textAlign = styleConfig.textAlign || 'justify';
  const isDtsen = templateCode === 'DTSEN' || Boolean(styleConfig.dualSignature);
  const showKop = isDtsen ? false : styleConfig.showKop !== false;
  const hideLetterNumber = isDtsen || Boolean(styleConfig.hideLetterNumber);
  const logoPosition = settings.kop_logo_position || styleConfig.logoPosition || 'left';
  const signatureAlign = styleConfig.signatureAlign || 'right';
  const signatureDateStr =
    templateCode === 'DTSEN' ? formatDtsenSignatureDate(dateStr) : dateStr;
  const contentRef = React.useRef(null);
  const [fitScale, setFitScale] = React.useState(1);

  React.useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return undefined;

    const updateScale = () => {
      const nextScale = Math.min(1, 1123 / content.offsetHeight);
      setFitScale((current) => (Math.abs(current - nextScale) < 0.001 ? current : nextScale));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="a4-sheet relative mx-auto flex justify-center overflow-hidden"
      style={{
        height: '297mm',
        backgroundColor: '#ffffff',
        color: '#000000'
      }}
    >
      <div
        ref={contentRef}
        className="a4-page-content relative self-start shrink-0"
        style={{
          width: '210mm',
          minHeight: '297mm',
          boxSizing: 'border-box',
          transform: `scale(${fitScale})`,
          transformOrigin: 'top center',
          fontFamily: `"${fontFamily}", Georgia, serif`,
          fontSize: `${fontSize}pt`,
          lineHeight,
          paddingTop: `${marginTop}mm`,
          paddingRight: `${marginRight}mm`,
          paddingBottom: `${marginBottom}mm`,
          paddingLeft: `${marginLeft}mm`,
          color: '#000000'
        }}
      >
      {status === 'dibatalkan' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-20">
          <div className="border-8 border-red-700 text-red-700 font-black text-6xl px-8 py-4 -rotate-24 tracking-widest">
            DIBATALKAN
          </div>
        </div>
      )}

      <KopSurat settings={settings} showKop={showKop} logoPosition={logoPosition} />

      {/* Judul dan Nomor Surat */}
      <div className="text-center mt-2 mb-4">
        <div
          className={`inline-block font-bold uppercase tracking-wide text-[12.5pt] ${
            hideLetterNumber ? '' : 'underline underline-offset-4 text-[13pt]'
          }`}
        >
          {title}
        </div>
        {!hideLetterNumber && (
          <div className="text-[11pt] mt-0.5 font-medium">
            Nomor : {letterNumber || 'DRAFT / BELUM DITERBITKAN'}
          </div>
        )}
      </div>

      {/* Isi Surat */}
      <div
        className="a4-body text-black"
        style={{ textAlign }}
        dangerouslySetInnerHTML={{ __html: bodyHtml }}
      />

      {/* Area Tanggal & Tanda Tangan */}
      {isDtsen ? (
        <DualSignatureBlock
          settings={settings}
          dateStr={signatureDateStr}
          signatureMode={signatureMode}
          applicantName={applicantName}
          applicantSignature={applicantSignature}
        />
      ) : (
        <SignatureBlock
          settings={settings}
          dateStr={signatureDateStr}
          signatureMode={signatureMode}
          alignment={signatureAlign}
        />
      )}
      </div>
    </div>
  );
});
