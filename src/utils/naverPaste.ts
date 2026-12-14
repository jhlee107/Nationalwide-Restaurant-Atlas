import { canonicalName } from './placeMapping';

/**
 * 네이버 지도 '공유 → 텍스트 복사' 문구를 아틀라스 등록 정보로 바꾸는 규칙.
 *
 * 보통 이런 모양이다.
 *   [네이버지도]
 *   평래옥
 *   서울 중구 마른내로 21-1
 *   https://naver.me/xxxxxxx
 *
 * 네이버 공유 문구에는 좌표가 없고 장소 URL만 있어서, 좌표는 주소로 지오코딩한다
 * (Nominatim/Photon은 브라우저에서 바로 부를 수 있게 CORS가 열려 있다).
 * 네이버 지도/검색 API는 브라우저에서 막혀 있어(캡차·CORS) 쓰지 않는다.
 */

export interface ParsedNaverPlace {
  name: string;
  /** 대표 주소(도로명 우선) */
  address: string;
  roadAddress: string;
  jibunAddress: string;
  lat?: number;
  lng?: number;
  placeUrl?: string;
  placeId?: string;
  phone?: string;
}

const META_LINE = /^[[(]?\s*(?:네이버\s*지도|네이버지도|naver\s*map)\s*[\])]?$/i;
const SIDO_PREFIX =
  /^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(?:특별시|광역시|특별자치시|특별자치도|도|시)?\s+\S/;
const ROAD_WITH_NUM = /[가-힣0-9]+(?:로|길)\s*\d+(?:-\d+)?/;
const JIBUN_WITH_NUM = /[가-힣]+(?:동|읍|면|리|가)\s*\d+(?:-\d+)?(?:번지)?/;
const PLACE_ID_RE = /(?:place|restaurant|cafe|hairshop|accommodation)\/(\d{6,})/;
const URL_RE = /https?:\/\/[^\s"'<>]+/g;

function stripDecorations(s: string): string {
  return s
    .replace(/^[\s★☆⭐•·ㆍ\-–—>»:\]]+/, '')
    .replace(/\s+$/, '')
    .trim();
}

function isPhoneLine(s: string): boolean {
  const compact = s.replace(/\s+/g, '');
  return /^\+?0?\d{1,3}[-.)]?\d{3,4}[-.]?\d{4}$/.test(compact) || /^\d{2,4}-\d{3,4}-\d{4}$/.test(compact);
}

function looksLikeAddress(line: string): boolean {
  return SIDO_PREFIX.test(line) || ROAD_WITH_NUM.test(line) || JIBUN_WITH_NUM.test(line);
}

