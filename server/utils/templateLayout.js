const OPTIONAL_ROWS_TOKEN = '{{optional_rows}}';

const NATIONALITY_ROW = `  <tr><td style="padding:3px 0; vertical-align:top;">Kewarganegaraan</td><td style="vertical-align:top;">:</td><td>{{kewarganegaraan}}</td></tr>`;

/**
 * Menempatkan data tambahan warga di tabel identitas warga.
 *
 * Sebelumnya sebuah migrasi menambahkan {{optional_rows}} ke </table> pertama.
 * Pada template yang memakai blok Kepala Desa, tabel pertama adalah tabel pejabat
 * sehingga sekolah/orang tua warga tampil di bagian yang salah.
 */
function repairCitizenDataPlacement(html) {
  if (!html) return html;

  // Bersihkan token yang keliru dari tabel Kepala Desa.
  let output = String(html).replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    if (!/\{\{\s*nama_kepala_desa\s*\}\}/i.test(table)) return table;
    return table.replace(/\s*\{\{\s*optional_rows\s*\}\}\s*/gi, '\n');
  });

  let citizenTableRepaired = false;
  output = output.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    // Hanya tabel identitas pemohon/warga yang boleh menerima data tambahan.
    if (citizenTableRepaired || !/\{\{\s*(?:nama|nik|nomor_kk)\s*\}\}/i.test(table)) return table;

    citizenTableRepaired = true;
    let repaired = table.replace(/\s*\{\{\s*optional_rows\s*\}\}\s*/gi, '\n');
    const additions = [
      /\{\{\s*kewarganegaraan\s*\}\}/i.test(repaired) ? '' : NATIONALITY_ROW,
      `  ${OPTIONAL_ROWS_TOKEN}`
    ]
      .filter(Boolean)
      .join('\n');

    // Pada SKTM, baris Keperluan dan Keterangan harus tetap satu kolom dengan
    // Alamat dan berada setelah data warga tambahan.
    if (/\{\{\s*tujuan_surat\s*\}\}/i.test(repaired)) {
      return repaired.replace(/\s*(<tr\b[^>]*>[\s\S]*?\{\{\s*tujuan_surat\s*\}\}[\s\S]*?<\/tr>)/i, `\n${additions}\n$1`);
    }

    return repaired.replace(/\s*<\/table>\s*$/i, `\n${additions}\n</table>`);
  });

  return output;
}

module.exports = { NATIONALITY_ROW, OPTIONAL_ROWS_TOKEN, repairCitizenDataPlacement };
