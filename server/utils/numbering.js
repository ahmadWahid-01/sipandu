const { getEffectiveLetterDate } = require('./date');

function formatLetterNumber(pattern, seqNum, klasifikasiKode, year, monthRoman) {
  const nomor = String(seqNum);
  const nomor3 = String(seqNum).padStart(3, '0');
  const nomor4 = String(seqNum).padStart(4, '0');

  return pattern
    .replace(/\{klasifikasi\}/g, klasifikasiKode || '470')
    .replace(/\{nomor_3\}/g, nomor3)
    .replace(/\{nomor_4\}/g, nomor4)
    .replace(/\{nomor\}/g, nomor)
    .replace(/\{bulan_romawi\}/g, monthRoman || 'I')
    .replace(/\{tahun\}/g, String(year));
}

function previewNextLetterNumber(db, klasifikasiKode = '470') {
  const seq = db.prepare('SELECT current_number, admin_year, format_pattern FROM letter_sequences WHERE id = 1').get();
  const nextNum = (seq?.current_number || 0) + 1;
  const dateInfo = getEffectiveLetterDate(db);
  const year = seq?.admin_year || dateInfo.year;
  const pattern = seq?.format_pattern || '{klasifikasi}/{nomor_3}/414.303.01/{tahun}';
  return {
    nextSequence: nextNum,
    lastSequence: seq?.current_number || 0,
    formatted: formatLetterNumber(pattern, nextNum, klasifikasiKode, year, dateInfo.monthRoman),
    pattern,
    adminYear: year
  };
}

module.exports = {
  formatLetterNumber,
  previewNextLetterNumber
};
