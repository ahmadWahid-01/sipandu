const test = require('node:test');
const assert = require('node:assert/strict');
const {
  appendAutoKeteranganRow,
  extractAutoKeterangan,
  formatNik,
  getDefaultKeterangan,
  moveKeperluanToRows,
  removeAutoKeteranganParagraph,
  resolveKeteranganValue,
  stripRegionPrefix
} = require('./letterFields');

test('keperluan and one manually entered keterangan appear in the identity table', () => {
  const body = `
    <table class="identitas-table">
      <tr><td>Nama Lengkap</td><td>{{nama}}</td></tr>
      <tr><td>NIK</td><td>{{nik}}</td></tr>
      <tr><td>Keperluan</td><td>{{tujuan_surat}}</td></tr>
      <tr><td>Keterangan</td><td>{{keterangan}}</td></tr>
      {{optional_rows}}
    </table>
    <p>Berdasarkan data kependudukan, {{nama}} berstatus <strong>BELUM PERNAH MENIKAH</strong>.</p>
    <p>Demikian surat ini dibuat.</p>`;
  const vars = {
    nama: 'Budi Santoso',
    nik: '35.2318.120590.0001',
    tujuan_surat: 'Persyaratan sekolah',
    keterangan: 'Keterangan manual pemohon'
  };

  const normalized = moveKeperluanToRows(body, {
    tujuan_surat: 'Persyaratan sekolah',
    keterangan: 'Keterangan manual pemohon'
  });
  const rendered = appendAutoKeteranganRow(
    normalized.html
      .replace('{{optional_rows}}', normalized.rows.join('\n'))
      .replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => vars[key] || '-'),
    vars.keterangan
  );

  assert.equal(normalized.rows.length, 0);
  assert.doesNotMatch(normalized.html, /{{keterangan}}/);
  assert.match(rendered, /<td[^>]*>Keperluan<\/td>/);
  assert.equal((rendered.match(/<td[^>]*>Keterangan<\/td>/g) || []).length, 1);
  assert.match(
    rendered,
    /<td style="width:190px; padding:3px 0; vertical-align:top;">Keterangan<\/td><td style="width:16px; vertical-align:top;">:<\/td>/
  );
  assert.match(rendered, /Keterangan manual pemohon/);
  assert.match(rendered, /Berdasarkan data kependudukan, Budi Santoso berstatus <strong>BELUM PERNAH MENIKAH<\/strong>\./);
});

test('replaces duplicate existing keterangan rows with a single row', () => {
  const body = `
    <table>
      <tr><td>Nama</td><td>{{nama}}</td></tr>
      <tr><td>NIK</td><td>{{nik}}</td></tr>
      <tr><td>Keterangan</td><td>Older value</td></tr>
      <tr><td>Keterangan tambahan</td><td>Older value</td></tr>
    </table>`;

  const rendered = appendAutoKeteranganRow(body, 'Sesuai data pemohon');

  assert.equal((rendered.match(/<td[^>]*>Keterangan<\/td>/g) || []).length, 1);
  assert.doesNotMatch(rendered, /Older value/);
  assert.match(rendered, /Sesuai data pemohon/);
});

test('uses the first description paragraph as an editable default and removes it from the body', () => {
  const phrase =
    'Berdasarkan data kependudukan dan pengakuan yang bersangkutan serta keterangan Ketua RT/RW setempat, orang tersebut di atas sampai dengan dikeluarkannya surat ini berstatus BELUM PERNAH MENIKAH.';
  const body = `
    <table>
      <tr><td>Nama</td><td>{{nama}}</td></tr>
      <tr><td>NIK</td><td>{{nik}}</td></tr>
    </table>
    <p>Berdasarkan data kependudukan dan pengakuan yang bersangkutan serta keterangan Ketua RT/RW setempat, orang tersebut di atas sampai dengan dikeluarkannya surat ini berstatus <strong>BELUM PERNAH MENIKAH</strong>.</p>
    <p>Demikian surat ini dibuat.</p>`;
  const vars = { nama: 'Budi', nik: '123' };
  const defaultValue = extractAutoKeterangan(body, vars);
  const bodyWithoutDefault = removeAutoKeteranganParagraph(body, vars);

  assert.equal(defaultValue, phrase);
  assert.doesNotMatch(bodyWithoutDefault, /Berdasarkan data kependudukan/);
  assert.match(bodyWithoutDefault, /Demikian surat ini dibuat/);
  assert.equal(resolveKeteranganValue({}, defaultValue), phrase);
  assert.equal(resolveKeteranganValue({ keterangan: 'Catatan yang diedit' }, defaultValue), 'Catatan yang diedit');
  assert.equal(resolveKeteranganValue({ keterangan: '' }, defaultValue), '');
});

test('uses the configured default when a template has no citizen-description paragraph', () => {
  const defaultValue = 'Keterangan bawaan yang dapat disunting.';
  const html = '<p>Kepada Yth. Warga Desa Ngimbang</p>';
  const rendered = appendAutoKeteranganRow(html, getDefaultKeterangan(html, {}, [
    { name: 'keterangan', default_value: defaultValue }
  ]));

  assert.match(rendered, /<strong>Keterangan:<\/strong>/);
  assert.match(rendered, /Keterangan bawaan yang dapat disunting\./);
});

test('moves a paragraph keperluan into an optional row and removes empty note fields', () => {
  const body = `
    <table class="identitas-table">
      <tr><td>Nama</td><td>{{nama}}</td></tr>
      {{optional_rows}}
    </table>
    <p>Surat dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
    <p>Keterangan tambahan: {{keterangan_tambahan}}</p>`;

  const normalized = moveKeperluanToRows(body, {
    keperluan: 'Beasiswa & KIP',
    keterangan_tambahan: 'Manual note is no longer used'
  });

  assert.equal(normalized.rows.length, 1);
  assert.match(normalized.rows[0], /Keperluan/);
  assert.match(normalized.rows[0], /Beasiswa &amp; KIP/);
  assert.doesNotMatch(normalized.html, /Surat dibuat untuk keperluan/);
  assert.doesNotMatch(normalized.html, /Keterangan tambahan/);
  assert.doesNotMatch(normalized.html, /{{keterangan_tambahan}}/);
});

test('formats only 16-digit NIK values for display', () => {
  assert.equal(formatNik('3523181205900001'), '35.2318.120590.0001');
  assert.equal(formatNik('352318120590001'), '352318120590001');
  assert.equal(formatNik(''), '');
});

test('removes administrative prefixes from region values', () => {
  assert.equal(stripRegionPrefix('Kabupaten Tuban'), 'Tuban');
  assert.equal(stripRegionPrefix('Kota Surabaya'), 'Surabaya');
  assert.equal(stripRegionPrefix('Kec. Palang'), 'Palang');
  assert.equal(stripRegionPrefix('Desa Ngimbang'), 'Ngimbang');
  assert.equal(stripRegionPrefix('Jawa Timur'), 'Jawa Timur');
});
