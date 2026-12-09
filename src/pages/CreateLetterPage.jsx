import React, { useState, useEffect, useRef, useMemo } from 'react';
import { apiFetch, formatTanggalIndonesia, BULAN_ID } from '../lib/api';
import { downloadA4Pdf, downloadA4Png, SCAN_FILTERS, SCAN_FILTER_CSS } from '../lib/pdf';
import { downloadAsWordDoc } from '../lib/wordExport';
import { LetterDocument } from '../components/LetterDocument';
import { BatikPattern } from '../components/BatikPattern';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SignaturePadModal } from '../components/SignaturePadModal';
import { DropdownSelect } from '../components/DropdownSelect';
import { RegionPicker } from '../components/RegionPicker';
import { useA4PreviewScale } from '../hooks/useA4PreviewScale';
import { stripRegionPrefix } from '../lib/regionData';
import {
  appendAutoKeteranganRow,
  COMMON_PURPOSE_KEY,
  escapeHtml,
  formatNik,
  getDefaultKeterangan,
  getFieldValue,
  hasPlaceholder,
  moveKeperluanToRows,
  NOTE_FIELD_KEYS,
  PURPOSE_FIELD_KEYS,
  removeAutoKeteranganParagraph,
  resolveKeteranganValue
} from '../lib/letterFields';

const CATEGORIES = ['Semua', 'Kependudukan', 'Sosial dan Ekonomi', 'Kesejahteraan Sosial', 'Pertanahan', 'Pengantar', 'Pemerintahan'];
const REGION_FIELD_KEYS = new Set(['provinsi', 'kabupaten', 'kota', 'kecamatan', 'desa', 'kelurahan']);
const IDENTITY_EXTRA_FIELD_KEYS = new Set([...REGION_FIELD_KEYS, 'dusun', 'dusun_rt_rw', 'rt_rw']);
const DTSEN_DESCRIPTION =
  'Telah melakukan pembaruan data sosial ekonomi keluarga dalam rangka penyusunan Data Tunggal Sosial Ekonomi Nasional (DTSEN) melalui laman Cek DTSEN dengan informasi keluarga sebagai berikut:';

function getTodayDateISO() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function getDateInputValue(value) {
  const rawValue = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) return rawValue;

  const match = rawValue.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (!match) return '';
  const month = BULAN_ID.findIndex((name) => name.toLocaleLowerCase('id') === match[2].toLocaleLowerCase('id'));
  if (month < 0) return '';
  return `${match[3]}-${String(month + 1).padStart(2, '0')}-${match[1].padStart(2, '0')}`;
}

function getDtsenLocalAddress(citizen) {
  const sourceAddress = String(citizen.alamat || '').trim();
  if (!sourceAddress && (!citizen.rt_rw || citizen.rt_rw === EMPTY_CITIZEN.rt_rw)) return '';

  const address = sourceAddress
    .replace(/\b(?:jalan|jln|jl|gang|gg|lorong)\b\.?[^,;]*/gi, '')
    .replace(/\b(?:desa|kelurahan|kecamatan|kabupaten|kota|provinsi)\b[^,;]*/gi, '')
    .replace(/^[,/;\s]+/, '')
    .replace(/[,/;\s-]+$/, '')
    .trim();
  const rtRwParts = String(citizen.rt_rw || '').match(/\d+/g) || [];
  const hasCombinedRtRw = /\bRT\s*\/\s*RW\b/i.test(address);
  const hasRt = hasCombinedRtRw || /\bRT\s*\d+/i.test(address);
  const hasRw = hasCombinedRtRw || /\bRW\s*\d+/i.test(address);
  const missingRtRw = [];

  if (!hasRt && rtRwParts[0]) missingRtRw.push(`RT ${rtRwParts[0]}`);
  if (!hasRw && rtRwParts[1]) missingRtRw.push(`RW ${rtRwParts[1]}`);

  return [address, ...missingRtRw].filter(Boolean).join(' / ');
}

const EMPTY_CITIZEN = {
  nik: '',
  no_kk: '',
  nama: '',
  tempat_lahir: '',
  tanggal_lahir: '',
  jenis_kelamin: 'Laki-laki',
  agama: 'Islam',
  status_perkawinan: 'Belum Kawin',
  pekerjaan: '',
  alamat: '',
  rt_rw: '001/001',
  desa: 'Ngimbang',
  kecamatan: 'Palang',
  kabupaten: 'Tuban',
  kewarganegaraan: '',
  sekolah: '',
  jurusan_semester: '',
  nama_ayah: '',
  nama_ibu: ''
};

