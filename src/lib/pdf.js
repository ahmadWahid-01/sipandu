import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

/**
 * Render dokumen pada lebar A4 794px dengan tinggi minimum 1123px (A4 @96dpi).
 * Clone offscreen menghindari pengaruh transform scale dari live preview.
 */
export const SCAN_FILTERS = [
  { value: 'magic', label: 'Magic Color (Cerah & Tajam)' },
  { value: 'bw', label: 'Hitam Putih (B&W)' },
  { value: 'sharp', label: 'Tajam Kontras Tinggi' },
  { value: 'grayscale', label: 'Abu-abu (Grayscale)' },
  { value: 'original', label: 'Asli (Bersih)' }
];

export const SCAN_FILTER_CSS = {
  original: 'contrast(1.04) brightness(1.01)',
  magic: 'contrast(1.38) brightness(1.06) saturate(1.22)',
  bw: 'grayscale(100%) contrast(1.65) brightness(1.08)',
  sharp: 'grayscale(100%) contrast(2.05) brightness(1.12)',
  grayscale: 'grayscale(100%) contrast(1.18) brightness(0.97)'
};

async function captureA4Element(element, scan = false, scanFilter = 'magic') {
  if (!element) throw new Error('Elemen dokumen tidak ditemukan.');

  // Pastikan fonts sudah dimuat
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Buat wrapper offscreen yang meniru kondisi A4 tanpa scale
  const offscreen = document.createElement('div');
  offscreen.style.cssText = [
    'position:fixed',
    'left:-9999px',
    'top:0',
    'width:794px',
    'height:auto',
    'overflow:visible',
    'background:#fff',
    'z-index:-1'
  ].join(';');
  document.body.appendChild(offscreen);

  // Clone element dan reset transform
  const clone = element.cloneNode(true);
  clone.style.transform = 'none';
  clone.style.transformOrigin = 'top left';
  clone.style.width = '794px';
  clone.style.height = '1123px';
  clone.style.minHeight = '1123px';
  clone.style.overflow = 'hidden';
  clone.style.margin = '0';
  clone.style.boxShadow = 'none';
  clone.style.borderRadius = '0';
  clone.style.position = 'static';
  offscreen.appendChild(clone);

  // Tunggu render
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  let dataUrl;
  const opts = {
    width: 794,
    height: 1123,
    backgroundColor: '#ffffff',
    pixelRatio: 3,
    cacheBust: true,
    skipAutoScale: true,
    style: {
      transform: 'none',
      transformOrigin: 'top left'
    },
    // Font embedding agar teks tidak pudar
    includeQueryParams: true
  };

  try {
    dataUrl = await toPng(clone, opts);
  } finally {
    document.body.removeChild(offscreen);
  }

  return scan ? applyScanEffect(dataUrl, scanFilter) : dataUrl;
}

async function applyScanEffect(dataUrl, scanFilter = 'magic') {
  const image = new Image();
  image.src = dataUrl;
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });

  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Tidak dapat memproses efek scan dokumen.');

  context.filter = SCAN_FILTER_CSS[scanFilter] || SCAN_FILTER_CSS.magic;
  context.drawImage(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function downloadA4Pdf(
  element,
  filename = 'Surat-Desa-Ngimbang.pdf',
  { scan = false, scanFilter = 'magic' } = {}
) {
  const dataUrl = await captureA4Element(element, scan, scanFilter);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, 210, 297, '', 'FAST');
  pdf.save(filename);
}

export async function downloadA4Png(element, filename = 'Surat-Desa-Ngimbang.png') {
  const dataUrl = await captureA4Element(element);
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