const SIDO_ANYWHERE =
  /(?:^|\s)(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(?:특별시|광역시|특별자치시|특별자치도|도|시)?\s+\S/;

/** 한 줄에 '상호 주소'가 붙어 있으면 이름과 주소로 나눈다. */
function splitNameAndAddress(line: string): { name: string; address: string } {
  const candidates: number[] = [];
  const sido = SIDO_ANYWHERE.exec(line);
  if (sido) candidates.push(sido.index + (line[sido.index] === ' ' ? 1 : 0));
  const road = line.match(ROAD_WITH_NUM);
  if (road && road.index !== undefined) candidates.push(road.index);
  const jibun = line.match(JIBUN_WITH_NUM);
  if (jibun && jibun.index !== undefined) candidates.push(jibun.index);
  if (candidates.length === 0) return { name: line, address: '' };
  const start = Math.min(...candidates);
  const head = line.slice(0, start).trim();
  const tail = line.slice(start).trim();
  if (!head) return { name: '', address: tail };
  return { name: head, address: tail };
}

function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

/** 텍스트 어디에 있든 위도(33~38.9)·경도(124~131.9) 짝을 찾는다. 네이버는 x=경도, y=위도 순서도 쓴다. */
function extractCoordinates(raw: string): { lat?: number; lng?: number } {
  const latMatches = Array.from(raw.matchAll(/\b(3[3-8]\.\d{4,})/g)).map((m) => Number(m[1]));
  const lngMatches = Array.from(raw.matchAll(/\b(12[4-9]\.\d{4,})/g)).map((m) => Number(m[1]));
  if (latMatches.length === 0 || lngMatches.length === 0) return {};
  const lat = latMatches[0];
  // 가장 가까이 붙어 있는 경도를 짝으로 쓴다(?c=126.99,37.56 같은 표기도 같은 결과).
  const lng = lngMatches.reduce((best, cur) =>
    Math.abs(cur - 127.5) < Math.abs(best - 127.5) ? cur : best
  );
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return {};
  return { lat: round6(lat), lng: round6(lng) };
}

export function parseNaverPaste(text: string): ParsedNaverPlace {
  const raw = (text || '').trim();
  const { lat, lng } = extractCoordinates(raw);

  const urls = Array.from(raw.matchAll(URL_RE))
    .map((m) => m[0].replace(/[)\],.]+$/, ''))
    .filter(Boolean);
  const idUrl = urls.map((u) => u.match(PLACE_ID_RE)).find(Boolean);
  const placeId = idUrl ? idUrl[1] : undefined;
  const naverMe = urls.find((u) => /naver\.me\//i.test(u));
  const placeUrl = placeId
    ? `https://map.naver.com/p/entry/place/${placeId}`
    : naverMe || urls[0];

  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(URL_RE, ' ').trim())
    .filter(Boolean)
    .map(stripDecorations)
    .filter((l) => l && !META_LINE.test(l));

  let name = '';
  let phone: string | undefined;
  const addresses: string[] = [];
  for (const line of lines) {
    const cleaned = line.replace(/^(?:도로명|지번|주소)\s*[:：]?\s*/, '').trim();
    if (!cleaned) continue;
    if (isPhoneLine(cleaned)) {
      phone = phone || cleaned;
      continue;
    }
    if (looksLikeAddress(cleaned)) {
      const split = splitNameAndAddress(cleaned);
      if (split.name && !name) name = stripDecorations(split.name);
      if (split.address) addresses.push(split.address);
      else addresses.push(cleaned);
      continue;
    }
    if (!name) name = cleaned;
  }

  const roadAddress = addresses.find((a) => ROAD_WITH_NUM.test(a)) || '';
  const jibunAddress =
    addresses.find((a) => JIBUN_WITH_NUM.test(a) && !ROAD_WITH_NUM.test(a)) || '';
  const address = roadAddress || jibunAddress || addresses[0] || '';

  return { name, address, roadAddress, jibunAddress, lat, lng, placeUrl, placeId, phone };
}