function renderPreviewHtml(
  bodyHtml,
  citizen,
  extra,
  settings,
  letterNumber,
  dateStr,
  extraFields = [],
  templateCode = ''
) {
  if (!bodyHtml) return '';
  const isDtsen = templateCode === 'DTSEN';
  const vars = {
    nama: citizen.nama || '....................',
    nik: formatNik(citizen.nik || '....................'),
    nomor_kk: citizen.no_kk || '-',
    tempat_lahir: citizen.tempat_lahir || (isDtsen ? '-' : '..........'),
    tanggal_lahir:
      formatTanggalIndonesia(citizen.tanggal_lahir) ||
      citizen.tanggal_lahir ||
      (isDtsen ? '-' : '..........'),
    jenis_kelamin: citizen.jenis_kelamin || '-',
    agama: citizen.agama || '-',
    status_perkawinan: citizen.status_perkawinan || '-',
    pekerjaan: citizen.pekerjaan || '-',
    alamat: citizen.alamat || '....................',
    rt_rw: citizen.rt_rw || '-',
    desa: citizen.desa || settings.desa_short || 'Ngimbang',
    kecamatan: citizen.kecamatan || settings.kecamatan_short || 'Palang',
    kabupaten: citizen.kabupaten || settings.kabupaten_short || 'Tuban',
    provinsi: settings.provinsi || '',
    kota: citizen.kabupaten || settings.kabupaten_short || 'Tuban',
    kelurahan: citizen.desa || settings.desa_short || 'Ngimbang',
    kewarganegaraan: String(citizen.kewarganegaraan || '').trim(),
    sekolah: citizen.sekolah || '',
    jurusan_semester: citizen.jurusan_semester || '',
    nama_ayah: citizen.nama_ayah || '',
    nama_ibu: citizen.nama_ibu || '',
    nomor_surat: letterNumber || 'DRAFT / BELUM DITERBITKAN',
    tanggal_surat: dateStr,
    nama_kepala_desa: settings.kades_name || 'YAYIK ACHMAD WIJAYA',
    jabatan_kepala_desa: settings.kades_title || 'Kepala Desa Ngimbang'
  };

  const purposeValue = getFieldValue(extra, PURPOSE_FIELD_KEYS, COMMON_PURPOSE_KEY);
  for (const [k, v] of Object.entries(extra || {})) {
    vars[k] = v && String(v).trim() ? String(v) : '-';
  }
  vars.provinsi = extra?.provinsi ?? vars.provinsi;
  vars.kabupaten = extra?.kabupaten ?? extra?.kota ?? vars.kabupaten;
  vars.kota = extra?.kota ?? extra?.kabupaten ?? vars.kota;
  vars.kecamatan = extra?.kecamatan ?? vars.kecamatan;
  vars.desa = extra?.desa ?? extra?.kelurahan ?? vars.desa;
  vars.kelurahan = extra?.kelurahan ?? extra?.desa ?? vars.kelurahan;
  for (const key of ['provinsi', 'kabupaten', 'kota', 'kecamatan', 'desa', 'kelurahan']) {
    vars[key] = stripRegionPrefix(vars[key]);
  }
  if (extra?.tanggal_pemutakhiran) {
    vars.tanggal_pemutakhiran = formatTanggalIndonesia(extra.tanggal_pemutakhiran);
  }
  if (extra?.tanggal_pemutakhiran) {
    vars.tanggal_pemutakhiran = formatTanggalIndonesia(extra.tanggal_pemutakhiran);
  }

  vars[COMMON_PURPOSE_KEY] = purposeValue || '-';
  for (const key of PURPOSE_FIELD_KEYS) {
    if (hasPlaceholder(bodyHtml, key) && !String(extra?.[key] || '').trim()) vars[key] = purposeValue || '-';
  }
  vars.nik = formatNik(vars.nik);
  const normalized = moveKeperluanToRows(bodyHtml, extra);
  const defaultKeterangan = isDtsen
    ? DTSEN_DESCRIPTION
    : getDefaultKeterangan(normalized.html, vars, extraFields);
  const resolvedKeterangan = resolveKeteranganValue(extra, defaultKeterangan);
  const keterangan =
    isDtsen && resolvedKeterangan.replace(/\s+/g, ' ').trim() === DTSEN_DESCRIPTION
      ? ''
      : resolvedKeterangan;
  for (const key of NOTE_FIELD_KEYS) vars[key] = keterangan || '-';
  const optRows = [];
  const hasNationalityPlaceholder = /\{\{\s*kewarganegaraan\s*\}\}/i.test(String(normalized.html));
  if (
    !isDtsen &&
    vars.kewarganegaraan &&
    !hasNationalityPlaceholder &&
    /\{\{\s*optional_rows\s*\}\}/i.test(String(normalized.html))
  ) {
    optRows.push(`<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Kewarganegaraan</td><td style="width:16px; vertical-align:top;">:</td><td>${escapeHtml(vars.kewarganegaraan)}</td></tr>`);
  }
  if (!isDtsen && citizen.sekolah && String(citizen.sekolah).trim()) {
    optRows.push(`<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Sekolah</td><td style="width:16px; vertical-align:top;">:</td><td>${escapeHtml(citizen.sekolah)}</td></tr>`);
  }
  if (!isDtsen && citizen.jurusan_semester && String(citizen.jurusan_semester).trim()) {
    optRows.push(`<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Jurusan/Prodi/Semester</td><td style="width:16px; vertical-align:top;">:</td><td>${escapeHtml(citizen.jurusan_semester)}</td></tr>`);
  }
  if (!isDtsen && citizen.nama_ayah && String(citizen.nama_ayah).trim()) {
    optRows.push(`<tr><td style="padding:3px 0; vertical-align:top;">Nama Ayah</td><td style="vertical-align:top;">:</td><td>${escapeHtml(citizen.nama_ayah)}</td></tr>`);
  }
  if (!isDtsen && citizen.nama_ibu && String(citizen.nama_ibu).trim()) {
    optRows.push(`<tr><td style="padding:3px 0; vertical-align:top;">Nama Ibu</td><td style="vertical-align:top;">:</td><td>${escapeHtml(citizen.nama_ibu)}</td></tr>`);
  }
  optRows.push(...normalized.rows);

  let templateHtml = isDtsen ? normalized.html : removeAutoKeteranganParagraph(normalized.html, vars);
  if (isDtsen || !vars.kewarganegaraan) {
    templateHtml = templateHtml.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (row) =>
      /\{\{\s*kewarganegaraan\s*\}\}/i.test(row) ? '' : row
    );
  }

  let output = templateHtml.replace(/\{\{\s*optional_rows\s*\}\}/gi, optRows.join('\n'));
  output = output.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const val = vars[key] !== undefined ? String(vars[key]) : '-';
    return escapeHtml(val);
  });
  output = output.replace(/Kepala Desa Ngimbang Desa Ngimbang/gi, 'Kepala Desa Ngimbang');
  if (isDtsen) {
    const note = String(keterangan || '').trim();
    return note
      ? `${output}<p style="margin:0 0 10px; text-align:left; white-space:pre-line;">${escapeHtml(note)}</p>`
      : output;
  }
  return appendAutoKeteranganRow(output, keterangan);
}

