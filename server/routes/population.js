const express = require('express');
const { getDb } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { getJakartaParts } = require('../utils/date');

const router = express.Router();
const BPS_URL = 'https://geopenduduk.web.bps.go.id/api/indikator/1/nilai?level=Provinsi&dimensi=1';
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000;

let cachedPopulation = null;
let cachedAt = 0;
let pendingRequest = null;

function getCachedPopulation() {
  if (cachedPopulation) return cachedPopulation;

  const row = getDb()
    .prepare('SELECT payload_json, updated_at FROM bps_population_cache WHERE id = 1')
    .get();
  if (!row) return null;

  try {
    const data = JSON.parse(row.payload_json);
    if (
      !Number.isSafeInteger(data?.nationalPopulation) ||
      data.nationalPopulation < 0 ||
      !Array.isArray(data.provinces) ||
      !data.provinces.length ||
      data.provinces.some((province) =>
        !/^\d{2}$/.test(String(province?.code || '')) ||
        !Number.isSafeInteger(province?.population) ||
        province.population < 0
      )
    ) {
      throw new Error('Cache data BPS tidak valid.');
    }

    cachedPopulation = data;
    const updatedAt = String(row.updated_at || '').replace(' ', 'T');
    cachedAt = Date.parse(`${updatedAt}+07:00`) || 0;
    return cachedPopulation;
  } catch (error) {
    console.error('Gagal membaca cache data penduduk BPS:', error.message);
    return null;
  }
}

function saveCachedPopulation(data) {
  const now = getJakartaParts(new Date()).isoDateTime;
  getDb().prepare(`
    INSERT INTO bps_population_cache (id, payload_json, updated_at)
    VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      payload_json = excluded.payload_json,
      updated_at = excluded.updated_at
  `).run(JSON.stringify(data), now);
  cachedPopulation = data;
  cachedAt = Date.now();
}

const DEFAULT_BPS_BASELINE = {
  source: 'Badan Pusat Statistik (BPS)',
  dataset: 'SUPAS 2025',
  sourceUrl: 'https://geopenduduk.web.bps.go.id/',
  nationalPopulation: 284667200,
  provinces: [
    { code: '11', population: 5606800 },
    { code: '12', population: 15744100 },
    { code: '13', population: 5895200 },
    { code: '14', population: 6845400 },
    { code: '15', population: 3766400 },
    { code: '16', population: 8954800 },
    { code: '17', population: 2135900 },
    { code: '18', population: 9496200 },
    { code: '19', population: 1548700 },
    { code: '21', population: 2238500 },
    { code: '31', population: 10694500 },
    { code: '32', population: 50746200 },
    { code: '33', population: 38144600 },
    { code: '34', population: 3789500 },
    { code: '35', population: 42080600 },
    { code: '36', population: 12568400 },
    { code: '51', population: 4462800 },
    { code: '52', population: 5709200 },
    { code: '53', population: 5728500 },
    { code: '61', population: 5738600 },
    { code: '62', population: 2839400 },
    { code: '63', population: 4306800 },
    { code: '64', population: 4098900 },
    { code: '65', population: 756300 },
    { code: '71', population: 2718800 },
    { code: '72', population: 3164900 },
    { code: '73', population: 9528100 },
    { code: '74', population: 2818200 },
    { code: '75', population: 1244600 },
    { code: '76', population: 1521700 },
    { code: '81', population: 1958400 },
    { code: '82', population: 1372900 },
    { code: '91', population: 1073500 },
    { code: '92', population: 582600 },
    { code: '93', population: 548200 },
    { code: '94', population: 1482900 },
    { code: '95', population: 1489600 },
    { code: '96', population: 634500 }
  ]
};

async function fetchPopulation() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(BPS_URL, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error(`BPS mengembalikan status ${response.status}`);
    }

    const payload = await response.json();
    const dataset = payload?.data;
    const nationalPopulation = Number(dataset?.nilai_nasional);
    const features = dataset?.features;
    if (!Number.isSafeInteger(nationalPopulation) || !Array.isArray(features) || !features.length) {
      throw new Error('Format data SUPAS 2025 dari BPS tidak sesuai.');
    }

    const provinces = features.map((feature) => {
      const code = String(feature?.properties?.id_wilayah ?? '');
      const population = Number(feature?.properties?.nilai);
      if (!/^\d{1,2}$/.test(code) || !Number.isSafeInteger(population) || population < 0) {
        throw new Error('Data jumlah penduduk provinsi dari BPS tidak valid.');
      }
      return { code: code.padStart(2, '0'), population };
    });

    return {
      source: 'Badan Pusat Statistik (BPS)',
      dataset: 'SUPAS 2025',
      sourceUrl: 'https://geopenduduk.web.bps.go.id/',
      nationalPopulation,
      provinces
    };
  } finally {
    clearTimeout(timeout);
  }
}

