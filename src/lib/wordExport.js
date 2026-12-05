async function imageUrlToDataUrl(src) {
  if (!src || src.startsWith('data:')) return src;
  try {
    const res = await fetch(src, { credentials: 'include' });
    if (!res.ok) return src;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || src));
      reader.onerror = () => resolve(src);
      reader.readAsDataURL(blob);
    });
  } catch {
    return src;
  }
}

export async function downloadAsWordDoc(element, filename = 'Surat-Desa-Ngimbang.doc') {
  if (!element) throw new Error('Elemen dokumen tidak ditemukan.');

  const clone = element.cloneNode(true);
  clone.style.transform = 'none';
  clone.style.height = 'auto';
  clone.style.minHeight = '0';

  const imgs = Array.from(clone.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const rawSrc = img.getAttribute('src');
      if (rawSrc) {
        const dataUrl = await imageUrlToDataUrl(rawSrc);
        img.setAttribute('src', dataUrl);
      }
      if (img.style.width) img.setAttribute('width', String(parseInt(img.style.width, 10) || 80));
      if (img.style.height) img.setAttribute('height', String(parseInt(img.style.height, 10) || 80));
    })
  );

  const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${filename}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 20mm 22mm 20mm 25mm;
    }
    body {
      font-family: "Times New Roman", Georgia, serif;
      font-size: 12pt;
      line-height: 1.5;
      color: #000000;
      margin: 0;
      padding: 0;
    }
    table { border-collapse: collapse; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-bold { font-weight: bold; }
    .font-extrabold { font-weight: bold; }
    .font-semibold { font-weight: 600; }
    .uppercase { text-transform: uppercase; }
    .underline { text-decoration: underline; }
    .grid { display: table; width: 100%; }
    .grid-cols-2 > div { display: table-cell; width: 50%; vertical-align: top; }
  </style>
</head>
<body>
  ${clone.innerHTML}
</body>
</html>`;

  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const finalName = filename.endsWith('.doc') ? filename : `${filename}.doc`;
  a.href = url;
  a.download = finalName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  try {
    await fetch('/api/letters/open-word', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ filename: finalName, html: wordHtml })
    });
  } catch {
    // Fallback is already downloaded in browser
  }
}
