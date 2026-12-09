const PURPOSE_FIELD_KEYS = ['tujuan_surat', 'keperluan'];
const NOTE_FIELD_KEYS = ['keterangan', 'keterangan_tambahan'];
const COMMON_PURPOSE_KEY = '_common_keperluan';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasPlaceholder(html, key) {
  return new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'i').test(String(html));
}

function getFieldValue(extra, aliases, fallbackKey) {
  const key = aliases.find((candidate) => String(extra?.[candidate] || '').trim());
  return String((key && extra[key]) || extra?.[fallbackKey] || '').trim();
}

function formatNik(value) {
  const nik = String(value || '');
  if (!/^\d{16}$/.test(nik)) return nik;
  return `${nik.slice(0, 2)}.${nik.slice(2, 6)}.${nik.slice(6, 12)}.${nik.slice(12)}`;
}

function stripRegionPrefix(value) {
  return String(value || '')
    .replace(/^(provinsi|kabupaten|kab\.?|kota|kecamatan|kec\.?|desa|kelurahan|kel\.?)\s+/i, '')
    .trim();
}

function ensureOptionalRowsToken(html) {
  if (/\{\{\s*optional_rows\s*\}\}/i.test(html)) return html;
  let inserted = false;
  return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    if (inserted || !/\{\{\s*(?:nama|nik|nomor_kk)\s*\}\}/i.test(table)) return table;
    inserted = true;
    return table.replace(/<\/table>\s*$/i, '{{optional_rows}}\n</table>');
  });
}

function moveKeperluanToRows(html, extra) {
  let templateHtml = String(html);
  const rows = [];
  const key =
    PURPOSE_FIELD_KEYS.find((candidate) => hasPlaceholder(templateHtml, candidate)) ||
    PURPOSE_FIELD_KEYS.find((candidate) => Object.prototype.hasOwnProperty.call(extra || {}, candidate)) ||
    COMMON_PURPOSE_KEY;
  const value = PURPOSE_FIELD_KEYS.includes(key)
    ? String(extra?.[key] || extra?.[COMMON_PURPOSE_KEY] || '').trim()
    : getFieldValue(extra, PURPOSE_FIELD_KEYS, COMMON_PURPOSE_KEY);
  const token = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'i');
  let alreadyInCitizenTable = false;

  templateHtml = templateHtml.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    const isCitizenTable = /\{\{\s*(?:nama|nik|nomor_kk)\s*\}\}/i.test(table);
    return table.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (row) => {
      if (NOTE_FIELD_KEYS.some((noteKey) => hasPlaceholder(row, noteKey))) return '';
      if (!token.test(row)) return row;
      if (isCitizenTable && value) {
        alreadyInCitizenTable = true;
        return row.replace(/(<td\b[^>]*>)[\s\S]*?(<\/td>)/i, '$1Keperluan$2');
      }
      return '';
    });
  });

  templateHtml = templateHtml.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, (paragraph) => {
    if (NOTE_FIELD_KEYS.some((noteKey) => hasPlaceholder(paragraph, noteKey))) return '';
    if (!token.test(paragraph)) return paragraph;
    const otherPlaceholder = paragraph.replace(token, '').match(/\{\{\s*[a-zA-Z0-9_]+\s*\}\}/);
    if (!otherPlaceholder) return '';

    const phrase = new RegExp(
      `(?:\\b(?:untuk|guna|bagi)\\s+)?\\bkeperluan\\s*:?\\s*(?:<[^>]+>\\s*)*\\{\\{\\s*${key}\\s*\\}\\}(?:\\s*</(?:strong|b|em)>)*`,
      'i'
    );
    let cleaned = paragraph.replace(phrase, '');
    if (cleaned === paragraph) cleaned = paragraph.replace(token, '');
    cleaned = cleaned.replace(/\s+([,.])/g, '$1');
    return /<p\b[^>]*>\s*(?:<[^>]+>\s*)*<\/p>/i.test(cleaned) ? '' : cleaned;
  });

  if (!alreadyInCitizenTable && value) {
    rows.push(
      `<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Keperluan</td><td style="width:16px; vertical-align:top;">:</td><td style="vertical-align:top; white-space:pre-line;">${escapeHtml(value)}</td></tr>`
    );
  }
  return { html: ensureOptionalRowsToken(templateHtml), rows };
}

