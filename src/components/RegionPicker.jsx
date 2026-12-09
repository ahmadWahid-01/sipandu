import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { findRegionByName, getRegionLabel, getRegionValue, loadRegionData } from '../lib/regionData';

function sortRegions(regions) {
  return [...regions].sort((a, b) => getRegionLabel(a).localeCompare(getRegionLabel(b), 'id'));
}

function SearchableRegionSelect({
  id,
  label,
  value,
  options,
  disabled,
  loading,
  invalid,
  onSelect
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const listId = useId();
  const filteredOptions = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('id');
    return options.filter((region) => !search || getRegionLabel(region).toLocaleLowerCase('id').includes(search));
  }, [options, query]);

  useEffect(() => setQuery(value), [value]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery(value);
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open, value]);

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block text-xs font-semibold text-accent-dark mb-1">{label}</label>
      <div className="relative">
        <input
          type="text"
          id={id}
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={listId}
          autoComplete="off"
          disabled={disabled}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false);
              setQuery(value);
            }
            if (event.key === 'Enter' && filteredOptions.length === 1) {
              event.preventDefault();
              onSelect(filteredOptions[0]);
              setOpen(false);
            }
          }}
          onBlur={() => {
            window.setTimeout(() => {
              setOpen(false);
              setQuery(value);
            }, 120);
          }}
          placeholder={loading ? 'Memuat daftar wilayah...' : `Cari ${label.toLowerCase()}...`}
          className={`w-full px-3.5 py-2 pr-9 rounded-xl border bg-white text-sm focus:outline-none focus:border-accent disabled:opacity-60 ${
            invalid ? 'border-red-500 bg-red-50/40 ring-2 ring-red-200' : 'border-accent-border'
          }`}
        />
        {value && !disabled && (
          <button
            type="button"
            aria-label={`Hapus ${label}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery('');
              onSelect(null);
              setOpen(false);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-accent-muted hover:text-accent"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </div>
      {open && !disabled && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 bg-white border border-accent-border rounded-xl shadow-xl z-40 max-h-56 overflow-y-auto"
        >
          {filteredOptions.length ? filteredOptions.map((region) => (
            <button
              key={region.osm_id}
              type="button"
              role="option"
              aria-selected={getRegionValue(region) === value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onSelect(region);
                setQuery(getRegionValue(region));
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-accent-soft"
            >
              {getRegionLabel(region)}
            </button>
          )) : (
            <div className="px-3 py-2 text-xs text-accent-muted">
              {loading ? 'Memuat daftar wilayah...' : 'Wilayah tidak ditemukan.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function RegionPicker({ values, onChange, fieldIds = {}, invalidField = '' }) {
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [provinceId, setProvinceId] = useState('');
  const [regencyId, setRegencyId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [villageParentId, setVillageParentId] = useState('');
  const [loadingLevel, setLoadingLevel] = useState('');
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const selectedRegency = regencies.find((region) => String(region.osm_id) === regencyId);
  const selectedDistrict = districts.find((region) => String(region.osm_id) === districtId);
  const directVillageParentId =
    selectedRegency && !selectedRegency.children?.districts && selectedRegency.children?.villages
      ? String(selectedRegency.osm_id)
      : '';
  const effectiveVillageParentId = selectedDistrict
    ? String(selectedDistrict.osm_id)
    : directVillageParentId;

  useEffect(() => {
    let active = true;
    setLoadingLevel('provinsi');
    loadRegionData('index/provinces.json')
      .then((data) => {
        if (active) setProvinces(sortRegions(data));
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Daftar provinsi tidak dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoadingLevel('');
      });
    return () => {
      active = false;
    };
  }, [retryCount]);

  useEffect(() => {
    if (!provinces.length) return;
    const province = findRegionByName(provinces, values.provinsi);
    setProvinceId(province ? String(province.osm_id) : '');
  }, [provinces, values.provinsi]);

  useEffect(() => {
    if (!provinceId) {
      setRegencies([]);
      setRegencyId('');
      return undefined;
    }
    let active = true;
    setRegencies([]);
    setLoadingLevel('kabupaten/kota');
    loadRegionData(`index/regencies/${provinceId}.json`)
      .then((data) => {
        if (active) setRegencies(sortRegions(data));
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Daftar kabupaten/kota tidak dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoadingLevel('');
      });
    return () => {
      active = false;
    };
  }, [provinceId, retryCount]);

  useEffect(() => {
    if (!regencies.length) return;
    const regency = findRegionByName(regencies, values.kabupaten || values.kota);
    setRegencyId(regency ? String(regency.osm_id) : '');
  }, [regencies, values.kabupaten, values.kota]);

  useEffect(() => {
    if (!regencyId) {
      setDistricts([]);
      setDistrictId('');
      return undefined;
    }
    const regency = regencies.find((region) => String(region.osm_id) === regencyId);
    if (!regency?.children?.districts) {
      setDistricts([]);
      setDistrictId('');
      return undefined;
    }
    let active = true;
    setDistricts([]);
    setLoadingLevel('kecamatan');
    loadRegionData(`index/districts/${regencyId}.json`)
      .then((data) => {
        if (active) setDistricts(sortRegions(data));
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Daftar kecamatan tidak dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoadingLevel('');
      });
    return () => {
      active = false;
    };
  }, [regencyId, regencies, retryCount]);

  useEffect(() => {
    if (!districts.length) return;
    const district = findRegionByName(districts, values.kecamatan);
    setDistrictId(district ? String(district.osm_id) : '');
  }, [districts, values.kecamatan]);

  useEffect(() => {
    setVillageParentId(effectiveVillageParentId);
  }, [effectiveVillageParentId]);

  useEffect(() => {
    if (!villageParentId) {
      setVillages([]);
      return undefined;
    }
    let active = true;
    setVillages([]);
    setLoadingLevel('desa/kelurahan');
    loadRegionData(`index/villages/${villageParentId}.json`)
      .then((data) => {
        if (active) setVillages(sortRegions(data));
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Daftar desa/kelurahan tidak dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoadingLevel('');
      });
    return () => {
      active = false;
    };
  }, [villageParentId, retryCount]);

  const selectProvince = (region) => {
    setError('');
    setProvinceId(region ? String(region.osm_id) : '');
    setRegencyId('');
    setDistrictId('');
    setVillageParentId('');
    onChange({
      provinsi: region ? getRegionValue(region) : '',
      kabupaten: '',
      kota: '',
      kecamatan: '',
      desa: '',
      kelurahan: ''
    });
  };

  const selectRegency = (region) => {
    setError('');
    setRegencyId(region ? String(region.osm_id) : '');
    setDistrictId('');
    setVillageParentId('');
    const value = region ? getRegionValue(region) : '';
    onChange({ kabupaten: value, kota: value, kecamatan: '', desa: '', kelurahan: '' });
  };

  const selectDistrict = (region) => {
    setError('');
    setDistrictId(region ? String(region.osm_id) : '');
    setVillageParentId(region ? String(region.osm_id) : '');
    onChange({
      kecamatan: region ? getRegionValue(region) : '',
      desa: '',
      kelurahan: ''
    });
  };

  const selectVillage = (region) => {
    setError('');
    const value = region ? getRegionValue(region) : '';
    onChange({ desa: value, kelurahan: value });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SearchableRegionSelect
          id={fieldIds.provinsi || 'extra-provinsi'}
          label="Provinsi"
          value={values.provinsi || ''}
          options={provinces}
          disabled={false}
          loading={loadingLevel === 'provinsi'}
          invalid={invalidField === (fieldIds.provinsi || 'extra-provinsi')}
          onSelect={selectProvince}
        />
        <SearchableRegionSelect
          id={fieldIds.kabupaten || fieldIds.kota || 'extra-kabupaten'}
          label="Kabupaten/Kota"
          value={values.kabupaten || values.kota || ''}
          options={regencies}
          disabled={!provinceId}
          loading={loadingLevel === 'kabupaten/kota'}
          invalid={invalidField === (fieldIds.kabupaten || fieldIds.kota || 'extra-kabupaten')}
          onSelect={selectRegency}
        />
        <SearchableRegionSelect
          id={fieldIds.kecamatan || 'extra-kecamatan'}
          label="Kecamatan"
          value={values.kecamatan || ''}
          options={districts}
          disabled={!regencyId || !districts.length}
          loading={loadingLevel === 'kecamatan'}
          invalid={invalidField === (fieldIds.kecamatan || 'extra-kecamatan')}
          onSelect={selectDistrict}
        />
        <SearchableRegionSelect
          id={fieldIds.desa || fieldIds.kelurahan || 'extra-desa'}
          label="Desa/Kelurahan"
          value={values.desa || values.kelurahan || ''}
          options={villages}
          disabled={!villageParentId}
          loading={loadingLevel === 'desa/kelurahan'}
          invalid={invalidField === (fieldIds.desa || fieldIds.kelurahan || 'extra-desa')}
          onSelect={selectVillage}
        />
      </div>
      {error && (
        <div role="alert" className="flex items-center gap-2 text-xs text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setError('');
              setRetryCount((count) => count + 1);
            }}
            className="font-bold underline"
          >
            Coba lagi
          </button>
        </div>
      )}
    </div>
  );
}