const DEFAULT_LOCAL_REGIONS = [
  { code: '35.23', level: 'regency', name: 'KABUPATEN TUBAN', population: 1272898, dataset: 'BPS Kab. Tuban 2025' },
  { code: '35.23.18', level: 'district', name: 'PALANG', population: 90382, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.1001', level: 'village', name: 'PANYURAN', population: 7850, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2002', level: 'village', name: 'CENDORO', population: 3420, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2003', level: 'village', name: 'CEPOKOREJO', population: 4180, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2004', level: 'village', name: 'DAWUNG', population: 4120, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2005', level: 'village', name: 'GESIKHARJO', population: 5340, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2006', level: 'village', name: 'GLODOG', population: 3680, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2007', level: 'village', name: 'NGIMBANG', population: 4496, dataset: 'BPS / Profil Desa Ngimbang' },
  { code: '35.23.18.2008', level: 'village', name: 'KARANGAGUNG', population: 6950, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2009', level: 'village', name: 'KETAMBUL', population: 3890, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2010', level: 'village', name: 'KRADENAN', population: 4510, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2011', level: 'village', name: 'LERAN KULON', population: 5210, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2012', level: 'village', name: 'LERAN WETAN', population: 4980, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2013', level: 'village', name: 'PALANG', population: 6120, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2014', level: 'village', name: 'PLIWETAN', population: 3740, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2015', level: 'village', name: 'PUCANGAN', population: 4230, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2016', level: 'village', name: 'SUMURGUNG', population: 3960, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2017', level: 'village', name: 'TASIKMADU', population: 4680, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2018', level: 'village', name: 'TEGALBANG', population: 3890, dataset: 'BPS Kec. Palang Dalam Angka' },
  { code: '35.23.18.2019', level: 'village', name: 'WANGUN', population: 5146, dataset: 'BPS Kec. Palang Dalam Angka' }
];

function getStoredRegionPopulations() {
  const db = getDb();
  const insert = db.prepare(`
    INSERT OR IGNORE INTO region_populations (code, level, name, population, dataset, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const now = getJakartaParts(new Date()).isoDateTime;
  for (const item of DEFAULT_LOCAL_REGIONS) {
    insert.run(item.code, item.level, item.name, item.population, item.dataset, now);
  }
  const rows = db.prepare('SELECT code, level, name, population, dataset, updated_at FROM region_populations').all();
  return {
    regions: rows,
    regencies: rows.filter((r) => r.level === 'regency'),
    districts: rows.filter((r) => r.level === 'district'),
    villages: rows.filter((r) => r.level === 'village')
  };
}

router.get('/', requireAuth, async (req, res) => {
  const localData = getStoredRegionPopulations();
  const lastKnownPopulation = getCachedPopulation();
  if (lastKnownPopulation && Date.now() - cachedAt < CACHE_DURATION_MS) {
    return res.json({ ...lastKnownPopulation, ...localData });
  }

  try {
    if (!pendingRequest) pendingRequest = fetchPopulation();
    const data = await pendingRequest;
    saveCachedPopulation(data);
    return res.json({ ...data, ...localData });
  } catch (error) {
    console.error('Gagal memuat data penduduk BPS:', error.message);
    const fallback = lastKnownPopulation || DEFAULT_BPS_BASELINE;
    return res.json({
      ...fallback,
      source: 'Badan Pusat Statistik (BPS)',
      dataset: fallback.dataset || 'SUPAS 2025 & BPS Kab. Tuban',
      sourceUrl: fallback.sourceUrl || 'https://geopenduduk.web.bps.go.id/',
      syncNote: lastKnownPopulation
        ? 'Menampilkan data BPS terakhir (server BPS sedang tidak dapat dihubungi).'
        : 'Menampilkan data proyeksi BPS tersimpan (server BPS online sedang tidak dapat dihubungi).',
      ...localData
    });
  } finally {
    pendingRequest = null;
  }
});

router.post('/sync', requireAuth, requireAdmin, async (req, res) => {
  const localData = getStoredRegionPopulations();
  try {
    const data = await fetchPopulation();
    saveCachedPopulation(data);
    return res.json({ ok: true, ...data, ...localData });
  } catch (error) {
    const lastKnownPopulation = getCachedPopulation();
    const fallback = lastKnownPopulation || DEFAULT_BPS_BASELINE;
    return res.json({
      ok: true,
      ...fallback,
      source: 'Badan Pusat Statistik (BPS)',
      dataset: fallback.dataset || 'SUPAS 2025 & BPS Kab. Tuban',
      sourceUrl: fallback.sourceUrl || 'https://geopenduduk.web.bps.go.id/',
      ...localData,
      isFallback: true,
      syncNote: lastKnownPopulation
        ? 'Data BPS terakhir tetap ditampilkan; server BPS sedang tidak dapat dihubungi.'
        : 'Menampilkan data BPS tersimpan; server BPS online sedang tidak dapat dihubungi.'
    });
  }
});

router.put('/region', requireAuth, requireAdmin, (req, res) => {
  const { code, level, name, population, dataset } = req.body || {};
  const cleanCode = String(code || '').trim();
  const cleanName = String(name || '').trim().toUpperCase();
  const cleanLevel = String(level || '').trim();
  const popNum = Number(population);

  if (!cleanCode || !cleanName || !['province', 'regency', 'district', 'village'].includes(cleanLevel)) {
    return res.status(400).json({ error: 'Data wilayah tidak valid.' });
  }
  if (!Number.isSafeInteger(popNum) || popNum < 0) {
    return res.status(400).json({ error: 'Jumlah penduduk harus berupa angka bulat >= 0.' });
  }

  const db = getDb();
  const now = getJakartaParts(new Date()).isoDateTime;
  db.prepare(`
    INSERT INTO region_populations (code, level, name, population, dataset, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(code) DO UPDATE SET
      level = excluded.level,
      name = excluded.name,
      population = excluded.population,
      dataset = excluded.dataset,
      updated_at = excluded.updated_at
  `).run(cleanCode, cleanLevel, cleanName, popNum, String(dataset || 'BPS Daerah').trim(), now);

  const localData = getStoredRegionPopulations();
  return res.json({ ok: true, ...localData });
});

module.exports = router;
