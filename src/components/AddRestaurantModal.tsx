import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { REGIONS } from '../data/koreaMap';
import { FOOD_CATEGORIES } from '../data/catalog';
import { FoodCategory, RegionCode, Restaurant } from '../types';
import {
  canonicalName,
  distanceMeters,
  guessCategoryFromText,
  guessCityFromAddress,
  guessRegion,
} from '../utils/placeMapping';
import {
  GeocodeOutcome,
  ParsedNaverPlace,
  geocodeParsedPaste,
  parseNaverPaste,
} from '../utils/naverPaste';

interface AddRestaurantModalProps {
  initial?: Restaurant | null;
  /** 지도에서 고른 좌표. 있으면 '직접 입력' 탭으로 바로 열고 이 좌표를 고정한다. */
  pickedLocation?: { lat: number; lng: number } | null;
  allRestaurants: Restaurant[];
  onClose: () => void;
  onSave: (restaurant: Restaurant) => void;
  onOpenExisting: (restaurant: Restaurant) => void;
}

type SearchHit = {
  key: string;
  name: string;
  categoryText: string;
  address: string;
  region: Restaurant['region'];
  city: string;
  lat: number;
  lng: number;
  existing?: Restaurant;
};

const OSM_KIND_KO: Record<string, string> = {
  restaurant: '음식점',
  cafe: '카페',
  fast_food: '패스트푸드',
  bakery: '베이커리',
  bar: '주점',
  pub: '주점',
  ice_cream: '아이스크림',
  food_court: '푸드코트',
};

function composeAddress(parts: (string | undefined)[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const v = (p || '').trim().replace(/^(\d+)\s+(\d+)$/, '$1-$2');
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out.join(' ');
}

const ADDED_BY_KEY = 'korea-food-atlas:added-by';

function loadAddedBy(): string {
  try {
    return localStorage.getItem(ADDED_BY_KEY) || '';
  } catch {
    return '';
  }
}

function round(n: number): number {
  return Math.round(n * 1e5) / 1e5;
}

async function searchPhoton(q: string, signal: AbortSignal): Promise<SearchHit[]> {
  const url = new URL('https://photon.komoot.io/api/');
  url.searchParams.set('q', q);
  url.searchParams.set('limit', '8');
  url.searchParams.set('lat', '37.4');
  url.searchParams.set('lon', '127.8');
  const res = await fetch(url.toString(), {
    signal,
    // Photon은 Accept-Language를 보고 지명 언어를 고른다. ko를 보내면 OSM의 한글 지명이 온다.
    headers: { Accept: 'application/json', 'Accept-Language': 'ko' },
  });
  if (!res.ok) throw new Error('photon failed');
  const data = await res.json();
  const features: any[] = Array.isArray(data?.features) ? data.features : [];
  return features
    .map((f) => {
      const p = f?.properties || {};
      const coords: number[] = f?.geometry?.coordinates || [];
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      const name = String(p.name || p.street || '').trim();
      if (!name) return null;
      const categoryText = OSM_KIND_KO[p.osm_value] || p.osm_value || '';
      const address = composeAddress([
        p.city || p.state,
        p.district || p.locality,
        p.street,
        p.housenumber,
      ]);
      return {
        key: `osm-${p.osm_type || 'N'}${p.osm_id || `${lat}-${lng}`}`,
        name,
        categoryText,
        address,
        lat: round(lat),
        lng: round(lng),
      } as SearchHit;
    })
    .filter(Boolean) as SearchHit[];
}

async function searchNominatim(q: string, signal: AbortSignal): Promise<SearchHit[]> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', q);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('countrycodes', 'kr');
  url.searchParams.set('accept-language', 'ko');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '8');
  const res = await fetch(url.toString(), {
    signal,
    headers: { Accept: 'application/json', 'Accept-Language': 'ko' },
  });
  if (!res.ok) throw new Error('nominatim failed');
  const rows: any[] = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const lat = Number(row.lat);
      const lng = Number(row.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      const a = row.address || {};
      const name = String(row.name || a.amenity || a.shop || a.road || row.display_name || '')
        .split(',')[0]
        .trim();
      if (!name) return null;
      const address = composeAddress([
        a.city || a.province || a.state,
        a.borough || a.county,
        a.suburb || a.city_district,
        a.road,
        a.house_number,
      ]);
      return {
        key: `osm-${row.osm_type || 'N'}${row.osm_id || `${lat}-${lng}`}`,
        name,
        categoryText: [row.category, row.type].filter(Boolean).join(' '),
        address: address || String(row.display_name || '').replace(/, ?대한민국$/, ''),
        lat: round(lat),
        lng: round(lng),
      } as SearchHit;
    })
    .filter(Boolean) as SearchHit[];
}