export function CreateLetterPage({
  editLetterId,
  preselectedTemplateId,
  onDoneEdit,
  onNavigate,
  batikPattern = 'kawung',
  onDirtyChange
}) {
  const [templates, setTemplates] = useState([]);
  const [settings, setSettings] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  // Searchable template selector
  const [tplSearch, setTplSearch] = useState('');
  const [tplDropdownOpen, setTplDropdownOpen] = useState(false);

  const [citizen, setCitizen] = useState({ ...EMPTY_CITIZEN });
  const [extraData, setExtraData] = useState({});
  const [showOptional, setShowOptional] = useState(false);
  const [signatureMode, setSignatureMode] = useState('basah');
  const [revisionNote, setRevisionNote] = useState('');

  // Citizen search
  const [citizenQuery, setCitizenQuery] = useState('');
  const [citizenResults, setCitizenResults] = useState([]);
  const [showCitizenDropdown, setShowCitizenDropdown] = useState(false);

  // Edit / Saved / Validation state
  const [editingLetter, setEditingLetter] = useState(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState('');
  const [successPopup, setSuccessPopup] = useState(null); // { title, message, letter }
  const [previewOpen, setPreviewOpen] = useState(false);

  const docRef = useRef(null);
  const { previewWrapRef, previewScale } = useA4PreviewScale();

  useEffect(() => {
    Promise.all([apiFetch('/api/templates'), apiFetch('/api/settings')])
      .then(([tplRes, setRes]) => {
        setTemplates(tplRes.templates || []);
        setSettings(setRes.settings || {});
        if (preselectedTemplateId) {
          setSelectedTemplateId(String(preselectedTemplateId));
        } else if (!editLetterId && tplRes.templates?.length) {
          setSelectedTemplateId(String(tplRes.templates[0].id));
        }
      })
      .catch((err) => setError(err.message));
  }, [preselectedTemplateId, editLetterId]);

  useEffect(() => {
    if (!editLetterId) {
      setEditingLetter(null);
      return;
    }
    apiFetch(`/api/letters/${editLetterId}`)
      .then((res) => {
        const l = res.letter;
        setEditingLetter(l);
        setSelectedCategory(l.category);
        setSelectedTemplateId(String(l.template_id));
        const cData = { ...EMPTY_CITIZEN, ...(l.citizen_data || {}) };
        setCitizen(cData);
        const lExtraData = { ...(l.extra_data || {}) };
        if (l.template_snapshot?.code === 'DTSEN') {
          lExtraData.tanggal_pemutakhiran =
            getDateInputValue(lExtraData.tanggal_pemutakhiran) || getTodayDateISO();
          if (!String(lExtraData.keterangan || '').trim()) {
            lExtraData.keterangan = DTSEN_DESCRIPTION;
          }
        }
        setExtraData(lExtraData);
        setSignatureMode(l.signature_mode || 'basah');
      })
      .catch((err) => setError(err.message));
  }, [editLetterId]);

  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return templates.filter((t) => {
      const matchCat = selectedCategory === 'Semua' || t.category === selectedCategory;
      const matchQ = !q || t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [templates, selectedCategory, tplSearch]);

  const activeTemplate = useMemo(
    () => templates.find((t) => String(t.id) === String(selectedTemplateId)) || null,
    [templates, selectedTemplateId]
  );
  const isDtsen = activeTemplate?.code === 'DTSEN';
  useEffect(() => {
    if (!isDtsen || editingLetter) return;
    setExtraData((current) =>
      current.tanggal_pemutakhiran
        ? current
        : { ...current, tanggal_pemutakhiran: getTodayDateISO() }
    );
  }, [isDtsen, editingLetter]);

  const templateBodyHtml = editingLetter?.template_snapshot?.body_html || activeTemplate?.body_html || '';
  const savedExtraFields =
    editingLetter?.template_snapshot?.extra_fields || activeTemplate?.extra_fields || [];
  const templateExtraFields = isDtsen
    ? savedExtraFields.map((field) =>
        field.name === 'tanggal_pemutakhiran' ? { ...field, type: 'date' } : field
      )
    : savedExtraFields;
  const templateFieldNames = new Set(templateExtraFields.map((field) => field.name));
  const identityExtraFields = templateExtraFields.filter((field) =>
    IDENTITY_EXTRA_FIELD_KEYS.has(String(field.name || '').toLowerCase())
  );
  const hasRegionFields = [...REGION_FIELD_KEYS].some(
    (key) => templateFieldNames.has(key) || hasPlaceholder(templateBodyHtml, key)
  );
  const regionValues = {
    provinsi: extraData.provinsi ?? settings.provinsi ?? '',
    kabupaten: extraData.kabupaten ?? extraData.kota ?? citizen.kabupaten ?? '',
    kota: extraData.kota ?? extraData.kabupaten ?? citizen.kabupaten ?? '',
    kecamatan: extraData.kecamatan ?? citizen.kecamatan ?? '',
    desa: extraData.desa ?? extraData.kelurahan ?? citizen.desa ?? '',
    kelurahan: extraData.kelurahan ?? extraData.desa ?? citizen.desa ?? ''
  };
  const regionFieldIds = {
    provinsi: templateFieldNames.has('provinsi') ? 'extra-provinsi' : '',
    kabupaten: templateFieldNames.has('kabupaten')
      ? 'extra-kabupaten'
      : templateFieldNames.has('kota')
        ? 'extra-kota'
        : '',
    kecamatan: templateFieldNames.has('kecamatan') ? 'extra-kecamatan' : '',
    desa: templateFieldNames.has('desa')
      ? 'extra-desa'
      : templateFieldNames.has('kelurahan')
        ? 'extra-kelurahan'
        : ''
  };
  const hasPurposeExtraField = Boolean(
    activeTemplate?.extra_fields?.some((field) => PURPOSE_FIELD_KEYS.includes(field.name))
  );
  const defaultKeterangan = useMemo(() => {
    if (activeTemplate?.code === 'DTSEN') return DTSEN_DESCRIPTION;
    const bodyHtml = editingLetter?.template_snapshot?.body_html || activeTemplate?.body_html || '';
    const vars = {
      ...citizen,
      nik: formatNik(citizen.nik || ''),
      nomor_kk: citizen.no_kk || '-',
      desa: citizen.desa || settings.desa_short || 'Ngimbang',
      kecamatan: citizen.kecamatan || settings.kecamatan_short || 'Palang',
      kabupaten: citizen.kabupaten || settings.kabupaten_short || 'Tuban',
      provinsi: settings.provinsi || '',
      nama_kepala_desa: settings.kades_name || 'YAYIK ACHMAD WIJAYA',
      jabatan_kepala_desa: settings.kades_title || 'Kepala Desa Ngimbang',
      ...extraData
    };
    return getDefaultKeterangan(bodyHtml, vars, activeTemplate?.extra_fields || []);
  }, [activeTemplate, editingLetter, citizen, extraData, settings]);
  const resolvedKeteranganValue = resolveKeteranganValue(extraData, defaultKeterangan);
  const keteranganValue = resolvedKeteranganValue;

  const previewDateStr = useMemo(() => {
    if (editingLetter?.published_date_str) return editingLetter.published_date_str;
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now);
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const desa = settings.desa_short || 'Ngimbang';
    return `${desa}, ${parseInt(map.day, 10)} ${BULAN_ID[parseInt(map.month, 10) - 1]} ${map.year}`;
  }, [editingLetter, settings]);

  const liveRenderedHtml = useMemo(() => {
    const tplHtml = editingLetter?.template_snapshot?.body_html || activeTemplate?.body_html || '';
    return renderPreviewHtml(
      tplHtml,
      citizen,
      extraData,
      settings,
      editingLetter?.letter_number || 'Otomatis saat diterbitkan',
      previewDateStr,
      editingLetter?.template_snapshot?.extra_fields || activeTemplate?.extra_fields || [],
      activeTemplate?.code || ''
    );
  }, [activeTemplate, editingLetter, citizen, extraData, settings, previewDateStr]);

  const handleRegionChange = (nextRegionValues) => {
    setExtraData((current) => ({ ...current, ...nextRegionValues }));
    setCitizen((current) => ({
      ...current,
      ...(Object.prototype.hasOwnProperty.call(nextRegionValues, 'kabupaten')
        ? { kabupaten: nextRegionValues.kabupaten }
        : Object.prototype.hasOwnProperty.call(nextRegionValues, 'kota')
          ? { kabupaten: nextRegionValues.kota }
          : {}),
      ...(Object.prototype.hasOwnProperty.call(nextRegionValues, 'kecamatan')
        ? { kecamatan: nextRegionValues.kecamatan }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(nextRegionValues, 'desa')
        ? { desa: nextRegionValues.desa }
        : Object.prototype.hasOwnProperty.call(nextRegionValues, 'kelurahan')
          ? { desa: nextRegionValues.kelurahan }
          : {})
    }));
  };

  const copyAddressToDtsen = () => {
    const kabupaten = stripRegionPrefix(citizen.kabupaten || regionValues.kabupaten);
    const desa = stripRegionPrefix(citizen.desa || regionValues.desa);
    handleRegionChange({
      provinsi: stripRegionPrefix(settings.provinsi || regionValues.provinsi),
      kabupaten,
      kota: kabupaten,
      kecamatan: stripRegionPrefix(citizen.kecamatan || regionValues.kecamatan),
      desa,
      kelurahan: desa,
      dusun: getDtsenLocalAddress(citizen)
    });
    setInvalidField('');
    setError('');
  };

  const handleDatePartChange = (fieldName, partIndex, value) => {
    const parts = (getDateInputValue(extraData[fieldName]) || getTodayDateISO()).split('-');
    parts[partIndex] = String(value).padStart(2, '0');
    const lastDay = new Date(Number(parts[0]), Number(parts[1]), 0).getDate();
    parts[2] = String(Math.min(Number(parts[2]), lastDay)).padStart(2, '0');
    setExtraData({ ...extraData, [fieldName]: parts.join('-') });
    if (invalidField === `extra-${fieldName}`) setInvalidField('');
  };

  const handleSearchCitizen = async (q) => {
    setCitizenQuery(q);
    try {
      const res = await apiFetch(`/api/citizens/search?q=${encodeURIComponent(q)}`);
      setCitizenResults(res.citizens || []);
      setShowCitizenDropdown(true);
    } catch {}
  };

  const selectCitizen = (c) => {
    const { id, updated_at, ...citizenData } = c;
    setCitizen({ ...EMPTY_CITIZEN, ...citizenData });
    setShowCitizenDropdown(false);
    setCitizenQuery('');
    setInvalidField('');
  };

  const focusField = (fieldId, message) => {
    setInvalidField(fieldId);
    setError(message);
    const el = document.getElementById(fieldId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.focus(), 250);
    }
  };

  const validateRequired = () => {
    if (!activeTemplate) return { field: 'tpl-search-input', msg: 'Silakan pilih jenis surat terlebih dahulu.' };
    if (!citizen.nik.trim()) return { field: 'input-nik', msg: 'Kolom NIK belum diisi! Silakan lengkapi NIK pemohon (16 digit).' };
    if (!citizen.nama.trim()) return { field: 'input-nama', msg: 'Kolom Nama Lengkap belum diisi! Silakan isi nama sesuai KTP/KK.' };
    for (const f of activeTemplate.extra_fields || []) {
      if (NOTE_FIELD_KEYS.includes(f.name)) continue;
      const locationValue = REGION_FIELD_KEYS.has(f.name) ? regionValues[f.name] : undefined;
      const fieldValue = locationValue ?? extraData[f.name];
      if (f.required && !String(fieldValue || '').trim()) {
        return { field: `extra-${f.name}`, msg: `Kolom "${f.label}" wajib diisi.` };
      }
    }
    return null;
  };

  const handleSave = async (actionType) => {
    const invalid = validateRequired();
    if (invalid) {
      focusField(invalid.field, invalid.msg);
      return;
    }

    setError('');
    setInvalidField('');
    setSaving(true);
    try {
      let res;
      if (editingLetter) {
        res = await apiFetch(`/api/letters/${editingLetter.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            citizen_data: citizen,
            extra_data: { ...extraData, keterangan: keteranganValue },
            signature_mode: signatureMode,
            revision_note: revisionNote || 'Perubahan data surat'
          })
        });
        if (actionType === 'publish' && editingLetter.status === 'draft') {
          res = await apiFetch(`/api/letters/${editingLetter.id}/publish`, { method: 'POST' });
        }
      } else {
        res = await apiFetch('/api/letters', {
          method: 'POST',
          body: JSON.stringify({
            template_id: activeTemplate.id,
            citizen_data: citizen,
            extra_data: { ...extraData, keterangan: keteranganValue },
            signature_mode: signatureMode,
            action: actionType
          })
        });
      }

      setEditingLetter(res.letter);
      setSuccessPopup({
        title: res.letter.status === 'diterbitkan' ? 'Surat Berhasil Diterbitkan!' : 'Draft Surat Tersimpan!',
        message:
          res.letter.status === 'diterbitkan'
            ? `Nomor Surat Resmi: ${res.letter.letter_number}`
            : 'Draft surat telah disimpan dan dapat dilanjutkan atau diterbitkan kapan saja.',
        letter: res.letter
      });
    } catch (err) {
      if (!editingLetter && err.status === 404 && err.message === 'Template surat tidak ditemukan.') {
        try {
          const refreshed = await apiFetch('/api/templates');
          const refreshedTemplates = refreshed.templates || [];
          setTemplates(refreshedTemplates);
          if (!refreshedTemplates.some((template) => String(template.id) === String(selectedTemplateId))) {
            setSelectedTemplateId('');
            setError('Jenis surat yang dipilih sudah tidak tersedia. Silakan pilih ulang jenis surat.');
          } else {
            setError('Server tidak menemukan jenis surat yang dipilih. Daftar template sudah dimuat ulang; silakan coba lagi.');
          }
        } catch (refreshError) {
          setError(`${err.message} Tidak dapat memuat ulang daftar template: ${refreshError.message}`);
        }
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const hasInput = Boolean(citizen.nik || citizen.nama || Object.values(extraData).some((v) => String(v || '').trim() !== ''));
    onDirtyChange?.(hasInput && !successPopup);
  }, [citizen.nik, citizen.nama, extraData, successPopup, onDirtyChange]);

  const handleDownloadPdf = async () => {
    setExporting(true);
    setError('');
    try {
      const safeName = (citizen.nama || 'Pemohon').replace(/[^a-zA-Z0-9]/g, '_');
      const code = activeTemplate?.code || 'SURAT';
      await downloadA4Pdf(docRef.current, `${code}-${safeName}.pdf`);
    } catch (err) {
      setError('Gagal mengunduh PDF: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const [scanFilter, setScanFilter] = useState('magic');
  const [scanPreviewActive, setScanPreviewActive] = useState(false);
  const [pengusulPadOpen, setPengusulPadOpen] = useState(false);
  const [downloadConfirm, setDownloadConfirm] = useState(null);

  const getTodayFormattedIndonesia = () => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return `${parseInt(map.day, 10)} ${BULAN_ID[parseInt(map.month, 10) - 1]} ${map.year}`;
  };

  const handleDownloadScanPdf = async () => {
    setExporting(true);
    setError('');
    try {
      const safeName = (citizen.nama || 'Pemohon').replace(/[^a-zA-Z0-9]/g, '_');
      const code = activeTemplate?.code || 'SURAT';
      await downloadA4Pdf(docRef.current, `${code}-${safeName}-Scan.pdf`, { scan: true, scanFilter });
    } catch (err) {
      setError('Gagal mengunduh PDF scan: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPng = async () => {
    setExporting(true);
    setError('');
    try {
      const safeName = (citizen.nama || 'Pemohon').replace(/[^a-zA-Z0-9]/g, '_');
      const code = activeTemplate?.code || 'SURAT';
      await downloadA4Png(docRef.current, `${code}-${safeName}.png`);
    } catch (err) {
      setError('Gagal mengunduh PNG: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadWord = async () => {
    setExporting(true);
    setError('');
    try {
      const safeName = (citizen.nama || 'Pemohon').replace(/[^a-zA-Z0-9]/g, '_');
      const code = activeTemplate?.code || 'SURAT';
      await downloadAsWordDoc(docRef.current, `${code}-${safeName}.doc`);
    } catch (err) {
      setError('Gagal mengekspor ke Word: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleResetForm = () => {
    setEditingLetter(null);
    setCitizen({ ...EMPTY_CITIZEN });
    setExtraData({});
    setRevisionNote('');
    setSuccessPopup(null);
    setError('');
    setInvalidField('');
    if (onDoneEdit) onDoneEdit();
  };

  const handleResetFormData = () => {
    setCitizen({ ...EMPTY_CITIZEN });
    setExtraData(
      isDtsen ? { tanggal_pemutakhiran: getTodayDateISO() } : {}
    );
    setCitizenQuery('');
    setCitizenResults([]);
    setShowCitizenDropdown(false);
    setShowOptional(false);
    setSignatureMode('basah');
    setRevisionNote('');
    setError('');
    setInvalidField('');
  };

  const inputClass = (id) =>
    `w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none transition-colors ${
      invalidField === id
        ? 'border-red-500 bg-red-50/40 ring-2 ring-red-200'
        : 'border-accent-border focus:border-accent'
    }`;

  return (
    <div className="space-y-6 print-page-scope">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#302820]">
            {editingLetter ? `Edit Surat (${editingLetter.letter_number || 'Draft'})` : 'Buat Surat Resmi'}
          </h1>
          <p className="text-sm text-accent-muted">
            Pilih jenis surat, lengkapi data masyarakat, periksa preview A4, lalu terbitkan atau unduh PDF/PNG.
          </p>
        </div>
        <div className="flex gap-2">
          {editingLetter && (
            <button
              onClick={handleResetForm}
              className="px-4 py-2 rounded-xl border border-accent-border bg-white text-sm font-semibold text-accent hover:bg-accent-soft cursor-pointer"
            >
              + Buat Surat Baru
            </button>
          )}
          <button
            onClick={() => setPreviewOpen(true)}
            className="px-4 py-2 rounded-xl bg-accent-soft border border-accent-border text-sm font-bold text-accent hover:bg-accent-soft-strong flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">visibility</span>
            <span>Preview & Unduh A4</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-300 text-red-800 text-sm font-semibold flex items-center gap-2 no-print">
          <span className="material-symbols-outlined text-red-600">warning</span>
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 no-print">
        {/* Form Column */}
        <div className="xl:col-span-6 space-y-6">
          {/* 1. Kategori & Pencarian Jenis Surat */}
          <div className="bg-white rounded-2xl p-6 border border-accent-border shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-accent font-bold">
              <span className="material-symbols-outlined text-[20px]">article</span>
              <h2>1. Kategori & Jenis Surat</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  disabled={!!editingLetter}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setTplSearch('');
                    const first = templates.find((t) => cat === 'Semua' || t.category === cat);
                    if (first) setSelectedTemplateId(String(first.id));
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-accent text-white'
                      : 'bg-accent-subtle text-accent-muted hover:bg-accent-soft'
                  } disabled:opacity-60`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Searchable Combobox for Jenis Surat */}
            <div className="relative">
              <label className="block text-xs font-bold text-accent mb-1.5">
                Cari & Pilih Jenis Surat
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-[18px] text-accent-dark absolute left-3.5 top-1/2 -translate-y-1/2">
                  search
                </span>
                <input
                  id="tpl-search-input"
                  type="text"
                  autoComplete="off"
                  disabled={!!editingLetter}
                  value={tplDropdownOpen ? tplSearch : activeTemplate ? `[${activeTemplate.code}] ${activeTemplate.name}` : tplSearch}
                  onFocus={() => {
                    if (!editingLetter) {
                      setTplSearch('');
                      setTplDropdownOpen(true);
                    }
                  }}
                  onChange={(e) => {
                    setTplSearch(e.target.value);
                    setTplDropdownOpen(true);
                  }}
                  placeholder="Ketik nama atau kode surat (misal: SKTM, Domisili, Usaha)..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-accent-border bg-accent-subtle text-sm font-semibold text-[#302820] focus:outline-none focus:border-accent focus:bg-white"
                />
                <button
                  type="button"
                  disabled={!!editingLetter}
                  onClick={() => setTplDropdownOpen((o) => !o)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-accent-dark cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {tplDropdownOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
              </div>

              {tplDropdownOpen && !editingLetter && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-accent-border rounded-2xl shadow-xl z-30 max-h-64 overflow-y-auto divide-y divide-accent-border">
                  {filteredTemplates.length === 0 ? (
                    <div className="p-4 text-xs text-center text-accent-dark">
                      Tidak ada jenis surat yang cocok dengan "{tplSearch}".
                    </div>
                  ) : (
                    filteredTemplates.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedTemplateId(String(t.id));
                          setExtraData({});
                          setTplDropdownOpen(false);
                          setTplSearch('');
                        }}
                        className={`w-full text-left px-4 py-2.5 hover:bg-accent-soft transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                          String(t.id) === String(selectedTemplateId) ? 'bg-accent-soft' : ''
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-[#302820]">{t.name}</div>
                          <div className="text-[11px] text-accent-muted">{t.category}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-accent-subtle border border-accent-border font-mono-code text-[11px] font-bold text-accent">
                          {t.code}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {activeTemplate?.description && (
                <p className="text-xs text-accent-dark mt-1.5">{activeTemplate.description}</p>
              )}
            </div>
          </div>

          {/* 2. Data Masyarakat */}
          <div className="bg-white rounded-2xl p-6 border border-accent-border shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-accent font-bold">
                <span className="material-symbols-outlined text-[20px]">badge</span>
                <h2>2. Identitas Masyarakat (Sesuai KK)</h2>
              </div>

              {/* Autocomplete Search from Past Records */}
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    autoComplete="off"
                    value={citizenQuery}
                    onFocus={() => handleSearchCitizen(citizenQuery)}
                    onChange={(e) => handleSearchCitizen(e.target.value)}
                    placeholder="Cari NIK / Nama terdahulu..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-accent-border bg-accent-subtle text-xs focus:outline-none focus:border-accent"
                  />
                  <span className="material-symbols-outlined text-[16px] text-accent-dark absolute left-3 top-1/2 -translate-y-1/2">
                    person_search
                  </span>

                  {showCitizenDropdown && citizenResults.length > 0 && (
                    <div className="absolute right-0 mt-1 w-80 bg-white border border-accent-border rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto">
                      <div className="px-3 py-1.5 bg-accent-subtle text-[11px] font-bold text-accent-dark flex justify-between items-center">
                        <span>Pilih Data Terdahulu</span>
                        <button
                          type="button"
                          onClick={() => setShowCitizenDropdown(false)}
                          className="text-xs underline cursor-pointer"
                        >
                          Tutup
                        </button>
                      </div>
                      {citizenResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectCitizen(c)}
                          className="w-full text-left px-3 py-2 hover:bg-accent-soft border-t border-accent-border cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#302820]">{c.nama}</div>
                          <div className="text-[11px] font-mono-code text-accent-dark">NIK: {c.nik}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {!editingLetter && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleResetFormData}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-accent-border bg-white px-3 py-1.5 text-xs font-bold text-accent hover:bg-accent-soft cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    title="Kosongkan data formulir"
                  >
                    <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">
                  NIK <span className="text-red-600">*</span>
                </label>
                <input
                  id="input-nik"
                  type="text"
                  maxLength={16}
                  value={citizen.nik}
                  onChange={(e) => {
                    setCitizen({ ...citizen, nik: e.target.value });
                    if (invalidField === 'input-nik') setInvalidField('');
                  }}
                  placeholder="16 digit NIK"
                  className={`${inputClass('input-nik')} font-mono-code`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">Nomor KK</label>
                <input
                  type="text"
                  maxLength={16}
                  value={citizen.no_kk}
                  onChange={(e) => setCitizen({ ...citizen, no_kk: e.target.value })}
                  placeholder="16 digit Nomor KK"
                  className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm font-mono-code focus:outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-accent-dark mb-1">
                  Nama Lengkap <span className="text-red-600">*</span>
                </label>
                <input
                  id="input-nama"
                  type="text"
                  value={citizen.nama}
                  onChange={(e) => {
                    setCitizen({ ...citizen, nama: e.target.value });
                    if (invalidField === 'input-nama') setInvalidField('');
                  }}
                  placeholder="Nama lengkap sesuai KTP/KK"
                  className={inputClass('input-nama')}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">Tempat Lahir</label>
                <input
                  type="text"
                  value={citizen.tempat_lahir}
                  onChange={(e) => setCitizen({ ...citizen, tempat_lahir: e.target.value })}
                  placeholder="Contoh: Tuban"
                  className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">Tanggal Lahir</label>
                <input
                  type="date"
                  value={citizen.tanggal_lahir}
                  onChange={(e) => setCitizen({ ...citizen, tanggal_lahir: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">Jenis Kelamin</label>
                <DropdownSelect
                  value={citizen.jenis_kelamin}
                  onChange={(value) => setCitizen({ ...citizen, jenis_kelamin: value })}
                  ariaLabel="Jenis kelamin"
                  options={[
                    { value: 'Laki-laki', label: 'Laki-laki' },
                    { value: 'Perempuan', label: 'Perempuan' }
                  ]}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">Agama</label>
                <DropdownSelect
                  value={citizen.agama}
                  onChange={(value) => setCitizen({ ...citizen, agama: value })}
                  ariaLabel="Agama"
                  options={['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'].map((a) => ({
                    value: a,
                    label: a
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">Status Perkawinan</label>
                <DropdownSelect
                  value={citizen.status_perkawinan}
                  onChange={(value) => setCitizen({ ...citizen, status_perkawinan: value })}
                  ariaLabel="Status perkawinan"
                  options={['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'].map((s) => ({
                    value: s,
                    label: s
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-accent-dark mb-1">Pekerjaan</label>
                <input
                  type="text"
                  value={citizen.pekerjaan}
                  onChange={(e) => setCitizen({ ...citizen, pekerjaan: e.target.value })}
                  placeholder="Contoh: Petani / Mahasiswa / Wiraswasta"
                  className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-accent-dark">
                    {isDtsen ? 'Alamat Lengkap' : 'Alamat (Dusun / Jalan)'}
                  </label>
                  {isDtsen && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={copyAddressToDtsen}
                      className="inline-flex items-center gap-1 rounded-lg border border-accent-border bg-white px-2.5 py-1 text-[11px] font-bold text-accent hover:bg-accent-soft cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                      title="Salin wilayah dan Dusun/RT/RW ke Alamat Domisili tanpa Jalan atau Gang"
                    >
                      <span className="material-symbols-outlined text-[15px]">content_copy</span>
                      Sama dengan Alamat Lengkap
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  autoComplete="off"
                  value={citizen.alamat}
                  onChange={(e) => setCitizen({ ...citizen, alamat: e.target.value })}
                  placeholder="Contoh: Dusun Krajan"
                  className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                />
              </div>
              {!isDtsen && (
                <div>
                  <label className="block text-xs font-semibold text-accent-dark mb-1">RT / RW</label>
                  <input
                    type="text"
                    value={citizen.rt_rw}
                    onChange={(e) => setCitizen({ ...citizen, rt_rw: e.target.value })}
                    placeholder="001/001"
                    className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm focus:outline-none focus:border-accent"
                  />
                </div>
              )}
            </div>

            {hasRegionFields && (
              <div className="pt-3 border-t border-accent-border space-y-3">
                <h3 className="text-xs font-bold text-accent-dark">Alamat Domisili</h3>
                <RegionPicker
                  values={regionValues}
                  fieldIds={regionFieldIds}
                  invalidField={invalidField}
                  onChange={(values) => {
                    handleRegionChange(values);
                    setInvalidField('');
                  }}
                />
              </div>
            )}

            {identityExtraFields
              .filter((field) => !REGION_FIELD_KEYS.has(String(field.name || '').toLowerCase()))
              .map((field) => {
                const fieldId = `extra-${field.name}`;
                return (
                  <div key={field.name}>
                    <label className="block text-xs font-semibold text-accent-dark mb-1">
                      {field.label} {field.required && <span className="text-red-600">*</span>}
                    </label>
                    <input
                      id={fieldId}
                      type={field.type === 'number' ? 'number' : 'text'}
                      value={extraData[field.name] || ''}
                      onChange={(event) => {
                        setExtraData({ ...extraData, [field.name]: event.target.value });
                        if (invalidField === fieldId) setInvalidField('');
                      }}
                      placeholder={field.placeholder || ''}
                      className={inputClass(fieldId)}
                    />
                  </div>
                );
              })}

            {/* Optional Extra Citizen Details Toggle */}
            <div className="pt-3 border-t border-accent-border">
              <button
                type="button"
                onClick={() => setShowOptional((s) => !s)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {showOptional ? 'expand_less' : 'add_circle'}
                </span>
                <span>
                  {showOptional
                    ? 'Sembunyikan Data Tambahan Opsional'
                    : isDtsen
                      ? 'Tambah Data Opsional (Sekolah/Prodi, Nama Ayah/Ibu)'
                      : 'Tambah Data Opsional (Kewarganegaraan, Sekolah/Prodi, Nama Ayah/Ibu)'}
                </span>
              </button>

              {showOptional && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3 p-4 rounded-xl bg-accent-subtle border border-accent-border">
                  {!isDtsen && (
                    <div>
                      <label className="block text-xs font-semibold text-accent-dark mb-1">
                        Kewarganegaraan (Opsional)
                      </label>
                      <label className="inline-flex items-center gap-2 rounded-xl border border-accent-border bg-white px-3.5 py-2.5 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={citizen.kewarganegaraan === 'WNI'}
                          onChange={(e) =>
                            setCitizen({
                              ...citizen,
                              kewarganegaraan: e.target.checked ? 'WNI' : ''
                            })
                          }
                          className="h-4 w-4 accent-theme"
                        />
                        <span>WNI</span>
                      </label>
                      {citizen.kewarganegaraan && citizen.kewarganegaraan !== 'WNI' && (
                        <p className="mt-1 text-[11px] text-accent-muted">
                          Data tersimpan: {citizen.kewarganegaraan}
                        </p>
                      )}
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-accent-dark mb-1">
                      Sekolah / Perguruan Tinggi (Opsional)
                    </label>
                    <input
                      type="text"
                      value={citizen.sekolah}
                      onChange={(e) => setCitizen({ ...citizen, sekolah: e.target.value })}
                      placeholder="Contoh: Institut Teknologi dan Bisnis Tuban"
                      className="w-full px-3.5 py-2 rounded-xl border border-accent-border bg-white text-sm focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* Automatically show Jurusan/Prodi/Semester when Sekolah is filled */}
                  {citizen.sekolah.trim() !== '' && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-accent-dark mb-1">
                        Jurusan / Prodi / Semester
                      </label>
                      <input
                        type="text"
                        value={citizen.jurusan_semester}
                        onChange={(e) => setCitizen({ ...citizen, jurusan_semester: e.target.value })}
                        placeholder="Contoh: Sistem Informasi / III"
                        className="w-full px-3.5 py-2 rounded-xl border border-accent-border bg-white text-sm focus:outline-none focus:border-accent"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-accent-dark mb-1">Nama Ayah (Opsional)</label>
                    <input
                      type="text"
                      value={citizen.nama_ayah}
                      onChange={(e) => setCitizen({ ...citizen, nama_ayah: e.target.value })}
                      placeholder="Kosongkan jika tidak perlu"
                      className="w-full px-3.5 py-2 rounded-xl border border-accent-border bg-white text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-accent-dark mb-1">Nama Ibu (Opsional)</label>
                    <input
                      type="text"
                      value={citizen.nama_ibu}
                      onChange={(e) => setCitizen({ ...citizen, nama_ibu: e.target.value })}
                      placeholder="Contoh: ATEMAH"
                      className="w-full px-3.5 py-2 rounded-xl border border-accent-border bg-white text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. Dynamic Extra Fields */}
          {activeTemplate && (
            <div className="bg-white rounded-2xl p-6 border border-accent-border shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-accent font-bold">
                <span className="material-symbols-outlined text-[20px]">dynamic_form</span>
                <h2>3. Informasi Tambahan</h2>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-accent-dark mb-1">
                    {isDtsen ? 'Keterangan (Opsional)' : 'Keterangan'}
                  </label>
                  <textarea
                    id="extra-keterangan"
                    rows={3}
                    value={keteranganValue}
                    onChange={(e) => {
                      setExtraData({ ...extraData, keterangan: e.target.value });
                      if (invalidField === 'extra-keterangan') setInvalidField('');
                    }}
                    placeholder="Isi keterangan surat"
                    className={inputClass('extra-keterangan')}
                  />
                </div>
                {(activeTemplate.extra_fields || [])
                  .filter(
                    (field) =>
                      !NOTE_FIELD_KEYS.includes(field.name) &&
                      !IDENTITY_EXTRA_FIELD_KEYS.has(String(field.name || '').toLowerCase())
                  )
                  .map((field) => {
                  const fId = `extra-${field.name}`;
                  const label = PURPOSE_FIELD_KEYS.includes(field.name) ? 'Keperluan' : field.label;
                  const dateValue =
                    field.type === 'date'
                      ? getDateInputValue(extraData[field.name]) || getTodayDateISO()
                      : '';
                  const [dateYear, dateMonth, dateDay] = dateValue.split('-');
                  const currentYear = Number(getTodayDateISO().slice(0, 4));
                  const minYear = dateYear
                    ? Math.min(currentYear - 10, Number(dateYear))
                    : currentYear - 10;
                  const maxYear = dateYear
                    ? Math.max(currentYear + 1, Number(dateYear))
                    : currentYear + 1;
                  const yearOptions = Array.from(
                    { length: maxYear - minYear + 1 },
                    (_, index) => String(maxYear - index)
                  );
                  const monthOptions = BULAN_ID.map((month, index) => ({
                    value: String(index + 1).padStart(2, '0'),
                    label: month
                  }));
                  const dayCount = dateValue
                    ? new Date(Number(dateYear), Number(dateMonth), 0).getDate()
                    : 31;
                  const dayOptions = Array.from({ length: dayCount }, (_, index) => {
                    const day = String(index + 1).padStart(2, '0');
                    return { value: day, label: day };
                  });
                  return (
                    <div key={field.name}>
                      <label className="block text-xs font-semibold text-accent-dark mb-1">
                        {label} {field.required && <span className="text-red-600">*</span>}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          id={fId}
                          rows={3}
                          autoComplete={
                            /alamat|address/i.test(`${field.name} ${field.label}`)
                              ? 'off'
                              : undefined
                          }
                          value={extraData[field.name] || ''}
                          onChange={(e) => {
                            setExtraData({ ...extraData, [field.name]: e.target.value });
                            if (invalidField === fId) setInvalidField('');
                          }}
                          placeholder={field.placeholder || ''}
                          className={inputClass(fId)}
                        />
                      ) : field.type === 'date' ? (
                        <div className="flex items-center gap-2">
                          <div className="grid min-w-0 flex-1 grid-cols-3 gap-2">
                            <DropdownSelect
                              value={dateDay}
                              onChange={(value) => handleDatePartChange(field.name, 2, value)}
                              ariaLabel={`${label} tanggal`}
                              placeholder="Tanggal"
                              buttonClassName={invalidField === fId ? 'border-red-500 bg-red-50/40 ring-2 ring-red-200' : ''}
                              options={dayOptions}
                              size="compact"
                            />
                            <DropdownSelect
                              value={dateMonth}
                              onChange={(value) => handleDatePartChange(field.name, 1, value)}
                              ariaLabel={`${label} bulan`}
                              placeholder="Bulan"
                              buttonClassName={invalidField === fId ? 'border-red-500 bg-red-50/40 ring-2 ring-red-200' : ''}
                              options={monthOptions}
                              size="compact"
                            />
                            <DropdownSelect
                              value={dateYear}
                              onChange={(value) => handleDatePartChange(field.name, 0, value)}
                              ariaLabel={`${label} tahun`}
                              placeholder="Tahun"
                              buttonClassName={invalidField === fId ? 'border-red-500 bg-red-50/40 ring-2 ring-red-200' : ''}
                              options={yearOptions.map((year) => ({ value: year, label: year }))}
                              size="compact"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setExtraData({ ...extraData, [field.name]: getTodayDateISO() });
                              if (invalidField === fId) setInvalidField('');
                            }}
                            className="px-3 py-2 rounded-xl border border-accent-border bg-accent-subtle text-accent hover:bg-accent-soft text-xs font-bold whitespace-nowrap cursor-pointer"
                            title="Pilih tanggal hari ini"
                          >
                            Sekarang
                          </button>
                        </div>
                      ) : field.type === 'select' ? (
                        <DropdownSelect
                          value={extraData[field.name] || ''}
                          onChange={(value) => {
                            setExtraData({ ...extraData, [field.name]: value });
                            if (invalidField === fId) setInvalidField('');
                          }}
                          buttonClassName={invalidField === fId ? 'border-red-500 bg-red-50/40 ring-2 ring-red-200' : ''}
                          placeholder="-- Pilih --"
                          ariaLabel={label}
                          options={[
                            { value: '', label: '-- Pilih --' },
                            ...(field.options || []).map((opt) => ({ value: String(opt), label: String(opt) }))
                          ]}
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            id={fId}
                            type={field.type === 'number' ? 'number' : 'text'}
                            autoComplete={
                              /alamat|address/i.test(`${field.name} ${field.label}`)
                                ? 'off'
                                : undefined
                            }
                            value={extraData[field.name] || ''}
                            onChange={(e) => {
                              setExtraData({ ...extraData, [field.name]: e.target.value });
                              if (invalidField === fId) setInvalidField('');
                            }}
                            placeholder={field.placeholder || ''}
                            className={inputClass(fId)}
                          />
                          {String(field.name || '').toLowerCase().includes('tanggal') && (
                            <button
                              type="button"
                              onClick={() => {
                                setExtraData({ ...extraData, [field.name]: getTodayFormattedIndonesia() });
                                if (invalidField === fId) setInvalidField('');
                              }}
                              className="px-3 py-2 rounded-xl border border-accent-border bg-accent-subtle text-accent hover:bg-accent-soft text-xs font-bold whitespace-nowrap cursor-pointer"
                              title="Isi otomatis tanggal, bulan, dan tahun sekarang"
                            >
                              Sekarang
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {!hasPurposeExtraField && (
                  <div>
                    <label className="block text-xs font-semibold text-accent-dark mb-1">Keperluan</label>
                    <input
                      id={`extra-${COMMON_PURPOSE_KEY}`}
                      type="text"
                      value={extraData[COMMON_PURPOSE_KEY] || ''}
                      onChange={(e) =>
                        setExtraData({ ...extraData, [COMMON_PURPOSE_KEY]: e.target.value })
                      }
                      placeholder="Opsional"
                      className={inputClass(`extra-${COMMON_PURPOSE_KEY}`)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. Tanda Tangan & Stempel + Simpan */}
          <div className="bg-white rounded-2xl p-6 border border-accent-border shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-accent font-bold">
              <span className="material-symbols-outlined text-[20px]">draw</span>
              <h2>4. Mode Tanda Tangan & Penerbitan</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  signatureMode === 'basah' ? 'border-accent bg-accent-soft' : 'border-accent-border'
                }`}
              >
                <input
                  type="radio"
                  name="sig_mode"
                  value="basah"
                  checked={signatureMode === 'basah'}
                  onChange={() => setSignatureMode('basah')}
                  className="mr-2 accent-theme"
                />
                <span className="font-bold text-sm text-[#302820]">Kombinasi 1: Basah</span>
                <p className="text-xs text-accent-muted mt-1">
                  Dicetak tanpa gambar TTD & stempel digital (dibubuhkan manual).
                </p>
              </label>

              <label
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  signatureMode === 'digital' ? 'border-accent bg-accent-soft' : 'border-accent-border'
                }`}
              >
                <input
                  type="radio"
                  name="sig_mode"
                  value="digital"
                  checked={signatureMode === 'digital'}
                  onChange={() => setSignatureMode('digital')}
                  className="mr-2 accent-theme"
                />
                <span className="font-bold text-sm text-[#302820]">Kombinasi 2: Digital</span>
                <p className="text-xs text-accent-muted mt-1">
                  Menampilkan TTD Kepala Desa & Stempel Desa digital pada dokumen.
                </p>
              </label>
            </div>

            {activeTemplate?.code === 'DTSEN' && (
              <div className="p-3.5 rounded-xl border border-accent-border bg-accent-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#302820]">Tanda Tangan Yang Mengusulkan (Opsional)</div>
                  <p className="text-[11px] text-accent-muted">
                    Unggah gambar TTD pemohon/pengusul untuk ditampilkan di kolom kanan surat DTSEN.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-xl bg-white border border-accent-border text-accent text-xs font-bold cursor-pointer hover:bg-accent-soft">
                    <span>{extraData.ttd_pengusul ? 'Ganti TTD Pengusul' : 'Unggah TTD Pengusul'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          setExtraData((prev) => ({ ...prev, ttd_pengusul: String(reader.result || '') }));
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setPengusulPadOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
                  >
                    Buat TTD
                  </button>
                  {extraData.ttd_pengusul && (
                    <button
                      type="button"
                      onClick={() => setExtraData((prev) => ({ ...prev, ttd_pengusul: '' }))}
                      className="px-2.5 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            )}

            {editingLetter?.status === 'diterbitkan' && (
              <div>
                <label className="block text-xs font-bold text-accent mb-1">Catatan Revisi Surat Diterbitkan</label>
                <input
                  type="text"
                  value={revisionNote}
                  onChange={(e) => setRevisionNote(e.target.value)}
                  placeholder="Contoh: Perbaikan ejaan nama / alamat pemohon"
                  className="w-full px-3.5 py-2 rounded-xl border border-accent-border text-sm"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              {(!editingLetter || editingLetter.status === 'draft') && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('draft')}
                  className="px-5 py-2.5 rounded-xl border border-accent text-accent hover:bg-accent-soft font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  Simpan sebagai Draft
                </button>
              )}

              {editingLetter?.status === 'diterbitkan' ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('update')}
                  className="px-6 py-2.5 rounded-xl bg-accent text-white font-bold text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Revisi Surat'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('publish')}
                  className="px-6 py-2.5 rounded-xl bg-accent text-white font-bold text-sm shadow-md transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px]">verified</span>
                  <span>{saving ? 'Memproses...' : 'Terbitkan Surat & Beri Nomor'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Miniature A4 Preview Column - Centered & Fit (No Horizontal Scroll) */}
        <div className="xl:col-span-6" ref={previewWrapRef}>
          <div className="sticky top-20 bg-accent-soft-strong rounded-2xl p-4 border border-accent-border">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-accent uppercase tracking-wider">
                Live Preview Dokumen A4
              </span>
              <button
                onClick={() => setPreviewOpen(true)}
                className="text-xs font-bold text-accent hover:underline cursor-pointer"
              >
                Perbesar / Unduh / Cetak
              </button>
            </div>

            <div className="rounded-xl border border-accent-border bg-neutral-200 p-3 overflow-y-auto overflow-x-hidden max-h-[calc(100vh-14rem)] flex justify-center">
              <div
                style={{
                  width: `${Math.round(794 * previewScale)}px`,
                  height: `${Math.ceil(1123 * previewScale)}px`
                }}
                className="relative shrink-0"
              >
                <div
                  style={{
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                    width: '794px'
                  }}
                >
                  <LetterDocument
                    settings={settings}
                    title={activeTemplate?.title || 'SURAT KETERANGAN'}
                    letterNumber={editingLetter?.letter_number || 'DRAFT / BELUM DITERBITKAN'}
                    dateStr={previewDateStr}
                    bodyHtml={liveRenderedHtml}
                    signatureMode={signatureMode}
                    styleConfig={activeTemplate?.style_config || {}}
                    status={editingLetter?.status || 'draft'}
                    templateCode={activeTemplate?.code || ''}
                    applicantName={citizen.nama || ''}
                    applicantSignature={extraData.ttd_pengusul || ''}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Pop-up Modal with Batik Ornament */}
      <Modal
        open={!!successPopup}
        onClose={() => setSuccessPopup(null)}
        title="Konfirmasi Penyimpanan Surat"
        maxWidth="max-w-md"
      >
        {successPopup && (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl bg-accent-gradient text-white p-5 text-center">
              <BatikPattern id="success-batik" type={batikPattern} opacity={0.22} color="var(--accent-contrast)" colorful secondaryColor="var(--accent-soft-strong)" className="absolute inset-0" />
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mb-2">
                  <span className="material-symbols-outlined text-[28px] text-white">check_circle</span>
                </div>
                <h3 className="text-lg font-extrabold">{successPopup.title}</h3>
                <p className="text-xs text-accent-on-muted mt-1 font-mono-code">{successPopup.message}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={() => {
                  setSuccessPopup(null);
                  setPreviewOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-accent text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">visibility</span>
                <span>Preview & Unduh</span>
              </button>
              <button
                onClick={() => {
                  setSuccessPopup(null);
                  onNavigate('riwayat-surat');
                }}
                className="px-4 py-2.5 rounded-xl bg-accent-soft text-accent border border-accent-border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">history_edu</span>
                <span>Riwayat Surat</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Full A4 Preview & Print/PDF/PNG Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Preview Dokumen A4 - ${activeTemplate?.name || ''}`}
        maxWidth="max-w-5xl"
        printable
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-accent-border no-print">
            <div className="text-xs text-accent-muted">
              Status:{' '}
              <strong className="uppercase text-accent">{editingLetter?.status || 'Pratinjau'}</strong>
              {editingLetter?.letter_number && (
                <span className="ml-2 font-mono-code font-bold text-[#302820]">
                  • No: {editingLetter.letter_number}
                </span>
              )}
            </div>
            <div className="export-actions-bar">
              <button
                disabled={exporting}
                onClick={() => setDownloadConfirm({ type: 'pdf', label: 'PDF (A4)' })}
                className="px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[15px]">picture_as_pdf</span>
                <span>{exporting ? 'Proses...' : 'PDF (A4)'}</span>
              </button>
              <div className="inline-flex items-center gap-1 rounded-xl border border-accent-border bg-accent-subtle px-1.5 py-0.5 shrink-0">
                <select
                  value={scanFilter}
                  onChange={(e) => {
                    setScanFilter(e.target.value);
                    setScanPreviewActive(true);
                  }}
                  aria-label="Filter hasil scan"
                  className="rounded-lg border border-accent-border bg-white px-2 py-1 text-xs font-semibold text-[#302820] focus:outline-none focus:border-accent cursor-pointer"
                >
                  {SCAN_FILTERS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setScanPreviewActive((v) => !v)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    scanPreviewActive
                      ? 'bg-amber-600 text-white'
                      : 'bg-white text-accent border border-accent-border hover:bg-accent-soft'
                  }`}
                  title="Lihat pratinjau efek scan pada dokumen"
                >
                  {scanPreviewActive ? 'Scan: ON' : 'Preview'}
                </button>
                <button
                  disabled={exporting}
                  onClick={() => setDownloadConfirm({ type: 'scan', label: `PDF Scan (${SCAN_FILTERS.find((f) => f.value === scanFilter)?.label || scanFilter})` })}
                  className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-900 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[15px]">document_scanner</span>
                  <span>{exporting ? 'Proses...' : 'Scan'}</span>
                </button>
              </div>
              <button
                disabled={exporting}
                onClick={() => setDownloadConfirm({ type: 'png', label: 'Gambar PNG' })}
                className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[15px]">image</span>
                <span>PNG</span>
              </button>
              <button
                disabled={exporting}
                onClick={() => setDownloadConfirm({ type: 'word', label: 'Dokumen Word (.doc)' })}
                className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-60"
                title="Unduh dan buka di Microsoft Word untuk diedit manual"
              >
                <span className="material-symbols-outlined text-[15px]">description</span>
                <span>Edit Word</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl bg-accent-soft border border-accent-border text-accent hover:bg-accent-soft-strong text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">print</span>
                <span>Cetak</span>
              </button>
            </div>
          </div>

          <div className="overflow-auto bg-neutral-200 p-4 rounded-xl print-only-container">
            <div style={{ filter: scanPreviewActive ? (SCAN_FILTER_CSS[scanFilter] || 'none') : 'none' }}>
              <LetterDocument
                ref={docRef}
                settings={settings}
                title={activeTemplate?.title || 'SURAT KETERANGAN'}
                letterNumber={editingLetter?.letter_number || 'DRAFT / BELUM DITERBITKAN'}
                dateStr={previewDateStr}
                bodyHtml={liveRenderedHtml}
                signatureMode={signatureMode}
                styleConfig={activeTemplate?.style_config || {}}
                status={editingLetter?.status || 'draft'}
                templateCode={activeTemplate?.code || ''}
                applicantName={citizen.nama || ''}
                applicantSignature={extraData.ttd_pengusul || ''}
              />
            </div>
          </div>
        </div>
      </Modal>
      <ConfirmDialog
        open={!!downloadConfirm}
        onClose={() => setDownloadConfirm(null)}
        onConfirm={() => {
          const t = downloadConfirm?.type;
          setDownloadConfirm(null);
          if (t === 'pdf') handleDownloadPdf();
          else if (t === 'scan') handleDownloadScanPdf();
          else if (t === 'png') handleDownloadPng();
          else if (t === 'word') handleDownloadWord();
        }}
        title="Konfirmasi Unduh Dokumen"
        description={`Yakin ingin mengunduh file ${downloadConfirm?.label || 'dokumen'} ini?`}
        confirmLabel="Ya, Unduh"
        cancelLabel="Batal"
        loading={exporting}
      />
      <SignaturePadModal
        open={pengusulPadOpen}
        onClose={() => setPengusulPadOpen(false)}
        onSave={(_, dataUrl) => {
          setExtraData((prev) => ({ ...prev, ttd_pengusul: dataUrl }));
          setPengusulPadOpen(false);
        }}
        title="Buat Tanda Tangan Yang Mengusulkan"
      />
    </div>
  );
}
