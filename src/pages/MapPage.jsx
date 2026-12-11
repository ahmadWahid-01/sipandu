import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiFetch } from '../lib/api';

const DATA_BASE = 'https://rubichandrap.github.io/territory-of-indonesia/v2';
const dataCache = new Map();

async function loadMapData(path) {
  if (!dataCache.has(path)) {
    const request = fetch(`${DATA_BASE}/${path}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Data peta gagal dimuat (${response.status}). Silakan coba lagi.`);
        }
        return response.json();
      })
      .catch((error) => {
        dataCache.delete(path);
        throw error;
      });
    dataCache.set(path, request);
  }
  return dataCache.get(path);
}

function getRegionName(region) {
  const name = region?.official_name || region?.name || 'Wilayah';
  if (region?.level !== 'regency' || /^(kabupaten|kota)\s/i.test(name)) return name;
  return `${region.kind === 'kota' ? 'Kota' : 'Kabupaten'} ${name}`;
}

function getRegionColor(id, colors) {
  const mappedColor = colors?.get(String(id));
  if (mappedColor) return mappedColor;
  const numericId = Number(id) || 0;
  const hue = (numericId * 137.508) % 360;
  return `hsl(${hue} 54% 76%)`;
}

function getLevelLabel(level) {
  return {
    province: 'Provinsi',
    regency: 'Kabupaten / Kota',
    district: 'Kecamatan',
    village: 'Desa / Kelurahan'
  }[level] || 'Wilayah';
}

function formatPopulation(value) {
  return Number(value).toLocaleString('id-ID');
}

async function loadChildren(region) {
  const children = region.children || {};
  const requests = [];
  if (children.districts) {
    requests.push(loadMapData(`index/districts/${region.osm_id}.json`));
  }
  if (children.villages) {
    requests.push(loadMapData(`index/villages/${region.osm_id}.json`));
  }
  const groups = await Promise.all(requests);
  return groups
    .flat()
    .sort((a, b) => getRegionName(a).localeCompare(getRegionName(b), 'id'));
}

