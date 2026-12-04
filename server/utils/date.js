const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function getJakartaParts(dateObj = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = formatter.formatToParts(dateObj);
  const map = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  return {
    year: parseInt(map.year, 10),
    month: parseInt(map.month, 10),
    day: parseInt(map.day, 10),
    isoDate: `${map.year}-${map.month}-${map.day}`,
    isoDateTime: `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`
  };
}

function formatTanggalIndonesia(dateInput) {
  if (!dateInput) return '';
  // If YYYY-MM-DD
  const match = String(dateInput).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const y = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const d = parseInt(match[3], 10);
    return `${d} ${BULAN_ID[m - 1] || ''} ${y}`;
  }
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return String(dateInput);
  const p = getJakartaParts(dt);
  return `${p.day} ${BULAN_ID[p.month - 1]} ${p.year}`;
}

function getEffectiveLetterDate(db) {
  const overrideEnabled = db.prepare('SELECT value FROM settings WHERE key = ?').get('date_override_enabled')?.value;
  const overrideValue = db.prepare('SELECT value FROM settings WHERE key = ?').get('date_override_value')?.value;
  const desaShort = db.prepare('SELECT value FROM settings WHERE key = ?').get('desa_short')?.value || 'Ngimbang';

  if (overrideEnabled === 'true' && overrideValue && /^\d{4}-\d{2}-\d{2}$/.test(overrideValue)) {
    const [y, m, d] = overrideValue.split('-').map((n) => parseInt(n, 10));
    return {
      isoDate: overrideValue,
      year: y,
      month: m,
      day: d,
      monthRoman: ROMAWI[m - 1],
      tanggalSurat: `${desaShort}, ${d} ${BULAN_ID[m - 1]} ${y}`,
      tanggalOnly: `${d} ${BULAN_ID[m - 1]} ${y}`
    };
  }

  const p = getJakartaParts(new Date());
  return {
    isoDate: p.isoDate,
    year: p.year,
    month: p.month,
    day: p.day,
    monthRoman: ROMAWI[p.month - 1],
    tanggalSurat: `${desaShort}, ${p.day} ${BULAN_ID[p.month - 1]} ${p.year}`,
    tanggalOnly: `${p.day} ${BULAN_ID[p.month - 1]} ${p.year}`
  };
}

module.exports = {
  BULAN_ID,
  ROMAWI,
  getJakartaParts,
  formatTanggalIndonesia,
  getEffectiveLetterDate
};
