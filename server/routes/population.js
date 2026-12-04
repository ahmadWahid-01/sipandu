const express = require('express');
const { requireAuth } = require('../middleware/auth');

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

router.get('/', requireAuth, async (req, res) => {
  if (cachedPopulation && Date.now() - cachedAt < CACHE_DURATION_MS) {
    return res.json(cachedPopulation);
  }

  try {
    if (!pendingRequest) pendingRequest = fetchPopulation();
    const data = await pendingRequest;
    cachedPopulation = data;
    cachedAt = Date.now();
    return res.json(data);
  } catch (error) {
    console.error('Gagal memuat data penduduk BPS:', error.message);
    return res.status(502).json({
      error: 'Data penduduk SUPAS 2025 dari BPS tidak dapat dimuat saat ini.'
    });
  } finally {
    pendingRequest = null;
  }
});

module.exports = router;