/** 지오코딩용으로 주소를 다듬는다: 괄호·층·호수·'지하' 같은 상세를 떼고 도로명+번지까지만 남긴다. */
export function normalizeAddressForGeocode(address: string): string {
  let s = ` ${address} `;
  s = s.replace(/\([^)]*\)/g, ' '); // (을지로2가), (1층) 등
  s = s.replace(/\[[^\]]*\]/g, ' ');
  s = s.replace(/(?:지하|지층|옥상)\s*\d*\s*층?/g, ' ');
  s = s.replace(/\b\d{1,3}\s*층/g, ' ');
  s = s.replace(/\b\d{1,4}\s*호/g, ' ');
  s = s.replace(/\b\d{1,4}\s*동\s*\d{1,4}\s*호/g, ' ');
  s = s.replace(/(?:번지|도로명|지번)\b/g, ' ');
  s = s.replace(/\s*[,，·]\s*/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

export type GeoPrecision = 'place' | 'address' | 'road' | 'area';

export interface GeocodeOutcome {
  lat: number;
  lng: number;
  /** place: 상호가 일치하는 장소, address: 건물 번지, road: 도로 위치, area: 동/구 중심 */
  precision: GeoPrecision;
  /** 결과의 한글 주소(있으면 등록 주소로 쓴다) */
  address?: string;
  /** 결과가 가게·건물이면 그 이름(붙여넣은 문구에 상호가 없을 때 쓴다) */
  name?: string;
  label: string;
}

interface GeoRow {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  precision: GeoPrecision;
  address?: string;
  source: 'nominatim' | 'photon';
}

const GEO_TIMEOUT_MS = 3500;
const GEO_BUDGET_MS = 9500;

async function getJson(url: string, timeoutMs: number, outer?: AbortSignal): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  outer?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'Accept-Language': 'ko' },
    });
    if (!res.ok) throw new Error(`http ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', onAbort);
  }
}

function nominatimPrecision(row: any): GeoPrecision {
  const cls = String(row?.class || row?.category || '');
  const type = String(row?.type || '');
  if (
    /restaurant|cafe|fast_food|bakery|bar|pub|food_court|ice_cream|beverages|deli|confectionery/.test(
      `${cls} ${type}`
    ) ||
    ['amenity', 'shop', 'tourism'].includes(cls)
  ) {
    return 'place';
  }
  if (row?.address?.house_number) return 'address';
  if (
    cls === 'highway' ||
    /^(road|residential|secondary|primary|tertiary|unclassified|service|living_street|pedestrian|footway|trunk)$/.test(
      type
    )
  ) {
    return 'road';
  }
  return 'area';
}

function joinAddressParts(parts: (string | undefined)[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of parts) {
    const v = (raw || '').trim();
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out.join(' ').trim();
}

function buildNominatimAddress(a: any): string {
  if (!a) return '';
  return joinAddressParts([
    a.city || a.province || a.state || a.region,
    a.county || a.city_district || a.borough,
    a.suburb || a.quarter || a.neighbourhood || a.town || a.village,
    a.road,
    a.house_number,
  ]);
}

// Nominatim은 초당 1회를 넘기면 429로 막는다. 호출 사이를 벌려 준다.
let lastNominatimAt = 0;
async function nominatimGate(): Promise<void> {
  const wait = 1100 - (Date.now() - lastNominatimAt);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastNominatimAt = Date.now();
}

async function nominatimSearch(
  q: string,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<GeoRow[]> {
  await nominatimGate();
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', q);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('countrycodes', 'kr');
  url.searchParams.set('accept-language', 'ko');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '5');
  const rows = await getJson(url.toString(), timeoutMs, signal);
  return (Array.isArray(rows) ? rows : [])
    .map((row: any) => {
      const lat = Number(row?.lat);
      const lng = Number(row?.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      const displayName = String(row?.display_name || '');
      return {
        name: String(row?.name || displayName.split(',')[0] || '').trim(),
        displayName,
        lat: round6(lat),
        lng: round6(lng),
        precision: nominatimPrecision(row),
        address: buildNominatimAddress(row?.address) || undefined,
        source: 'nominatim' as const,
      };
    })
    .filter(Boolean) as GeoRow[];
}

function photonPrecision(p: any): GeoPrecision {
  const kind = `${p?.osm_key || ''} ${p?.osm_value || ''}`;
  if (/amenity|shop|tourism|leisure/.test(kind)) return 'place';
  if (p?.housenumber) return 'address';
  if (/highway/.test(kind)) return 'road';
  return 'area';
}

async function photonSearch(q: string, timeoutMs: number, signal?: AbortSignal): Promise<GeoRow[]> {
  const url = new URL('https://photon.komoot.io/api/');
  url.searchParams.set('q', q);
  url.searchParams.set('limit', '8');
  url.searchParams.set('lat', '37.4');
  url.searchParams.set('lon', '127.8');
  const data = await getJson(url.toString(), timeoutMs, signal);
  const features: any[] = Array.isArray(data?.features) ? data.features : [];
  return features
    .map((f) => {
      const p = f?.properties || {};
      const coords: number[] = f?.geometry?.coordinates || [];
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      const address = joinAddressParts([
        p.state || p.city,
        p.county || p.city_district,
        p.district || p.locality,
        p.street,
        p.housenumber,
      ]);
      return {
        name: String(p.name || p.street || '').trim(),
        displayName: [p.name, p.street, p.housenumber, p.district, p.city, p.state]
          .filter(Boolean)
          .join(' '),
        lat: round6(lat),
        lng: round6(lng),
        precision: photonPrecision(p),
        address: address || undefined,
        source: 'photon' as const,
      };
    })
    .filter(Boolean) as GeoRow[];
}

function roadNameOf(address: string): string {
  const m = address.match(/([가-힣0-9]+(?:로|길))\s*\d/);
  return m ? m[1] : '';
}

function houseNumberOf(address: string): string {
  const m = address.match(/(?:로|길)\s*(\d+(?:-\d+)?)/) || address.match(/\s(\d+(?:-\d+)?)(?:번지)?\s*$/);
  return m ? m[1] : '';
}

function escapeReg(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 후보가 붙여넣은 장소와 얼마나 맞는지. 이름 일치 > 도로명 > 번지 > 장소 종류 순. */
function scoreRow(row: GeoRow, parsed: ParsedNaverPlace): number {
  let score = 0;
  const target = parsed.name ? canonicalName(parsed.name) : '';
  const cand = row.name ? canonicalName(row.name) : '';
  if (target && cand && (cand === target || cand.includes(target) || target.includes(cand))) {
    score += 10;
  } else if (target && row.displayName.replace(/\s/g, '').includes(target)) {
    score += 4;
  }
  const road = roadNameOf(parsed.address);
  if (road && row.displayName.includes(road)) score += 3;
  const num = houseNumberOf(parsed.address);
  if (num && new RegExp(`(^|[^0-9])${escapeReg(num)}([^0-9]|$)`).test(row.displayName)) score += 2;
  if (row.precision === 'place') score += 2;
  if (row.precision === 'address') score += 1;
  if (row.precision === 'area') score -= 3;
  return score;
}

/** '부산 해운대구 해운대해변로 264' → '부산 해운대구' (도로/번지 앞까지) */
function areaQueryFromAddress(address: string): string {
  if (!address) return '';
  const tokens = address
    .replace(/[,]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !/^\d+(?:-\d+)?$/.test(t));
  const dongIdx = tokens.findIndex((t) => /(?:동|읍|면|리|가)$/.test(t));
  const guIdx = tokens.findIndex((t) => /(?:시|군|구)$/.test(t));
  const cut = dongIdx >= 0 ? dongIdx : guIdx >= 0 ? guIdx : tokens.length - 1;
  return tokens.slice(0, cut + 1).join(' ') || address;
}

function toOutcome(row: GeoRow): GeocodeOutcome {
  return {
    lat: row.lat,
    lng: row.lng,
    precision: row.precision,
    address: row.address,
    name: row.precision === 'place' ? row.name : undefined,
    label: row.source,
  };
}

/**
 * 붙여넣은 장소의 좌표를 찾는다. 좌표가 문구에 있으면 그대로 쓰고(파서가 먼저 채움),
 * 없으면 상호+주소 → 주소 → 도로 → 동/구 중심 순으로 시도한다.
 */
export async function geocodeParsedPaste(
  parsed: ParsedNaverPlace,
  signal?: AbortSignal
): Promise<GeocodeOutcome | null> {
  if (
    typeof parsed.lat === 'number' &&
    typeof parsed.lng === 'number' &&
    Number.isFinite(parsed.lat) &&
    Number.isFinite(parsed.lng)
  ) {
    return { lat: parsed.lat, lng: parsed.lng, precision: 'place', label: 'paste' };
  }

  const addresses = Array.from(
    new Set(
      [parsed.roadAddress, parsed.jibunAddress, parsed.address]
        .map((a) => (a ? normalizeAddressForGeocode(a) : ''))
        .filter(Boolean)
    )
  );
  if (addresses.length === 0) return null;

  type Attempt = { q: string; source: 'nominatim' | 'photon' };

  const deadline = Date.now() + GEO_BUDGET_MS;
  let best: GeocodeOutcome | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  const runBatch = async (batch: Attempt[]) => {
    const remaining = deadline - Date.now();
    if (remaining < 700 || signal?.aborted) return;
    const timeout = Math.min(GEO_TIMEOUT_MS, remaining);
    const results = await Promise.allSettled(
      batch.map((a) =>
        a.source === 'nominatim'
          ? nominatimSearch(a.q, timeout, signal)
          : photonSearch(a.q, timeout, signal)
      )
    );
    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      for (const row of r.value) {
        const score = scoreRow(row, parsed);
        if (score > bestScore) {
          bestScore = score;
          best = toOutcome(row);
        }
      }
    }
  };

  // 1단계: 상호+주소로 '그 가게'를 두 지도에서 동시에 찾는다(가장 정확).
  if (parsed.name) {
    await runBatch([
      { q: `${parsed.name} ${addresses[0]}`, source: 'photon' },
      { q: `${parsed.name} ${addresses[0]}`, source: 'nominatim' },
    ]);
  }
  // 2단계: 상호를 못 찾았으면 주소만으로 건물·도로 위치를 찾는다.
  if (!best || bestScore < 10) {
    await runBatch(addresses.slice(0, 2).map((a) => ({ q: a, source: 'photon' as const })));
  }

  // 3점 미만(이름·도로명·번지 중 아무것도 안 맞는 결과)은 엉뚱한 곳에 찍히므로 쓰지 않는다.
  if (best && bestScore >= 3) return best;

  // 마지막 폴백: 동/구 중심이라도 찾아 도·시 정중앙에 찍히지 않게 한다.
  const area = areaQueryFromAddress(addresses[0]);
  if (area) {
    try {
      const rows = await photonSearch(area, Math.min(GEO_TIMEOUT_MS, 3000), signal);
      const row = rows.find((r) => r.precision === 'area') || rows[0];
      if (row) return { ...toOutcome(row), precision: 'area', name: undefined };
    } catch {
      // ignore
    }
  }
  return null;
}
