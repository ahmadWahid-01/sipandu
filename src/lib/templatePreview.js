import {
  appendAutoKeteranganRow,
  COMMON_PURPOSE_KEY,
  escapeHtml,
  formatNik,
  getDefaultKeterangan,
  moveKeperluanToRows,
  NOTE_FIELD_KEYS,
  PURPOSE_FIELD_KEYS,
  removeAutoKeteranganParagraph,
  resolveKeteranganValue
} from './letterFields';

const SAMPLE_PREVIEW_DATA = {
  nama: 'BUDI SANTOSO',
  nik: '3523181205900001',
  nomor_kk: '3523180102150002',
  tempat_lahir: 'Tuban',
  tanggal_lahir: '12 Mei 1990',
  jenis_kelamin: 'Laki-laki',
  agama: 'Islam',
  status_perkawinan: 'Kawin',
  pekerjaan: 'Wiraswasta',
  alamat: 'Dusun Krajan',
  rt_rw: '002/001',
  desa: 'Ngimbang',
  kecamatan: 'Palang',
  kabupaten: 'Tuban',
  nomor_surat: '470/001/414.303.01/2026',
  tanggal_surat: 'Ngimbang, 28 November 2026',
  nama_kepala_desa: 'H. SUTRISNO, S.Sos.',
  jabatan_kepala_desa: 'Kepala Desa Ngimbang'
};

export function buildTemplatePreview(template, settings = {}, overrides = {}) {
  const previewData = {
    ...SAMPLE_PREVIEW_DATA,
    nik: formatNik(SAMPLE_PREVIEW_DATA.nik),
    desa: settings.desa_short || SAMPLE_PREVIEW_DATA.desa,
    kecamatan: settings.kecamatan_short || SAMPLE_PREVIEW_DATA.kecamatan,
    kabupaten: settings.kabupaten_short || SAMPLE_PREVIEW_DATA.kabupaten,
    nama_kepala_desa: settings.kades_name || 'YAYIK ACHMAD WIJAYA',
    jabatan_kepala_desa: settings.kades_title || 'Kepala Desa Ngimbang',
    ...overrides
  };
  const previewPurpose = 'Contoh keperluan';
  const previewVars = {
    ...previewData,
    [COMMON_PURPOSE_KEY]: previewPurpose,
    keperluan: previewPurpose,
    tujuan_surat: previewPurpose
  };
  const previewExtra = {
    [COMMON_PURPOSE_KEY]: previewPurpose,
    keperluan: previewPurpose,
    tujuan_surat: previewPurpose
  };

  for (const field of template?.extra_fields || []) {
    if (PURPOSE_FIELD_KEYS.includes(field.name)) {
      previewVars[field.name] = previewPurpose;
      previewExtra[field.name] = previewPurpose;
    } else if (NOTE_FIELD_KEYS.includes(field.name)) {
      previewVars[field.name] = '';
    } else {
      previewVars[field.name] =
        field.type === 'select' ? field.options?.[0] || `Contoh ${field.label}` : `Contoh ${field.label}`;
    }
  }

  const normalizedPreview = moveKeperluanToRows(template?.body_html || '', previewExtra);
  const defaultKeterangan = getDefaultKeterangan(
    normalizedPreview.html,
    previewVars,
    template?.extra_fields || []
  );
  const keterangan = resolveKeteranganValue(previewExtra, defaultKeterangan);
  for (const key of NOTE_FIELD_KEYS) previewVars[key] = keterangan || '-';
  normalizedPreview.html.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    if (previewVars[key] === undefined) previewVars[key] = `[${key}]`;
    return _;
  });

  let renderedPreviewBody = removeAutoKeteranganParagraph(normalizedPreview.html, previewVars).replace(
    /\{\{\s*optional_rows\s*\}\}/gi,
    normalizedPreview.rows.join('\n')
  );
  renderedPreviewBody = renderedPreviewBody.replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (_, key) => escapeHtml(previewVars[key] || `[${key}]`)
  );
  renderedPreviewBody = appendAutoKeteranganRow(renderedPreviewBody, keterangan);

  return { previewData, renderedPreviewBody };
}