function findAutoKeteranganParagraph(html, vars = {}) {
  const source = String(html || '');
  const identityTable = /<table\b[^>]*>[\s\S]*?\{\{\s*(?:nama|nik|nomor_kk)\s*\}\}[\s\S]*?<\/table>/i.exec(source);
  if (!identityTable) return null;

  const contentStart = identityTable.index + identityTable[0].length;
  const contentAfterIdentity = source.slice(contentStart);
  const paragraphPattern = /<p\b[^>]*>[\s\S]*?<\/p>/gi;
  let match;
  while ((match = paragraphPattern.exec(contentAfterIdentity))) {
    const paragraph = match[0];
    const expanded = paragraph.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) =>
      vars[key] === undefined || vars[key] === null ? '-' : String(vars[key])
    );
    const text = expanded
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim();

    if (!text || /^(demikian|surat (?:keterangan|pengantar) ini dibuat|semoga)\b/i.test(text)) continue;
    if (/keperluan\s*:/i.test(text)) continue;
    return {
      start: contentStart + match.index,
      end: contentStart + match.index + paragraph.length,
      value: text
    };
  }
  return null;
}

function extractAutoKeterangan(html, vars = {}) {
  return findAutoKeteranganParagraph(html, vars)?.value || '';
}

function getDefaultKeterangan(html, vars = {}, extraFields = []) {
  const bodyValue = extractAutoKeterangan(html, vars);
  if (bodyValue) return bodyValue;
  const field = extraFields.find(
    (candidate) => NOTE_FIELD_KEYS.includes(candidate.name) && candidate.default_value
  );
  return String(field?.default_value || '').trim();
}

function removeAutoKeteranganParagraph(html, vars = {}) {
  const source = String(html || '');
  const paragraph = findAutoKeteranganParagraph(source, vars);
  if (!paragraph) return source;
  return source.slice(0, paragraph.start) + source.slice(paragraph.end);
}

function resolveKeteranganValue(extra, defaultValue = '') {
  const key = NOTE_FIELD_KEYS.find((candidate) =>
    Object.prototype.hasOwnProperty.call(extra || {}, candidate)
  );
  return key === undefined
    ? String(defaultValue || '').trim()
    : String(extra[key] || '').trim();
}

function appendAutoKeteranganRow(html, value) {
  const text = String(value || '').trim();
  const row = text
    ? `<tr><td style="width:190px; padding:3px 0; vertical-align:top;">Keterangan</td><td style="width:16px; vertical-align:top;">:</td><td style="vertical-align:top; white-space:pre-line;">${escapeHtml(text)}</td></tr>`
    : '';
  let inserted = false;

  const source = String(html).replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, (paragraph) => {
    const textContent = paragraph.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    return /^keterangan(?:\s+tambahan)?\s*:/i.test(textContent) ? '' : paragraph;
  });
  const output = source.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    const isIdentityTable = /\bNama\b/i.test(table) && /\bNIK\b/i.test(table);
    const cleanTable = table.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (currentRow) => {
      const firstCell = /<td\b[^>]*>([\s\S]*?)<\/td>/i.exec(currentRow);
      const label = firstCell?.[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      return /^keterangan(?:\s+tambahan)?\s*:?$/i.test(label || '') ? '' : currentRow;
    });
    if (!isIdentityTable || inserted || !text) return cleanTable;
    inserted = true;
    return cleanTable.replace(/<\/table>\s*$/i, `${row}\n</table>`);
  });
  if (!inserted && text) {
    const paragraph = `<p style="width:100%; margin:0 0 10px; text-align:left; white-space:normal;"><strong>Keterangan:</strong> ${escapeHtml(text)}</p>`;
    return output.replace(/^(\s*)/, `$1${paragraph}\n`);
  }
  return output;
}

module.exports = {
  PURPOSE_FIELD_KEYS,
  NOTE_FIELD_KEYS,
  COMMON_PURPOSE_KEY,
  hasPlaceholder,
  getFieldValue,
  formatNik,
  stripRegionPrefix,
  moveKeperluanToRows,
  extractAutoKeterangan,
  getDefaultKeterangan,
  removeAutoKeteranganParagraph,
  resolveKeteranganValue,
  appendAutoKeteranganRow
};
