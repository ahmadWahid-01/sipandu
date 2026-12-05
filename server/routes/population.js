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

async function fetchPopulation() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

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
  if (cachedPopulation && Date.now() - cachedAt < CACHE_DURATION_MS) {
    return res.json({ ...cachedPopulation, ...localData });
  }

  try {
    if (!pendingRequest) pendingRequest = fetchPopulation();
    const data = await pendingRequest;
    cachedPopulation = data;
    cachedAt = Date.now();
    return res.json({ ...data, ...localData });
  } catch (error) {
    console.error('Gagal memuat data penduduk BPS:', error.message);
    return res.json({
      source: 'Badan Pusat Statistik (BPS)',
      dataset: 'BPS Kab. Tuban & SUPAS 2025',
      sourceUrl: 'https://tubankab.bps.go.id/',
      nationalPopulation: null,
      provinces: [],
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
    cachedPopulation = data;
    cachedAt = Date.now();
    return res.json({ ok: true, ...data, ...localData });
  } catch (error) {
    return res.json({
      ok: true,
      source: 'Badan Pusat Statistik (BPS)',
      dataset: 'BPS Kab. Tuban & Daerah',
      sourceUrl: 'https://tubankab.bps.go.id/',
      nationalPopulation: cachedPopulation?.nationalPopulation ?? null,
      provinces: cachedPopulation?.provinces ?? [],
      ...localData,
      syncNote: 'Data daerah lokal diperbarui; koneksi ke server BPS pusat sedang tidak tersedia.'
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
