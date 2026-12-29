import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FiCrosshair, FiExternalLink, FiMapPin, FiSearch } from 'react-icons/fi';

const INDIA_CENTER = [22.9734, 78.6569];
const INDIA_BOUNDS = [
  [6.0, 67.0],
  [37.5, 98.0],
];

const PIN_ICON = L.divIcon({
  className: 'homecare-map-pin',
  html: `
    <div style="width:28px;height:36px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 6px rgba(15,23,42,0.35));">
      <svg viewBox="0 0 24 32" width="28" height="36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.373 0 0 5.373 0 12c0 8.25 12 20 12 20s12-11.75 12-20C24 5.373 18.627 0 12 0z" fill="#059669"/>
        <circle cx="12" cy="11.5" r="4.5" fill="#ffffff"/>
      </svg>
    </div>
  `,
  iconSize: [28, 36],
  iconAnchor: [14, 36],
});

/**
 * Interactive OpenStreetMap (Leaflet) location picker & viewer.
 * Supports clicking/dragging pin, searching places, GPS geolocation, and reverse geocoding.
 */
function LocationMapPicker({
  latitude,
  longitude,
  defaultCity = '',
  onLocationSelect,
  readOnly = false,
  height = '240px',
  popupText = '',
}) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onSelectRef = useRef(onLocationSelect);

  const [searchText, setSearchText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    onSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  const reverseGeocode = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1&accept-language=en`
      );
      if (!res.ok) return {};
      const data = await res.json();
      const addr = data?.address || {};
      const lineParts = [
        addr.house_number,
        addr.road || addr.residential || addr.pedestrian,
        addr.neighbourhood || addr.suburb || addr.quarter,
      ].filter(Boolean);

      return {
        address: lineParts.join(', ') || data?.display_name?.split(',').slice(0, 2).join(', ') || '',
        city: addr.city || addr.town || addr.village || addr.county || addr.state_district || '',
        state: addr.state || '',
        pincode: addr.postcode || '',
      };
    } catch {
      return {};
    }
  };

  useEffect(() => {
    const el = mapElRef.current;
    if (!el) return undefined;

    const hasInitialCoords = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) && latitude !== '' && longitude !== '';
    const startCoords = hasInitialCoords
      ? [Number(latitude), Number(longitude)]
      : INDIA_CENTER;

    const map = L.map(el, {
      center: startCoords,
      zoom: hasInitialCoords ? 15 : 5,
      minZoom: 4,
      maxBounds: INDIA_BOUNDS,
      maxBoundsViscosity: 0.85,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    const updateFromCoords = async (lat, lng, note) => {
      const fixedLat = Number(lat.toFixed(6));
      const fixedLng = Number(lng.toFixed(6));

      if (!markerRef.current) {
        markerRef.current = L.marker([fixedLat, fixedLng], {
          icon: PIN_ICON,
          draggable: !readOnly,
        }).addTo(map);

        if (!readOnly) {
          markerRef.current.on('dragend', () => {
            const pos = markerRef.current.getLatLng();
            updateFromCoords(pos.lat, pos.lng, 'Pin moved — address updated from map.');
          });
        }
      } else {
        markerRef.current.setLatLng([fixedLat, fixedLng]);
      }

      if (readOnly) {
        if (popupText) {
          markerRef.current.bindPopup(popupText).openPopup();
        }
        return;
      }

      setStatusNote('Fetching address for pinned location...');
      const geo = await reverseGeocode(fixedLat, fixedLng);
      onSelectRef.current?.({
        latitude: fixedLat,
        longitude: fixedLng,
        ...geo,
      });
      setStatusNote(note || `Pinned (${fixedLat}, ${fixedLng})`);
    };

    if (hasInitialCoords) {
      markerRef.current = L.marker(startCoords, {
        icon: PIN_ICON,
        draggable: !readOnly,
      }).addTo(map);

      if (readOnly && popupText) {
        markerRef.current.bindPopup(popupText).openPopup();
      } else if (!readOnly) {
        markerRef.current.on('dragend', () => {
          const pos = markerRef.current.getLatLng();
          updateFromCoords(pos.lat, pos.lng, 'Pin moved — address updated from map.');
        });
      }
    }

    if (!readOnly) {
      map.on('click', (e) => {
        updateFromCoords(e.latlng.lat, e.latlng.lng, 'Location pinned on map.');
      });
    }

    // Ensure tiles size correctly inside animated tabs/cards
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 250);

    // Center initial view onto user's Indian city if no pin is set yet
    if (!readOnly && !hasInitialCoords && defaultCity.trim()) {
      fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&accept-language=en&limit=1&q=${encodeURIComponent(defaultCity.trim())}`
      )
        .then((r) => r.json())
        .then((list) => {
          if (Array.isArray(list) && list[0] && mapRef.current) {
            mapRef.current.setView([Number(list[0].lat), Number(list[0].lon)], 12);
          }
        })
        .catch(() => {
          // Keep default India overview if lookup fails
        });
    }

    return () => {
      clearTimeout(resizeTimer);
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [readOnly, popupText]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep readOnly viewer synced when coordinates prop updates
  useEffect(() => {
    if (!mapRef.current) return;
    if (latitude === null || latitude === undefined || latitude === '' || longitude === null || longitude === undefined || longitude === '') {
      return;
    }
    const coords = [Number(latitude), Number(longitude)];
    if (!Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) return;

    mapRef.current.setView(coords, Math.max(mapRef.current.getZoom(), 15));
    if (markerRef.current) {
      markerRef.current.setLatLng(coords);
    }
  }, [latitude, longitude]);

  const moveMarkerAndFill = async (lat, lng, note, overrides = {}) => {
    if (!mapRef.current) return;
    const fixedLat = Number(lat.toFixed(6));
    const fixedLng = Number(lng.toFixed(6));

    mapRef.current.flyTo([fixedLat, fixedLng], 15, { duration: 0.7 });
    if (!markerRef.current) {
      markerRef.current = L.marker([fixedLat, fixedLng], {
        icon: PIN_ICON,
        draggable: !readOnly,
      }).addTo(mapRef.current);

      if (!readOnly) {
        markerRef.current.on('dragend', async () => {
          const pos = markerRef.current.getLatLng();
          const geo = await reverseGeocode(pos.lat, pos.lng);
          onSelectRef.current?.({
            latitude: Number(pos.lat.toFixed(6)),
            longitude: Number(pos.lng.toFixed(6)),
            ...geo,
          });
          setStatusNote('Pin adjusted — address updated.');
        });
      }
    } else {
      markerRef.current.setLatLng([fixedLat, fixedLng]);
    }

    setStatusNote('Fetching address...');
    const geo = await reverseGeocode(fixedLat, fixedLng);
    const cleanedOverrides = Object.fromEntries(
      Object.entries(overrides).filter(([, val]) => Boolean(val))
    );
    onSelectRef.current?.({
      latitude: fixedLat,
      longitude: fixedLng,
      ...geo,
      ...cleanedOverrides,
    });
    setStatusNote(note);
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setStatusNote('GPS location is not supported in this browser.');
      return;
    }
    setLocating(true);
    setStatusNote('Detecting your GPS location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await moveMarkerAndFill(
          pos.coords.latitude,
          pos.coords.longitude,
          'Current GPS location pinned & address filled!'
        );
        setLocating(false);
      },
      () => {
        setLocating(false);
        setStatusNote('Could not get GPS location. Click directly on the map or search your area.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Live India-only typo-tolerant search: ArcGIS World Geocoder + Photon (OSM) + Nominatim fallback
  const queryIndianPlaces = async (rawQuery) => {
    const q = rawQuery.trim();
    if (q.length < 2) return [];

    const center = mapRef.current?.getCenter?.();
    const biasLat = Number.isFinite(center?.lat) ? Number(center.lat.toFixed(4)) : 20.5937;
    const biasLng = Number.isFinite(center?.lng) ? Number(center.lng.toFixed(4)) : 78.9629;

    const arcgisPromise = fetch(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(
        q
      )}&countryCode=IND&location=${biasLng},${biasLat}&maxLocations=5&outFields=Match_addr,City,Region,Postal&f=json`
    ).then((res) => (res.ok ? res.json() : null));

    const photonPromise = fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(
        q
      )}&bbox=67,6,98,38&lat=${biasLat}&lon=${biasLng}&limit=5&lang=en`
    ).then((res) => (res.ok ? res.json() : null));

    const [arcgisSettled, photonSettled] = await Promise.allSettled([arcgisPromise, photonPromise]);

    const arcgisItems = [];
    if (arcgisSettled.status === 'fulfilled' && Array.isArray(arcgisSettled.value?.candidates)) {
      arcgisSettled.value.candidates.forEach((c, idx) => {
        const lat = Number(c.location?.y);
        const lng = Number(c.location?.x);
        const score = Number(c.score || 0);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || score < 55) return;
        if (lat < 6 || lat > 38 || lng < 67 || lng > 98) return;
        const attr = c.attributes || {};
        const label = attr.Match_addr || c.address || q;
        arcgisItems.push({
          id: `arc-${idx}-${lat.toFixed(4)}-${lng.toFixed(4)}`,
          label,
          lat,
          lng,
          address: c.address || label,
          city: attr.City || '',
          state: attr.Region || '',
          pincode: attr.Postal || '',
          priority: score,
        });
      });
    }

    const photonItems = [];
    if (photonSettled.status === 'fulfilled' && Array.isArray(photonSettled.value?.features)) {
      photonSettled.value.features
        .filter((f) => {
          const code = String(f?.properties?.countrycode || '').toUpperCase();
          return !code || code === 'IN';
        })
        .forEach((f, idx) => {
          const p = f.properties || {};
          const [lngRaw, latRaw] = f.geometry?.coordinates || [0, 0];
          const lat = Number(latRaw);
          const lng = Number(lngRaw);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
          const address = [p.name, p.street, p.district].filter(Boolean).join(', ');
          const city = p.city || p.town || p.village || p.county || '';
          const state = p.state || '';
          const pincode = p.postcode || '';
          const label = [address, city, state, pincode].filter(Boolean).join(', ');
          photonItems.push({
            id: `pho-${p.osm_id || idx}-${lat.toFixed(4)}-${lng.toFixed(4)}`,
            label: label || p.name || q,
            lat,
            lng,
            address: address || label,
            city,
            state,
            pincode,
            priority: 75,
          });
        });
    }

    // Merge ArcGIS (strong on typos/sectors) + Photon (strong on OSM landmarks) & deduplicate nearby pins
    const merged = [];
    const seen = [];
    const combined = [...arcgisItems, ...photonItems].sort((a, b) => b.priority - a.priority);
    for (const item of combined) {
      const duplicate = seen.some(
        (s) => Math.abs(s.lat - item.lat) < 0.0025 && Math.abs(s.lng - item.lng) < 0.0025
      );
      if (!duplicate) {
        seen.push(item);
        merged.push(item);
      }
      if (merged.length >= 6) break;
    }

    if (merged.length > 0) {
      return merged;
    }

    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&accept-language=en&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`
      );
      const list = await nomRes.json();
      if (Array.isArray(list)) {
        return list.map((item, idx) => {
          const addr = item.address || {};
          const address = [addr.house_number, addr.road, addr.suburb || addr.neighbourhood]
            .filter(Boolean)
            .join(', ');
          const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || '';
          return {
            id: `${item.place_id || idx}`,
            label: item.display_name,
            lat: Number(item.lat),
            lng: Number(item.lon),
            address: address || item.display_name.split(',').slice(0, 2).join(', '),
            city,
            state: addr.state || '',
            pincode: addr.postcode || '',
          };
        });
      }
    } catch {
      // Ignore network errors
    }

    return [];
  };

  useEffect(() => {
    if (readOnly) return undefined;
    const q = searchText.trim();
    if (q.length < 3) {
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      const items = await queryIndianPlaces(q);
      if (active) {
        setSuggestions(items);
      }
    }, 320);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchText, readOnly]);

  const selectSuggestion = async (item) => {
    setSuggestions([]);
    setSearchText(item.label);
    await moveMarkerAndFill(
      item.lat,
      item.lng,
      `Pinned "${item.address || item.label}" — drag pin if needed.`,
      {
        address: item.address,
        city: item.city,
        state: item.state,
        pincode: item.pincode,
      }
    );
  };

  const handleSearchPlace = async () => {
    const q = searchText.trim();
    if (!q) return;
    setSearching(true);
    setStatusNote('');
    try {
      const items = await queryIndianPlaces(q);
      if (items.length === 0) {
        setSuggestions([]);
        setStatusNote(
          'Location not found. Try searching the nearby Sector/Area name (e.g. Sector 71 Mohali) or click directly on the map.'
        );
        return;
      }
      await selectSuggestion(items[0]);
    } catch {
      setStatusNote('Search failed. Click directly on the map to pin your location.');
    } finally {
      setSearching(false);
    }
  };

  const hasCoords = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) && latitude !== '' && longitude !== '';
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {!readOnly && (
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ flex: 1, minWidth: '200px', display: 'flex', gap: '8px' }}>
              <input
                type="text"
                className="clay-input"
                placeholder="Type area, sector, landmark, or pincode (e.g., Sector 105 Mohali)..."
                value={searchText}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchText(val);
                  if (val.trim().length < 3) setSuggestions([]);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearchPlace();
                  }
                }}
              />
              <button
                type="button"
                onClick={handleSearchPlace}
                disabled={searching}
                className="clay-btn clay-btn-secondary"
                style={{ padding: '8px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
              >
                <FiSearch size={14} aria-hidden="true" />
                {searching ? 'Searching...' : 'Find'}
              </button>
            </div>

            <button
              type="button"
              onClick={handleUseCurrentGps}
              disabled={locating}
              className="clay-btn clay-mint"
              style={{ padding: '9px 14px', fontSize: '13px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
            >
              <FiCrosshair size={14} aria-hidden="true" />
              {locating ? 'Locating...' : 'Use My Location'}
            </button>
          </div>

          {suggestions.length > 0 && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '100%',
                marginTop: '6px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '14px',
                boxShadow: '0 14px 28px rgba(15, 23, 42, 0.14)',
                zIndex: 500,
                maxHeight: '210px',
                overflowY: 'auto',
              }}
            >
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSuggestion(item)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 14px',
                    border: 'none',
                    borderBottom: '1px solid #f1f5f9',
                    background: '#ffffff',
                    cursor: 'pointer',
                    fontSize: '13px',
                    color: '#1e293b',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <FiMapPin size={14} style={{ color: '#059669', flexShrink: 0 }} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        ref={mapElRef}
        style={{
          width: '100%',
          height,
          borderRadius: '16px',
          border: '1px solid #cbd5e1',
          overflow: 'hidden',
          zIndex: 1,
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '12px', color: '#475569' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <FiMapPin size={13} aria-hidden="true" />
          {statusNote ||
            (hasCoords
              ? `Pinned coordinates: ${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`
              : 'Click on the map (or tap "Use My Location") so the worker can navigate straight to you.')}
        </span>

        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            style={{ color: '#059669', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            Open in Google Maps <FiExternalLink size={12} aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

export default LocationMapPicker;