/** 좌표를 한글 주소로 되돌린다(Nominatim). Photon은 브라우저에서 영어 지명을 주는 경우가 있다. */
async function reverseKoreanAddress(
  lat: number,
  lng: number
): Promise<{ address: string; city?: string } | null> {
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lng));
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('accept-language', 'ko');
    url.searchParams.set('addressdetails', '1');
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const a = data?.address || {};
    const address = composeAddress([
      a.city || a.province || a.state,
      a.borough || a.county,
      a.suburb || a.quarter || a.neighbourhood,
      a.road,
      a.house_number,
    ]);
    if (!address) return null;
    return { address, city: a.borough || a.city_district || a.county || undefined };
  } catch {
    return null;
  }
}

type PastePhase = 'idle' | 'reading' | 'geocoding';

type PendingName = {
  parsed: ParsedNaverPlace;
  coords: { lat: number; lng: number };
  address: string;
  precision?: GeocodeOutcome['precision'];
  suggestion: string;
};

const COORD_NOTE: Record<string, string> = {
  place: '',
  address: '',
  road: ' · 주소 기준 좌표',
  area: ' · 동 중심 좌표(대략)',
};

export const AddRestaurantModal: React.FC<AddRestaurantModalProps> = ({
  initial,
  pickedLocation,
  allRestaurants,
  onClose,
  onSave,
  onOpenExisting,
}) => {
  const editing = Boolean(initial);
  const pinned = useMemo(
    () =>
      !editing && pickedLocation
        ? { lat: round(pickedLocation.lat), lng: round(pickedLocation.lng) }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editing, pickedLocation?.lat, pickedLocation?.lng]
  );
  const [manual, setManual] = useState(Boolean(editing) || Boolean(pinned));
  const [pinnedAddress, setPinnedAddress] = useState<string | null>(null);
  const [pinnedLookup, setPinnedLookup] = useState<'idle' | 'loading' | 'done' | 'failed'>(
    pinned ? 'loading' : 'idle'
  );
  const nameInputRef = useRef<HTMLInputElement>(null);

  // --- search ---
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchSource, setSearchSource] = useState<'photon' | 'nominatim' | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // --- manual / paste ---
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState<FoodCategory>(initial?.category || '한식·향토');
  const [signatureMenu, setSignatureMenu] = useState(initial?.signatureMenu || '');
  const [address, setAddress] = useState(initial?.address || '');
  const [story, setStory] = useState(initial?.story || '');
  const [addedBy, setAddedBy] = useState(initial?.addedBy || loadAddedBy());

  // --- 네이버 지도 붙여넣기 ---
  const [pasteText, setPasteText] = useState('');
  const [pastePhase, setPastePhase] = useState<PastePhase>('idle');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [pendingName, setPendingName] = useState<PendingName | null>(null);
  const [pendingNameValue, setPendingNameValue] = useState('');
  const pasteAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      pasteAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ADDED_BY_KEY, addedBy.trim());
    } catch {
      // ignore quota errors
    }
  }, [addedBy]);

  // 지도에서 고른 좌표 → 한글 주소 자동 조회 + 가게 이름 칸 자동 포커스
  useEffect(() => {
    if (!pinned) return;
    let cancelled = false;
    setPinnedLookup('loading');
    void reverseKoreanAddress(pinned.lat, pinned.lng).then((found) => {
      if (cancelled) return;
      if (found?.address) {
        setPinnedAddress(found.address);
        setAddress((prev) => (prev.trim() ? prev : found.address));
        setPinnedLookup('done');
      } else {
        setPinnedLookup('failed');
      }
    });
    const focusTimer = window.setTimeout(() => nameInputRef.current?.focus(), 140);
    return () => {
      cancelled = true;
      window.clearTimeout(focusTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned?.lat, pinned?.lng]);

  const existingIndex = useMemo(() => {
    const map = new Map<string, Restaurant[]>();
    for (const r of allRestaurants) {
      const k = canonicalName(r.name);
      const list = map.get(k) || [];
      list.push(r);
      map.set(k, list);
    }
    return map;
  }, [allRestaurants]);

  const annotate = (rawHits: SearchHit[]): SearchHit[] =>
    rawHits.map((h) => {
      const candidates = existingIndex.get(canonicalName(h.name)) || [];
      const sameRegion = candidates.find(
        (c) =>
          c.region === guessRegion(h.lat, h.lng, h.address) ||
          distanceMeters(c.coordinates, { lat: h.lat, lng: h.lng }) < 1200
      );
      return {
        ...h,
        region: guessRegion(h.lat, h.lng, h.address),
        city: h.address ? guessCityFromAddress(h.address, guessRegion(h.lat, h.lng, h.address)) : '',
        existing: sameRegion || candidates[0],
      };
    });

  useEffect(() => {
    if (manual) return;
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      setSearchError(null);
      return;
    }
    const timer = window.setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setSearching(true);
      setSearchError(null);
      searchPhoton(q, controller.signal)
        .then(async (res) => {
          if (controller.signal.aborted) return;
          if (res.length > 0) {
            setSearchSource('photon');
            setHits(annotate(res));
            return;
          }
          await searchNominatim(q, controller.signal).then((alt) => {
            if (controller.signal.aborted) return;
            setSearchSource('nominatim');
            setHits(annotate(alt));
          });
        })
        .catch((err) => {
          if (controller.signal.aborted || err?.name === 'AbortError') return;
          return searchNominatim(q, controller.signal)
            .then((alt) => {
              if (controller.signal.aborted) return;
              setSearchSource('nominatim');
              setHits(annotate(alt));
            })
            .catch(() => {
              if (controller.signal.aborted) return;
              setHits([]);
              setSearchError(
                '장소 검색이 잠시 응답하지 않습니다. 위 네이버 지도 붙여넣기나 직접 입력을 써 주세요.'
              );
            });
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, manual]);

  const restaurantFromHit = (hit: SearchHit): Restaurant => {
    const categoryText = `${hit.categoryText} ${hit.name}`;
    const regionMeta = REGIONS[hit.region];
    return {
      id: initial?.id || `${hit.key}-${Date.now().toString(36)}`,
      name: hit.name,
      region: hit.region,
      city: hit.city || regionMeta.shortName,
      category: guessCategoryFromText(categoryText),
      signatureMenu: '대표 메뉴',
      priceRange: '매장 확인',
      priceTier: 2,
      rating: 4.5,
      coordinates: { lat: hit.lat, lng: hit.lng },
      address: hit.address || `${regionMeta.name} ${hit.city}`.trim(),
      hours: '매장 확인',
      closedDays: '정보 없음',
      story: hit.address
        ? `${hit.address} · 장소 검색으로 등록한 내 맛집입니다.`
        : '장소 검색으로 등록한 내 맛집입니다.',
      tags: ['내맛집'],
      bestSeason: '사계절',
      tvCount: 1,
      tvShows: [],
      isCustom: true,
      createdAt: new Date().toISOString(),
      addedBy: addedBy.trim() || undefined,
      addedAt: new Date().toISOString(),
    };
  };

  const [saving, setSaving] = useState(false);

  const handleHitClick = async (hit: SearchHit) => {
    if (hit.existing) {
      onOpenExisting(hit.existing);
      return;
    }
    setSaving(true);
    const korean = await reverseKoreanAddress(hit.lat, hit.lng);
    const enriched: SearchHit = korean
      ? {
          ...hit,
          address: korean.address,
          city: korean.city
            ? guessCityFromAddress(korean.address, guessRegion(hit.lat, hit.lng, korean.address))
            : hit.city,
        }
      : hit;
    setSaving(false);
    onSave(restaurantFromHit(enriched));
    setSavedName(hit.name);
  };

  /** 같은 이름이 이미 아틀라스에 있으면 그 맛집을 돌려준다(가까운 곳 → 같은 지역 순). */
  const findSameRestaurant = (
    nm: string,
    coords: { lat: number; lng: number },
    region: RegionCode
  ): Restaurant | null => {
    const candidates = existingIndex.get(canonicalName(nm)) || [];
    if (candidates.length === 0) return null;
    let nearest: Restaurant | null = null;
    let nearestDist = Number.POSITIVE_INFINITY;
    for (const c of candidates) {
      const d = distanceMeters(c.coordinates, coords);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = c;
      }
    }
    if (nearest && nearestDist <= 800) return nearest;
    const sameArea = candidates.find(
      (c) => c.region === region && distanceMeters(c.coordinates, coords) <= 3000
    );
    return sameArea || null;
  };

  const buildPasteRestaurant = (
    parsed: ParsedNaverPlace,
    coords: { lat: number; lng: number },
    spotName: string,
    spotAddress: string,
    precision?: GeocodeOutcome['precision']
  ): Restaurant => {
    const region = guessRegion(coords.lat, coords.lng, spotAddress);
    const regionMeta = REGIONS[region];
    const note = precision ? COORD_NOTE[precision] || '' : '';
    return {
      id: `custom-${Date.now().toString(36)}`,
      name: spotName,
      region,
      city: spotAddress ? guessCityFromAddress(spotAddress, region) : regionMeta.shortName,
      category: guessCategoryFromText(`${spotName} ${spotAddress}`),
      signatureMenu: '대표 메뉴',
      priceRange: '매장 확인',
      priceTier: 2,
      rating: 4.5,
      coordinates: coords,
      address: spotAddress || `${regionMeta.name} ${regionMeta.shortName}`,
      hours: '매장 확인',
      closedDays: '정보 없음',
      story: `${spotAddress ? `${spotAddress} · ` : ''}네이버 지도에서 붙여넣어 등록한 내 맛집입니다.${note}`,
      tags: ['내맛집', '네이버지도'],
      bestSeason: '사계절',
      tvCount: 1,
      tvShows: [],
      isCustom: true,
      createdAt: new Date().toISOString(),
      naverPlaceUrl: parsed.placeUrl,
      naverPlaceId: parsed.placeId,
      addedBy: addedBy.trim() || undefined,
      addedAt: new Date().toISOString(),
    };
  };

  const registerPaste = (
    parsed: ParsedNaverPlace,
    coords: { lat: number; lng: number },
    spotName: string,
    spotAddress: string,
    precision?: GeocodeOutcome['precision']
  ) => {
    const region = guessRegion(coords.lat, coords.lng, spotAddress);
    const same = findSameRestaurant(spotName, coords, region);
    if (same) {
      onOpenExisting(same);
      return;
    }
    onSave(buildPasteRestaurant(parsed, coords, spotName, spotAddress, precision));
  };

  /** 붙여넣은 네이버 지도 문구를 읽어 좌표를 찾고, 새 맛집이면 바로 등록한다. */
  const ingestPaste = async (text: string) => {
    const raw = (text || '').trim();
    if (!raw) return;
    if (editing) return;
    pasteAbortRef.current?.abort();
    const controller = new AbortController();
    pasteAbortRef.current = controller;

    setPasteText(raw);
    setPasteError(null);
    setPasteNotice(null);
    setPendingName(null);

    const parsed = parseNaverPaste(raw);
    const hasCoords =
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng);

    if (!parsed.name && !parsed.address && !hasCoords) {
      setPasteError(
        '링크만으로는 장소를 확인할 수 없습니다. 네이버 지도에서 장소를 연 뒤 ··· → 공유 → 텍스트 복사를 눌러 상호와 주소가 함께 복사되게 해 주세요.'
      );
      return;
    }

    setPastePhase(hasCoords && parsed.name ? 'reading' : 'geocoding');
    let geo: GeocodeOutcome | null = null;
    if (!hasCoords) {
      geo = await geocodeParsedPaste(parsed, controller.signal);
      if (controller.signal.aborted || !mountedRef.current) return;
    }
    setPastePhase('idle');

    const coords =
      hasCoords && typeof parsed.lat === 'number' && typeof parsed.lng === 'number'
        ? { lat: parsed.lat, lng: parsed.lng }
        : geo
          ? { lat: geo.lat, lng: geo.lng }
          : null;
    const precision: GeocodeOutcome['precision'] | undefined = hasCoords
      ? 'place'
      : geo?.precision;
    const spotAddress = parsed.address || geo?.address || '';

    if (!coords) {
      setQuery(parsed.name || parsed.address);
      setPasteError(
        `'${parsed.name || parsed.address}'의 좌표를 찾지 못했습니다. 위 검색창에 이름이 채워졌으니 결과를 눌러 등록하거나, 주소를 조금 더 자세히 복사해 다시 붙여넣어 주세요.`
      );
      return;
    }

    if (!parsed.name) {
      setPendingName({
        parsed,
        coords,
        address: spotAddress,
        precision,
        suggestion: geo?.name || '',
      });
      setPendingNameValue(geo?.name || '');
      setPasteNotice('상호가 없는 문구입니다. 이름을 확인해 주세요.');
      return;
    }

    registerPaste(parsed, coords, parsed.name, spotAddress, precision);
  };

  const handleClipboardPaste = async () => {
    setPasteError(null);
    try {
      if (!navigator.clipboard?.readText) throw new Error('unsupported');
      const text = await navigator.clipboard.readText();
      if (!text?.trim()) {
        setPasteError('클립보드가 비어 있습니다. 네이버 지도에서 공유 → 텍스트 복사를 먼저 눌러 주세요.');
        return;
      }
      await ingestPaste(text);
    } catch {
      setPasteError(
        '브라우저가 클립보드 읽기를 막았습니다. 아래 입력창을 길게 눌러 [붙여넣기]를 눌러 주세요.'
      );
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nm = name.trim();
    if (!nm) return;
    const matched = existingIndex.get(canonicalName(nm))?.[0];
    if (!editing && matched) {
      onOpenExisting(matched);
      return;
    }
    const region =
      initial?.region ||
      (pinned
        ? guessRegion(pinned.lat, pinned.lng, address)
        : guessRegion(initial?.coordinates.lat, initial?.coordinates.lng, address));
    const regionMeta = REGIONS[region];
    const payload: Restaurant = {
      ...(initial || {}),
      id: initial?.id || `custom-${Date.now().toString(36)}`,
      name: nm,
      region,
      city:
        initial?.city ||
        (address.trim() ? guessCityFromAddress(address, region) : regionMeta.shortName),
      category,
      signatureMenu: signatureMenu.trim() || '대표 메뉴',
      priceRange: initial?.priceRange || '매장 확인',
      priceTier: initial?.priceTier || 2,
      rating: initial?.rating || 4.5,
      coordinates: initial?.coordinates || pinned || regionMeta.center,
      address: address.trim() || initial?.address || `${regionMeta.name} ${regionMeta.shortName}`,
      hours: initial?.hours || '매장 확인',
      closedDays: initial?.closedDays || '정보 없음',
      story:
        story.trim() ||
        (pinned ? '지도에서 고른 위치에 직접 등록한 내 맛집입니다.' : `직접 등록한 내 맛집입니다.`),
      tags: initial?.tags?.length ? initial.tags : ['내맛집'],
      bestSeason: initial?.bestSeason || '사계절',
      tvCount: initial?.tvCount || 1,
      tvShows: initial?.tvShows || [],
      isCustom: true,
      createdAt: initial?.createdAt || new Date().toISOString(),
      addedBy: addedBy.trim() || initial?.addedBy || undefined,
      addedAt: initial?.addedAt || new Date().toISOString(),
    };
    onSave(payload);
  };

  const naverSearchUrl = query.trim()
    ? `https://map.naver.com/p/search/${encodeURIComponent(query.trim())}`
    : name.trim()
      ? `https://map.naver.com/p/search/${encodeURIComponent(name.trim())}`
      : 'https://map.naver.com/p';

  const pasteBusy = pastePhase !== 'idle';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">{editing ? '내 맛집 정보 수정' : '내 맛집 등록'}</h3>
            <p style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
              {editing
                ? '이름·메뉴·메모만 고쳐도 바로 저장됩니다.'
                : pinned
                  ? '지도에서 고른 위치입니다. 상호명만 적으면 그 자리에 바로 등록됩니다.'
                  : '네이버 지도에서 공유한 문구를 붙여넣으면 상호·주소·좌표가 채워져 바로 등록됩니다.'}
            </p>
          </div>
          <button className="btn btn-ghost" onClick={onClose} aria-label="닫기">
            <X size={18} />
          </button>
        </div>

        {!editing && (
          <div className="porco-tabs" style={{ padding: '0 16px' }}>
            <button
              className={`porco-tab ${!manual ? 'active' : ''}`}
              onClick={() => setManual(false)}
            >
              <Search size={13} /> 장소 검색으로 등록
            </button>
            <button
              className={`porco-tab ${manual ? 'active' : ''}`}
              onClick={() => setManual(true)}
            >
              직접 입력
            </button>
          </div>
        )}

        <div className="modal-body" style={{ display: 'block', maxHeight: '68vh', overflowY: 'auto' }}>
          {!manual ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: 11.5 }}>
                  등록자 이름·별명
                </label>
                <input
                  className="form-input"
                  placeholder="예: 재혁, 김대리, 지연"
                  value={addedBy}
                  onChange={(e) => setAddedBy(e.target.value)}
                  style={{ height: 36 }}
                />
              </div>

              {/* 네이버 지도 검색 → 붙여넣기 → 즉시 등록 */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9,
                  padding: 12,
                  border: '1px solid rgba(3,199,90,0.45)',
                  borderRadius: 12,
                  background: 'rgba(3,199,90,0.055)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      background: '#03C75A',
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 13,
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    N
                  </span>
                  <strong style={{ fontSize: 13.5 }}>네이버 지도에서 붙여넣어 바로 등록</strong>
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: 'var(--ink-muted)',
                    lineHeight: 1.55,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                  }}
                >
                  <span>
                    ① <b>네이버 지도에서 검색</b>을 눌러 가게를 찾고
                  </span>
                  <span>
                    ② <b>··· → 공유 → 텍스트 복사</b> 후 아래에 <b>붙여넣으면 바로 등록</b>됩니다.
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a
                    className="btn btn-primary"
                    style={{ padding: '5px 10px', fontSize: 12, textDecoration: 'none' }}
                    href={naverSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    네이버 지도에서 검색 <ExternalLink size={11} />
                  </a>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '5px 10px', fontSize: 12 }}
                    onClick={() => void handleClipboardPaste()}
                    disabled={pasteBusy}
                  >
                    <ClipboardPaste size={12} /> 클립보드 붙여넣기
                  </button>
                </div>

                <div style={{ position: 'relative' }}>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    onPaste={(e) => {
                      const pasted = e.clipboardData?.getData('text') || '';
                      if (!pasted.trim()) return;
                      e.preventDefault();
                      void ingestPaste(pasted);
                    }}
                    placeholder={'네이버 지도 공유 문구를 그대로 붙여넣으세요'}
                    style={{ fontSize: 12.5, lineHeight: 1.5, paddingRight: 30, minHeight: 76 }}
                  />
                  {pasteBusy && (
                    <Loader2
                      size={15}
                      className="spin"
                      style={{ position: 'absolute', right: 10, top: 10, color: '#03C75A' }}
                    />
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => void ingestPaste(pasteText)}
                    disabled={pasteBusy || !pasteText.trim()}
                  >
                    {pasteBusy ? '좌표 찾는 중…' : '붙여넣은 장소 바로 등록'}
                  </button>
                  {pasteBusy && (
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      {pastePhase === 'geocoding'
                        ? '주소로 지도 좌표를 찾는 중입니다 (2~4초)'
                        : '등록하는 중…'}
                    </span>
                  )}
                </div>

                {pendingName && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      padding: 9,
                      borderRadius: 9,
                      background: 'var(--bg-paper, #fff)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      붙여넣은 문구에 상호가 없습니다. 등록할 이름을 확인해 주세요.
                      {pendingName.address ? ` (${pendingName.address})` : ''}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="form-input"
                        style={{ flex: 1, height: 34, fontSize: 13 }}
                        value={pendingNameValue}
                        onChange={(e) => setPendingNameValue(e.target.value)}
                        placeholder="가게 이름"
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '0 12px', fontSize: 12 }}
                        disabled={!pendingNameValue.trim()}
                        onClick={() => {
                          const nm = pendingNameValue.trim();
                          if (!nm) return;
                          registerPaste(
                            pendingName.parsed,
                            pendingName.coords,
                            nm,
                            pendingName.address,
                            pendingName.precision
                          );
                        }}
                      >
                        이 이름으로 등록
                      </button>
                    </div>
                  </div>
                )}

                {pasteNotice && !pendingName && (
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{pasteNotice}</div>
                )}
                {pasteError && (
                  <div style={{ fontSize: 11.5, color: '#C84B31', lineHeight: 1.5 }}>{pasteError}</div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: 'var(--ink-subtle)',
                  fontSize: 11,
                }}
              >
                <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                또는 아틀라스에서 직접 검색
                <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>

              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 12, top: 13, color: 'var(--ink-subtle)' }}
                />
                <input
                  className="form-input"
                  style={{ paddingLeft: 34, height: 42, fontSize: 15 }}
                  placeholder="식당 이름이나 동네로 검색 (예: 평래옥, 정왕동 국밥)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {saving && (
                  <Loader2
                    size={15}
                    className="spin"
                    style={{ position: 'absolute', right: 12, top: 13, color: '#03C75A' }}
                  />
                )}
                {searching && !saving && (
                  <Loader2
                    size={15}
                    className="spin"
                    style={{ position: 'absolute', right: 12, top: 13, color: 'var(--celadon)' }}
                  />
                )}
              </div>

              {query.trim().length >= 2 && !searching && hits.length === 0 && !searchError && (
                <div className="empty-state" style={{ padding: '18px 12px' }}>
                  <MapPin size={20} opacity={0.45} />
                  <div>검색 결과가 없습니다</div>
                  <a className="btn" href={naverSearchUrl} target="_blank" rel="noopener noreferrer">
                    네이버 지도에서 찾아보기 <ExternalLink size={11} />
                  </a>
                </div>
              )}

              {searchError && (
                <div className="search-note" style={{ color: 'var(--ink-muted)', fontSize: 12 }}>
                  {searchError}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {hits.map((hit) => (
                  <button
                    key={hit.key}
                    type="button"
                    onClick={() => void handleHitClick(hit)}
                    disabled={saving}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: hit.existing ? 'rgba(200,75,49,0.06)' : 'var(--paper, #fff)',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 13,
                        background: hit.existing ? '#C84B31' : '#03C75A',
                        color: '#fff',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: 12,
                        flexShrink: 0,
                      }}
                    >
                      {hit.existing ? <Check size={14} /> : <MapPin size={14} />}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 700, fontSize: 14 }}>
                        {hit.name}
                      </span>
                      <span
                        style={{
                          display: 'block',
                          fontSize: 11.5,
                          color: 'var(--ink-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {REGIONS[hit.region].shortName}
                        {hit.city ? ` · ${hit.city}` : ''}
                        {hit.categoryText ? ` · ${hit.categoryText}` : ''}
                        {hit.address ? ` · ${hit.address}` : ''}
                      </span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--ink-subtle)', flexShrink: 0 }}>
                      {hit.existing ? '이미 있음 → 열기' : '누르면 등록'}
                    </span>
                  </button>
                ))}
              </div>

              {hits.length > 0 && (
                <div style={{ fontSize: 11, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
                  <Sparkles size={11} style={{ verticalAlign: -2 }} /> 결과를 누르면 바로 내 맛집으로
                  등록됩니다. 주소·좌표는 OpenStreetMap({searchSource === 'nominatim' ? 'Nominatim' : 'Photon'}) 기준이며,
                  네이버 지도와 미세하게 다를 수 있습니다.
                </div>
              )}

              {savedName && (
                <div style={{ fontSize: 12, color: '#028A3D', fontWeight: 700 }}>
                  '{savedName}' 등록 완료
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {pinned && (
                <div className="pinned-location" aria-label="지도에서 고른 위치">
                  <span className="pinned-location-icon">
                    <MapPin size={15} />
                  </span>
                  <div className="pinned-location-body">
                    <strong>지도에서 고른 위치</strong>
                    <span className="pinned-location-coords">
                      {pinned.lat.toFixed(5)}, {pinned.lng.toFixed(5)}
                    </span>
                    <span
                      className={`pinned-location-addr ${
                        pinnedLookup === 'failed' ? 'is-warn' : ''
                      }`}
                    >
                      {pinnedLookup === 'loading'
                        ? '선택한 위치 주소를 불러오는 중…'
                        : pinnedLookup === 'failed'
                          ? '주소를 찾지 못했습니다. 좌표 그대로 등록할 수 있습니다.'
                          : pinnedAddress}
                    </span>
                  </div>
                  <span className="pinned-location-tag">핀 고정</span>
                </div>
              )}

              <div className="form-field">
                <label className="form-label">맛집 이름 *</label>
                <input
                  className="form-input"
                  required
                  autoFocus
                  ref={nameInputRef}
                  placeholder="예: 을지로 평래옥"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-field">
                  <label className="form-label">음식 카테고리</label>
                  <select
                    className="form-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FoodCategory)}
                  >
                    {FOOD_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">대표 메뉴</label>
                  <input
                    className="form-input"
                    placeholder="예: 평양냉면"
                    value={signatureMenu}
                    onChange={(e) => setSignatureMenu(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">등록자 이름·별명</label>
                <input
                  className="form-input"
                  placeholder="예: 재혁, 김대리, 지연"
                  value={addedBy}
                  onChange={(e) => setAddedBy(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">
                  {pinned ? '주소 (지도에서 고른 위치 기준)' : '주소 (비우면 시·도 중심에 표시)'}
                </label>
                <input
                  className="form-input"
                  placeholder={
                    pinnedLookup === 'loading'
                      ? '선택한 위치 주소를 불러오는 중…'
                      : '예: 서울특별시 중구 마른내로 21-1'
                  }
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">메모</label>
                <textarea
                  className="form-textarea"
                  rows={2}
                  placeholder="왜 저장했는지 한 줄 (예: 평일 11시 반 전 대기 없음)"
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                />
              </div>

              <div className="modal-footer" style={{ padding: 0 }}>
                <button type="button" className="btn" onClick={onClose}>
                  취소
                </button>
                <button type="submit" className="btn btn-primary">
                  {editing ? '수정 내용 저장' : '등록하기'}
                </button>
              </div>
            </form>
          )}
        </div>

        {!manual && !editing && (
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setManual(true)}>
              검색 없이 직접 입력
            </button>
            <button type="button" className="btn" onClick={onClose}>
              닫기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