export function MapPage() {
  const [path, setPath] = useState([]);
  const [regions, setRegions] = useState([]);
  const [mapData, setMapData] = useState(null);
  const [manifest, setManifest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [populationData, setPopulationData] = useState(null);
  const [populationLoading, setPopulationLoading] = useState(true);
  const [populationError, setPopulationError] = useState('');
  const [populationRetry, setPopulationRetry] = useState(0);
  const [syncingBps, setSyncingBps] = useState(false);
  const [rollingPop, setRollingPop] = useState(null);
  const [syncNotice, setSyncNotice] = useState('');
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  const nextLevel = useMemo(() => {
    if (path.length === 0) return 'province';
    const selected = path[path.length - 1];
    if (selected.level === 'province') return 'regency';
    if (selected.level === 'regency') {
      return regions.find((region) => region.level === 'district')?.level ||
        regions.find((region) => region.level === 'village')?.level ||
        'district';
    }
    if (selected.level === 'district') return 'village';
    return null;
  }, [path, regions]);

  const loadPath = useCallback(async (nextPath) => {
    setLoading(true);
    setError('');
    try {
      if (nextPath.length === 0) {
        const [provinceList, provinceGeoJson, nextManifest] = await Promise.all([
          loadMapData('index/provinces.json'),
          loadMapData('simplified/provinces.geojson'),
          loadMapData('manifest.json')
        ]);
        setPath([]);
        setRegions(provinceList);
        setMapData(provinceGeoJson);
        setManifest(nextManifest);
      } else {
        const selected = nextPath[nextPath.length - 1];
        let nextRegions = [];

        if (selected.level === 'province') {
          const [regencies, regencyGeoJson] = await Promise.all([
            loadMapData(`index/regencies/${selected.osm_id}.json`),
            loadMapData(`simplified/regencies/${selected.osm_id}.geojson`)
          ]);
          nextRegions = regencies;
          setMapData(regencyGeoJson);
        } else if (selected.level === 'regency') {
          nextRegions = await loadChildren(selected);
          if (selected.children?.districts) {
            setMapData(await loadMapData(`simplified/districts/${selected.osm_id}.geojson`));
          } else if (selected.children?.villages) {
            setMapData(await loadMapData(`simplified/villages/${selected.osm_id}.geojson`));
          }
        } else if (selected.level === 'district') {
          nextRegions = await loadChildren(selected);
          if (selected.children?.villages) {
            setMapData(await loadMapData(`simplified/villages/${selected.osm_id}.geojson`));
          }
        } else if (selected.level === 'village') {
          const [siblingVillages, villageGeoJson] = await Promise.all([
            loadMapData(`index/villages/${selected.parent_id}.json`),
            loadMapData(`simplified/villages/${selected.parent_id}.geojson`)
          ]);
          nextRegions = siblingVillages
            .slice()
            .sort((a, b) => getRegionName(a).localeCompare(getRegionName(b), 'id'));
          setMapData(villageGeoJson);
        }

        setPath(nextPath);
        setRegions(nextRegions);
      }
    } catch (loadError) {
      setError(loadError.message || 'Data wilayah tidak dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPath([]);
  }, [loadPath]);

  useEffect(() => {
    let active = true;
    setPopulationLoading(true);
    setPopulationError('');
    apiFetch('/api/population')
      .then((data) => {
        if (active) setPopulationData(data);
      })
      .catch((fetchError) => {
        if (active) setPopulationError(fetchError.message || 'Data penduduk BPS tidak dapat dimuat.');
      })
      .finally(() => {
        if (active) setPopulationLoading(false);
      });

    return () => {
      active = false;
    };
  }, [populationRetry]);

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return undefined;
    const map = L.map(mapElementRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: false
    }).setView([-2.5, 118], 4);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  const handleSelectRegion = useCallback((region) => {
    const last = path[path.length - 1];
    if (last && last.level === region.level) {
      loadPath([...path.slice(0, -1), region]);
      return;
    }
    loadPath([...path, region]);
  }, [loadPath, path]);

  const regionColors = useMemo(() => new Map(
    regions.map((region, index) => [
      String(region.osm_id),
      `hsl(${(index * 360) / Math.max(regions.length, 1)} 54% 76%)`
    ])
  ), [regions]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapData?.features) return undefined;
    if (layerRef.current) {
      layerRef.current.remove();
    }

    const clickableById = new Map(
      regions
        .filter((region) => region.level === mapData.features[0]?.properties?.level)
        .map((region) => [String(region.osm_id), region])
    );
    const mapFeatureLevel = mapData.features[0]?.properties?.level;
    const selectedId = path[path.length - 1]?.level === mapFeatureLevel
      ? String(path[path.length - 1].osm_id)
      : null;
    const geoLayer = L.geoJSON(mapData, {
      style: (feature) => {
        const id = String(feature.properties?.osm_id || feature.id || '');
        const selected = selectedId === id;
        return {
          color: selected ? 'var(--accent)' : '#ffffff',
          weight: selected ? 3 : 1.25,
          opacity: 1,
          fillColor: getRegionColor(id, regionColors),
          fillOpacity: 0.82
        };
      },
      onEachFeature: (feature, layer) => {
        const properties = feature.properties || {};
        const id = String(properties.osm_id || feature.id || '');
        const region = clickableById.get(id);
        const displayName = region ? getRegionName(region) : properties.name;
        if (displayName) {
          const label = document.createElement('span');
          label.textContent = displayName;
          layer.bindTooltip(label, { sticky: true });
        }
        if (region) {
          layer.on({
            click: () => handleSelectRegion(region),
            mouseover: (event) => event.target.setStyle({ weight: 3, fillOpacity: 0.98 }),
            mouseout: (event) => geoLayer.resetStyle(event.target)
          });
        }
      }
    }).addTo(map);

    layerRef.current = geoLayer;
    if (geoLayer.getLayers().length) {
      const selectedLayer = selectedId
        ? geoLayer.getLayers().find((layer) => {
          const featureId = layer.feature?.properties?.osm_id || layer.feature?.id;
          return String(featureId) === selectedId;
        })
        : null;
      map.invalidateSize({ pan: false });
      map.fitBounds(selectedLayer?.getBounds?.() || geoLayer.getBounds(), { padding: [4, 4] });
      if (path.length <= 1) {
        const zoomAdjustment = path.length === 0 ? 0.35 : 0.55;
        map.setZoom(Math.min(map.getZoom() + zoomAdjustment, map.getMaxZoom()), { animate: false });
      }
    }
    const resizeTimer = window.setTimeout(() => map.invalidateSize({ pan: false }), 0);

    return () => {
      window.clearTimeout(resizeTimer);
      geoLayer.remove();
      if (layerRef.current === geoLayer) layerRef.current = null;
    };
  }, [handleSelectRegion, mapData, path, regionColors, regions]);

  const selectedRegion = path[path.length - 1] || null;
  const populationByProvince = useMemo(() => new Map(
    (populationData?.provinces || []).map((province) => [province.code, province.population])
  ), [populationData]);

  const findLocalBpsPopulation = (region, sourceData = populationData) => {
    if (!region) return null;
    const stripPrefix = (v) =>
      String(v || '')
        .trim()
        .toUpperCase()
        .replace(/^(KABUPATEN|KAB\.|KOTA|KECAMATAN|KEC\.|DESA|KELURAHAN|KEL\.)\s+/g, '')
        .trim();
    const code = String(region.code || '').trim();
    const rawName = String(getRegionName(region) || '').trim().toUpperCase();
    const cleanName = stripPrefix(rawName);
    const list = sourceData?.regions || [
      ...(sourceData?.regencies || []),
      ...(sourceData?.districts || []),
      ...(sourceData?.villages || [])
    ];
    return (
      list.find((item) => {
        if (item.code === code) return true;
        if (item.level !== region.level) return false;
        const itemClean = stripPrefix(item.name);
        return cleanName === itemClean || cleanName.includes(itemClean) || itemClean.includes(cleanName);
      }) || null
    );
  };

  const localBpsMatch = selectedRegion ? findLocalBpsPopulation(selectedRegion) : null;
  const selectedPopulation = selectedRegion
    ? localBpsMatch?.population ??
      (selectedRegion.level === 'province'
        ? populationByProvince.get(String(selectedRegion.code || '').split('.')[0].padStart(2, '0'))
        : null)
    : populationData?.nationalPopulation;

  const handleSyncBps = async () => {
    setSyncingBps(true);
    setPopulationError('');
    setSyncNotice('');

    try {
      const data = await apiFetch('/api/population/sync', { method: 'POST' });
      const mergedData = {
        ...populationData,
        ...data,
        nationalPopulation: Number.isSafeInteger(data?.nationalPopulation)
          ? data.nationalPopulation
          : populationData?.nationalPopulation ?? null,
        provinces: data?.provinces?.length
          ? data.provinces
          : populationData?.provinces ?? []
      };
      setPopulationData(mergedData);

      let nextPop = null;
      if (!selectedRegion) {
        nextPop = mergedData.nationalPopulation;
      } else {
        const localMatch = findLocalBpsPopulation(selectedRegion, mergedData);
        if (localMatch) {
          nextPop = localMatch.population;
        } else if (selectedRegion.level === 'province') {
          const provCode = String(selectedRegion.code || '').split('.')[0].padStart(2, '0');
          nextPop = mergedData.provinces.find((p) => p.code === provCode)?.population ?? null;
        }
      }

      const hasPreviousPopulation = Number.isSafeInteger(selectedPopulation);
      const hasNextPopulation = Number.isSafeInteger(nextPop);

      if (hasNextPopulation) {
        const steps = 5;
        const spread = Math.max(10, Math.round(nextPop * 0.015));
        for (let i = 0; i < steps; i++) {
          const jitter = Math.round((Math.random() * 2 - 1) * spread);
          setRollingPop(Math.max(0, nextPop + jitter));
          await new Promise((resolve) => window.setTimeout(resolve, 35));
        }
        setRollingPop(null);
      } else {
        setRollingPop(null);
      }

      if (!hasNextPopulation) {
        setSyncNotice('Data jumlah penduduk BPS untuk wilayah ini belum tersedia.');
      } else if (data.syncNote) {
        setSyncNotice(data.syncNote);
      } else if (hasPreviousPopulation && nextPop === selectedPopulation) {
        setSyncNotice('Data BPS sudah terbaru (tidak ada perubahan).');
      } else {
        setSyncNotice(`Data BPS diperbarui (${formatPopulation(nextPop)} jiwa).`);
      }
      window.setTimeout(() => setSyncNotice(''), 3500);
    } catch (error) {
      setRollingPop(null);
      setSyncNotice(error.message || 'Data penduduk BPS tidak dapat diperbarui.');
    } finally {
      setSyncingBps(false);
    }
  };
  const hasChildEntries = regions.length > 0;
  const displayedRegions = regions;
  const mapFeatureLevel = mapData?.features?.[0]?.properties?.level;
  const listTitle = path.length === 0
    ? 'Daftar provinsi'
    : new Set(displayedRegions.map((region) => region.level)).size > 1
      ? 'Daftar wilayah tersedia'
      : `Daftar ${getLevelLabel(displayedRegions[0]?.level || nextLevel).toLowerCase()}`;

  const selectBreadcrumb = (index) => {
    loadPath(path.slice(0, index + 1));
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold text-[#302820]">Peta Wilayah Indonesia</h1>
        <p className="mt-1 text-sm text-accent-muted">
          Pilih provinsi atau kabupaten/kota pada peta, lalu telusuri wilayah di bawahnya.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2 text-sm" aria-label="Navigasi wilayah">
        <button
          type="button"
          onClick={() => loadPath([])}
          disabled={loading}
          className="font-semibold text-accent hover:underline disabled:opacity-50 cursor-pointer"
        >
          Indonesia
        </button>
        {path.map((region, index) => (
          <React.Fragment key={region.osm_id}>
            <span className="text-accent-muted">/</span>
            <button
              type="button"
              onClick={() => selectBreadcrumb(index)}
              disabled={loading}
              className={`font-semibold cursor-pointer ${
                index === path.length - 1 ? 'text-accent-dark' : 'text-accent hover:underline'
              }`}
            >
              {getRegionName(region)}
            </button>
          </React.Fragment>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
          <button type="button" onClick={() => loadPath(path)} className="ml-2 font-bold underline cursor-pointer">
            Coba lagi
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5">
        <section className="overflow-hidden rounded-2xl border border-accent-border bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-accent-border bg-accent-subtle px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-accent-dark">
                {mapFeatureLevel ? `Peta ${getLevelLabel(mapFeatureLevel).toLowerCase()}` : 'Peta wilayah'}
              </h2>
              <p className="mt-0.5 text-[11px] text-accent-muted">
                {mapData?.features?.length || 0} wilayah pada peta
              </p>
            </div>
            {path.length > 0 && (
              <button
                type="button"
                onClick={() => loadPath([])}
                className="rounded-lg border border-accent-border bg-white px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent-soft cursor-pointer"
              >
                Kembali ke semua provinsi
              </button>
            )}
          </div>
          <div className="relative">
            <div
              ref={mapElementRef}
              className="h-[600px] w-full bg-white md:h-[760px]"
              style={{ backgroundColor: '#fff' }}
            />
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-semibold text-accent-dark">
                Memuat peta wilayah...
              </div>
            )}
            {!loading && !mapData && !error && (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-accent-muted">
                Peta belum tersedia.
              </div>
            )}
          </div>
          <div className="border-t border-accent-border px-4 py-2 text-[11px] text-accent-muted">
            Batas wilayah: <a className="font-semibold underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
            {' · '}Lisensi ODbL 1.0
          </div>
        </section>

        <aside className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-accent-border bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-[#302820]">Informasi wilayah</h2>
            <div className="mt-3 space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-accent-muted">
                  {selectedRegion ? getLevelLabel(selectedRegion.level) : 'Wilayah nasional'}
                </div>
                <div className="mt-1 text-lg font-extrabold text-accent-dark">
                  {selectedRegion ? getRegionName(selectedRegion) : 'Indonesia'}
                </div>
                {selectedRegion?.code && (
                  <div className="mt-1 text-xs text-accent-muted">Kode wilayah: {selectedRegion.code}</div>
                )}
              </div>
              <div className="rounded-xl border border-accent-border bg-accent-subtle p-3">
                <div className="text-xs font-bold text-accent">Jumlah penduduk</div>
                {populationLoading ? (
                  <div className="mt-1 text-sm font-semibold text-accent-dark" role="status">
                    Memuat data {populationData?.dataset || 'SUPAS 2025'}...
                  </div>
                ) : populationError ? (
                  <div className="mt-1 text-sm font-semibold text-red-700" role="alert">
                    {populationError}
                    <button
                      type="button"
                      onClick={() => setPopulationRetry((attempt) => attempt + 1)}
                      className="ml-2 font-bold underline cursor-pointer"
                    >
                      Coba lagi
                    </button>
                  </div>
                ) : Number.isSafeInteger(rollingPop ?? selectedPopulation) ? (
                  <div className={`mt-1 text-xl font-extrabold text-accent-dark transition-all ${rollingPop !== null ? 'opacity-80 scale-[1.02]' : ''}`}>
                    {formatPopulation(rollingPop ?? selectedPopulation)} jiwa
                  </div>
                ) : (
                  <div className="mt-1 text-sm font-semibold text-accent-dark">
                    {selectedRegion?.level === 'province'
                      ? 'Data provinsi ini tidak tersedia pada sumber BPS.'
                      : selectedRegion
                        ? 'Angka untuk tingkat wilayah ini belum tersedia.'
                        : 'Data jumlah penduduk nasional belum tersedia.'}
                  </div>
                )}
                {populationData?.syncNote && Number.isSafeInteger(selectedPopulation) && (
                  <div className="mt-1 text-[11px] text-amber-800" role="status">
                    {populationData.syncNote}
                  </div>
                )}
                <p className="mt-1 text-[11px] leading-relaxed text-accent-muted">
                  {localBpsMatch
                    ? `Sumber: ${localBpsMatch.dataset}.`
                    : selectedRegion && selectedRegion.level !== 'province'
                      ? 'Dataset BPS tingkat kabupaten/kecamatan/desa tersedia untuk Kabupaten Tuban, Kecamatan Palang, dan Desa Ngimbang.'
                      : 'Sumber: BPS, SUPAS 2025.'}
                  {' '}
                  <a
                    className="font-semibold underline"
                    href={populationData?.sourceUrl || 'https://geopenduduk.web.bps.go.id/'}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Lihat sumber
                  </a>
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={syncingBps}
                    onClick={handleSyncBps}
                    className="rounded-lg border border-accent-border bg-white px-2.5 py-1 text-[11px] font-bold text-accent hover:bg-accent-soft cursor-pointer disabled:opacity-60"
                  >
                    {syncingBps ? 'Menyinkronkan...' : 'Perbarui dari BPS'}
                  </button>
                  {syncNotice && (
                    <span className="text-[11px] font-semibold text-accent-muted" role="status">{syncNotice}</span>
                  )}
                </div>
              </div>
              {!selectedRegion && (
                <p className="text-xs leading-relaxed text-accent-muted">
                  Klik salah satu bidang pada peta atau pilih nama provinsi dari daftar untuk melihat rinciannya.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-accent-border bg-white shadow-sm">
            <div className="border-b border-accent-border px-4 py-3">
              <h2 className="text-sm font-bold text-[#302820]">
                {listTitle}
              </h2>
              <p className="mt-1 text-[11px] text-accent-muted">
                {hasChildEntries ? `${displayedRegions.length} wilayah tersedia pada sumber peta` : 'Pilih wilayah untuk menelusuri tingkat berikutnya.'}
              </p>
            </div>
            <div className="max-h-[370px] divide-y divide-accent-border overflow-y-auto">
              {displayedRegions.map((region) => (
                <button
                  type="button"
                  key={region.osm_id}
                  onClick={() => handleSelectRegion(region)}
                  disabled={loading}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent-subtle disabled:opacity-50 cursor-pointer"
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-sm border border-black/10"
                    style={{ backgroundColor: getRegionColor(region.osm_id, regionColors) }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-accent-dark">{getRegionName(region)}</span>
                    <span className="mt-0.5 block text-[10px] text-accent-muted">
                      {region.level === 'province' && populationByProvince.has(String(region.code || '').padStart(2, '0'))
                        ? `Kode ${region.code} · ${formatPopulation(populationByProvince.get(String(region.code).padStart(2, '0')))} jiwa`
                        : region.code ? `Kode ${region.code}` : getLevelLabel(region.level)}
                    </span>
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-accent-muted">chevron_right</span>
                </button>
              ))}
              {!loading && !displayedRegions.length && (
                <div className="p-4 text-xs leading-relaxed text-accent-muted">
                  {selectedRegion?.level === 'village'
                    ? 'Anda sudah berada di tingkat desa/kelurahan.'
                    : 'Data wilayah di bawah tingkat ini belum tersedia pada sumber peta.'}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        <strong>Cakupan data:</strong> Peta mencakup provinsi dan kabupaten/kota. Data kecamatan/desa dari OpenStreetMap
        masih bertahap dan belum lengkap secara nasional. Jumlah penduduk dari BPS SUPAS 2025 tersedia untuk Indonesia
        dan provinsi; dataset ini belum menyediakan angka kabupaten/kota, kecamatan, atau desa.
        {manifest?.source?.osm_timestamp && (
          <span> Pembaruan batas terakhir: {new Date(manifest.source.osm_timestamp).toLocaleDateString('id-ID')}.</span>
        )}
      </div>
    </div>
  );
}
