const REGION_DATA_BASE = 'https://rubichandrap.github.io/territory-of-indonesia/v2';
const regionDataCache = new Map();
const REGION_PREFIX_PATTERN =
  /^(provinsi|kabupaten|kab\.?|kota|kecamatan|kec\.?|desa|kelurahan|kel\.?)\s+/i;

export function loadRegionData(path) {
  if (!regionDataCache.has(path)) {
    const request = fetch(`${REGION_DATA_BASE}/${path}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Data wilayah gagal dimuat (${response.status}). Silakan coba lagi.`);
        }
        return response.json();
      })
      .catch((error) => {
        regionDataCache.delete(path);
        throw error;
      });
    regionDataCache.set(path, request);
  }
  return regionDataCache.get(path);
}

export function getRegionLabel(region) {
  const name = region?.official_name || region?.name || '';
  if (region?.level === 'province') return region.name || name;
  if (region?.level === 'regency' && !/^(kabupaten|kota)\s/i.test(name)) {
    return `${region.kind === 'kota' ? 'Kota' : 'Kabupaten'} ${name}`;
  }
  return name;
}

export function getRegionValue(region) {
  return stripRegionPrefix(getRegionLabel(region));
}

export function stripRegionPrefix(value) {
  return String(value || '').replace(REGION_PREFIX_PATTERN, '').trim();
}

function normalizeRegionName(value) {
  return stripRegionPrefix(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('id');
}

export function findRegionByName(regions, value) {
  const normalizedValue = normalizeRegionName(value);
  if (!normalizedValue) return null;
  return regions.find((region) => normalizeRegionName(getRegionLabel(region)) === normalizedValue) || null;
}
