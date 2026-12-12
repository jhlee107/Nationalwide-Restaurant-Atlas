#!/usr/bin/env node
/**
 * 네이버 지도 저장(별표) 목록 → 전국 맛집 아틀라스 동기화
 *
 * 사용법
 *   node scripts/sync-naver-bookmarks.mjs                  # data/naver-bookmarks.json 사용
 *   node scripts/sync-naver-bookmarks.mjs --input data/naver-bookmarks.json
 *   node scripts/sync-naver-bookmarks.mjs --check          # 반영 없이 미리보기만
 *
 * 입력 형식(data/naver-bookmarks.json)
 *   { "syncedAt": "...", "places": [ { name, folder, address, roadAddress, category, lat, lng, memo, placeUrl, placeId } ] }
 *   또는 { "folders": [ { "name": "맛집", "places": [ ... ] } ] }
 *   또는 위 place 배열만 있는 JSON 배열
 *   .txt/.tsv 파일이면 "이름 | 주소 | 업종" 줄 목록으로 읽는다("# 폴더: 이름" 헤더 지원).
 *
 * 동작
 *   - 매번 입력 전체를 기준으로 다시 계산한다(스냅샷). 목록에서 빠진 곳은 결과에서도 빠진다.
 *   - 이름 + 좌표/주소로 기존 2,800곳과 매칭 → restaurantId만 연결(중복 등록 없음)
 *   - 기존에 없으면 새 Restaurant 레코드를 만들어 함께 기록
 *   - 매칭된 곳도 네이버 좌표·도로명 주소를 정본으로 쓴다.
 *     레코드의 lat/lng/roadAddress 가 곧 지도에 그릴 좌표이고, 앱(atlasData.ts)이
 *     원본 아틀라스 좌표를 이 값으로 바꿔 끼운다(핀·주소·네이버 지도 링크가 같은 곳을 가리키게).
 *     기존 좌표에서 얼마나 옮겼는지는 report 의 movedMeters / atlasBefore 에 남는다.
 *   - 결과: src/data/naverStarred.ts (+ data/naver-sync-report.json)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argOf = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const INPUT = path.resolve(ROOT, argOf('--input', 'data/naver-bookmarks.json'));
const OUT = path.resolve(ROOT, argOf('--out', 'src/data/naverStarred.ts'));
const REPORT = path.resolve(ROOT, argOf('--report', 'data/naver-sync-report.json'));
const CHECK_ONLY = args.includes('--check');
const NO_GEOCODE = args.includes('--no-geocode');

const WRITER = '포르코';

// ---------------------------------------------------------------- utilities
const hashId = (s) => {
  let h = 0;
  for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
};

const norm = (s) => String(s || '').replace(/\s+/g, '').replace(/본점$/, '').toLowerCase();

function haversine(a, b) {
  if (!a || !b) return Infinity;
  if (![a.lat, a.lng, b.lat, b.lng].every((v) => typeof v === 'number' && Number.isFinite(v))) {
    return Infinity;
  }
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

const FOOD = /음식점|한식|중식|일식|양식|분식|고기|갈비|국밥|냉면|국수|횟집|초밥|스시|치킨|피자|버거|파스타|라멘|우동|돈까스|돈가스|만두|떡볶이|카페|베이커리|빵|디저트|주점|포차|이자카야|호프|막걸리|restaurant|cafe|fast_food|bakery|food_court|bar|ice_cream/;
const NONFOOD = /주차장|호텔|모텔|펜션|리조트|숙박|캠핑|공원|해수욕장|박물관|미술관|전시관|도서관|약국|치과|한의원|마트|슈퍼|편의점|백화점|아울렛|쇼핑|미용실|헤어|네일|주유소|충전소|세차|정비|은행|우체국|주민센터|구청|시청|학교|학원|부동산|공인중개|헬스|필라테스|골프|수영장|볼링|당구|노래방|PC방|영화관|극장|교회|성당|사찰|터미널|공항|항구|선착장/;

const isFood = (name, category) => {
  const text = `${name} ${category || ''}`;
  if (FOOD.test(text)) return true;
  return !NONFOOD.test(text);
};

function guessCategory(text) {
  if (/카페|베이커리|빵|디저트|케이크|도넛|커피|아이스크림|떡|문화공간|갤러리|카페테리아/.test(text))
    return '베이커리·디저트';
  if (/횟집|회|해물|해산|초밥|스시|오마카세|장어|조개|대게|꽃게|생선|물회|아귀|복어|낙지/.test(text)) return '해산물';
  if (/면|국수|냉면|막국수|칼국수|라면|라멘|우동|파스타|짬뽕|짜장|소바|쌀국수/.test(text)) return '면·국수';
  if (/중식|중국집|분식|떡볶이|만두|김밥|순대|돈까스|돈가스|타코|버거|피자|양식|일식/.test(text)) return '중식·분식';
  if (/국밥|설렁탕|곰탕|순대국|해장국|감자탕|삼계탕|추어탕|갈비탕|찌개|전골|샤브/.test(text)) return '국밥·탕';
  if (/고기|갈비|삼겹|한우|소고기|돼지|곱창|막창|대창|양고기|불고기|숯불|구이|닭갈비|바비큐|오리|족발|보쌈/.test(text)) return '구이·고기';
  return '한식·향토';
}

const PROVINCE_KEYWORDS = [
  ['seoul', ['서울', '강남구', '서초구', '마포구', '종로구', '용산구', '성동구', '송파구', '영등포구']],
  ['busan', ['부산']],
  ['incheon', ['인천']],
  ['daegu', ['대구']],
  ['daejeon', ['대전']],
  ['gwangju', ['광주']],
  ['ulsan', ['울산']],
  ['sejong', ['세종']],
  ['jeju', ['제주', '서귀포']],
  ['gyeonggi', ['경기', '수원', '성남', '용인', '고양', '화성', '부천', '시흥', '안산', '안양', '평택', '파주', '김포', '남양주', '김포', '하남', '광명', '군포']],
  ['gangwon', ['강원', '춘천', '원주', '강릉', '속초', '평창', '양양']],
  ['chungbuk', ['충북', '청주', '충주', '제천']],
  ['chungnam', ['충남', '천안', '아산', '서산', '당진', '홍성']],
  ['jeonbuk', ['전북', '전주', '군산', '익산', '남원']],
  ['jeonnam', ['전남', '목포', '여수', '순천', '나주', '광양']],
  ['gyeongbuk', ['경북', '포항', '경주', '안동', '구미', '경산']],
  ['gyeongnam', ['경남', '창원', '진주', '통영', '김해', '거제', '양산']],
];

/**
 * 2026년 전남·광주 통합으로 주소가 '전남광주통합특별시 …'(도로명은 '전남광주 …')로 온다.
 * 광주 자치구는 광주광역시로, 나머지(목포·여수 등 전남 시·군)는 전남으로 되돌려 판정한다.
 */
const normalizeRegionText = (text) =>
  String(text || '')
    .replace(/전남광주(?:통합특별시)?\s*(광주|동구|서구|남구|북구|광산구)/, '광주광역시 $1')
    .replace(/전남광주(?:통합특별시)?/, '전남');

/**
 * 주소 앞머리의 시·도를 먼저 본다. '경기도 광주시'(경기)와 '광주광역시'(광주),
 * '전남 목포시'(전남)처럼 시·군 이름이 다른 시·도 이름을 품은 경우를 가른다.
 */
const PROVINCE_PREFIX = [
  ['seoul', /^서울/],
  ['busan', /^부산/],
  ['daegu', /^대구/],
  ['incheon', /^인천/],
  ['gwangju', /^광주/],
  ['daejeon', /^대전/],
  ['ulsan', /^울산/],
  ['sejong', /^세종/],
  ['gyeonggi', /^경기/],
  ['gangwon', /^강원/],
  ['chungbuk', /^충북|^충청북도/],
  ['chungnam', /^충남|^충청남도/],
  ['jeonbuk', /^전북|^전라북도/],
  ['jeonnam', /^전남|^전라남도/],
  ['gyeongbuk', /^경북|^경상북도/],
  ['gyeongnam', /^경남|^경상남도/],
  ['jeju', /^제주/],
];

const matchRegionInText = (text) => {
  const t = normalizeRegionText(text).trim();
  for (const [code, re] of PROVINCE_PREFIX) if (re.test(t)) return code;
  for (const [code, kws] of PROVINCE_KEYWORDS) if (kws.some((k) => t.includes(k))) return code;
  return null;
};
const guessRegionFromText = (text) => matchRegionInText(text) || 'seoul';

// ---------------------------------------------------------------- input
function readInput(file) {
  if (!fs.existsSync(file)) {
    console.error(`입력 파일이 없습니다: ${path.relative(ROOT, file)}`);
    console.error('네이버 지도 저장 목록을 data/naver-bookmarks.json 으로 저장한 뒤 다시 실행하세요.');
    process.exit(2);
  }
  const raw = fs.readFileSync(file, 'utf8').trim();
  if (!raw) return { syncedAt: new Date().toISOString(), places: [] };

  if (!file.toLowerCase().endsWith('.json')) {
    // text/tsv: "# 폴더: 이름" 헤더 + "이름 | 주소 | 업종" 줄
    let folder = '';
    const places = [];
    const isAddressLine = (t) =>
      /(?:특별시|광역시|특별자치시|도|시|군|구)\s+\S+/.test(t) && /로|길|동|읍|면/.test(t);
    const isCategoryLine = (t) =>
      /^[가-힣A-Za-z&·\s]+(?:>|›)/.test(t) ||
      /^(음식점|카페|베이커리|주점|한식|중식|일식|양식|분식|치킨|고기|국밥|해산물|디저트|술집)$/.test(t.trim());

    for (const line of raw.split(/\r?\n/)) {
      const t = line.trim();
      if (!t) continue;
      const folderMatch = t.match(/^#\s*(?:폴더|folder)\s*[:：]\s*(.+)$/i);
      if (folderMatch) {
        folder = folderMatch[1].trim();
        continue;
      }
      if (t.startsWith('#')) continue;

      if (/\t|\s\|\s|,/.test(t)) {
        const cols = t.split(/\t|\s*\|\s*|\s*,\s*/).map((c) => c.trim());
        const name = cols[0];
        if (!name) continue;
        places.push({
          name,
          folder,
          address: cols[1] || '',
          category: cols[2] || '',
          memo: cols[3] || '',
        });
        continue;
      }

      // 구분자 없는 목록(앱·웹에서 그대로 복사한 경우): 이름 / 업종 / 주소 줄을 묶는다.
      if (isAddressLine(t) || isCategoryLine(t)) {
        const last = places[places.length - 1];
        if (last) {
          if (isAddressLine(t) && !last.address) last.address = t;
          else if (isCategoryLine(t) && !last.category) last.category = t;
          else if (isAddressLine(t) && last.address) last.address += ` ${t}`;
        }
        continue;
      }
      places.push({ name: t, folder, address: '', category: '', memo: '' });
    }
    return { syncedAt: new Date().toISOString(), places };
  }

  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) return { syncedAt: new Date().toISOString(), places: parsed };
  if (Array.isArray(parsed.places)) {
    return { syncedAt: parsed.syncedAt || new Date().toISOString(), places: parsed.places };
  }
  if (Array.isArray(parsed.folders)) {
    const places = [];
    for (const f of parsed.folders) {
      for (const p of f.places || []) places.push({ ...p, folder: p.folder || f.name });
    }
    return { syncedAt: parsed.syncedAt || new Date().toISOString(), places };
  }
  if (Array.isArray(parsed.bookmarkList)) {
    return { syncedAt: new Date().toISOString(), places: parsed.bookmarkList };
  }
  throw new Error('입력 JSON에서 places/folders 배열을 찾지 못했습니다.');
}

function normalizePlace(p) {
  const lat = Number(p.lat ?? p.y ?? p.py ?? p.coordinates?.lat);
  const lng = Number(p.lng ?? p.x ?? p.px ?? p.coordinates?.lng);
  const name = String(p.name || p.title || p.placeName || '').trim();
  return {
    placeId: String(p.placeId || p.id || '').trim(),
    name,
    folder: String(p.folder || p.folderName || '').trim(),
    address: String(p.address || p.roadAddress || p.addr || '').trim(),
    roadAddress: String(p.roadAddress || '').trim(),
    category: String(p.category || p.mcidName || p.type || '').trim(),
    memo: String(p.memo || p.description || '').trim(),
    placeUrl: String(p.placeUrl || p.url || '').trim(),
    lat: Number.isFinite(lat) && lat > 32 && lat < 39 ? lat : undefined,
    lng: Number.isFinite(lng) && lng > 124 && lng < 133 ? lng : undefined,
  };
}

// ---------------------------------------------------------------- atlas data
async function loadAtlas() {
  const entry = path.join(ROOT, '.tmp-atlas-entry.ts');
  fs.writeFileSync(
    entry,
    `export { INITIAL_RESTAURANTS } from './src/data/restaurants';\nexport { REGIONS, findNearestRegion } from './src/data/koreaMap';\n`
  );
  const outfile = path.join(ROOT, '.tmp-atlas-entry.mjs');
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'silent',
  });
  const mod = await import(`${pathToFileURL(outfile)}?t=${Date.now()}`);
  fs.rmSync(entry, { force: true });
  return mod;
}

function pathToFileURL(p) {
  return new URL(`file://${p}`);
}

// ---------------------------------------------------------------- main
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 좌표가 없는 곳(붙여넣기 목록)은 Photon → Nominatim 순서로 지오코딩한다. */
async function geocode(place) {
  const q = [place.name, place.address].filter(Boolean).join(' ').trim();
  if (!q) return null;
  try {
    const url = new URL('https://photon.komoot.io/api/');
    url.searchParams.set('q', q);
    url.searchParams.set('limit', '1');
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json', 'User-Agent': 'korea-food-atlas-sync/1.0' },
    });
    if (res.ok) {
      const data = await res.json();
      const f = data?.features?.[0];
      const lng = Number(f?.geometry?.coordinates?.[0]);
      const lat = Number(f?.geometry?.coordinates?.[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat > 32 && lat < 39 && lng > 124 && lng < 133) {
        return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, source: 'photon' };
      }
    }
  } catch {
    // fall through to Nominatim
  }
  await sleep(1100);
  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', q);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('countrycodes', 'kr');
    url.searchParams.set('limit', '1');
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json', 'User-Agent': 'korea-food-atlas-sync/1.0 (jhlee107@gmail.com)' },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    const lat = Number(row?.lat);
    const lng = Number(row?.lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, source: 'nominatim' };
    }
  } catch {
    return null;
  }
  return null;
}

const input = readInput(INPUT);
const normalized = input.places.map(normalizePlace).filter((p) => p.name);

if (!NO_GEOCODE) {
  const missing = normalized.filter((p) => !p.lat || !p.lng);
  if (missing.length) {
    console.log(`좌표 없는 장소 ${missing.length}곳을 지오코딩합니다…`);
    for (const p of missing) {
      const hit = await geocode(p);
      if (hit) {
        p.lat = hit.lat;
        p.lng = hit.lng;
        p.geocoded = hit.source;
      }
      await sleep(400);
    }
    const filled = missing.filter((p) => p.lat && p.lng).length;
    console.log(`지오코딩 완료: ${filled}/${missing.length}`);
  }
}

const { INITIAL_RESTAURANTS, REGIONS, findNearestRegion } = await loadAtlas();

const byName = new Map();
for (const r of INITIAL_RESTAURANTS) {
  const k = norm(r.name);
  if (!byName.has(k)) byName.set(k, []);
  byName.get(k).push(r);
}

const byId = new Map();
const placesOut = [];
const skipped = [];
const duplicates = new Map(); // 같은 장소가 여러 폴더에 있는 경우

for (const p of normalized) {
  const food = isFood(p.name, p.category);
  const folder = p.folder || '네이버 별표';
  const key = p.placeId || `${norm(p.name)}:${p.lat ?? ''}:${p.lng ?? ''}`;

  if (duplicates.has(key)) {
    const existing = duplicates.get(key);
    if (!existing.folderNames.includes(folder)) existing.folderNames.push(folder);
    continue;
  }

  if (!food) {
    skipped.push({ name: p.name, folder, reason: '식당 아님', category: p.category });
    continue;
  }

  const candidates = byName.get(norm(p.name)) || [];
  const coords = p.lat && p.lng ? { lat: p.lat, lng: p.lng } : null;
  let matched = null;
  if (candidates.length === 1 && !coords) matched = candidates[0];
  if (candidates.length >= 1 && coords) {
    matched =
      candidates
        .map((c) => ({ c, d: haversine(coords, c.coordinates) }))
        .sort((a, b) => a.d - b.d)
        .find((x) => x.d < 900)?.c || null;
  }
  if (!matched && candidates.length >= 1) {
    const region = coords ? findNearestRegion(coords.lat, coords.lng) : guessRegionFromText(p.address);
    // 좌표가 있으면 같은 시·도의 동명 식당이라도 10km 넘게 떨어지면 다른 집으로 본다.
    const near = candidates.find(
      (c) => c.region === region && (!coords || haversine(coords, c.coordinates) < 10000)
    );
    matched = near || null;
  }

  // 매칭된 곳: 네이버 좌표가 정본. 기존 아틀라스 좌표와 얼마나 달랐는지 남긴다.
  const movedMeters =
    matched && coords ? Math.round(haversine(coords, matched.coordinates)) : undefined;

  // 주소가 있으면 주소의 시·도를 우선하고, 없을 때만 좌표 최근접으로 판정한다.
  const regionCode =
    matchRegionInText(p.address) ||
    (coords ? findNearestRegion(coords.lat, coords.lng) : guessRegionFromText(p.address));
  const regionMeta = REGIONS[regionCode];

  const record = {
    placeId: key,
    name: p.name,
    folder: folder,
    folderNames: [folder],
    // '전남광주통합특별시 목포시 …' 같은 2026년 표기는 화면에서 '전남 목포시 …'로 되돌린다.
    address: normalizeRegionText(p.address),
    roadAddress: p.roadAddress ? normalizeRegionText(p.roadAddress) : undefined,
    category: p.category || undefined,
    lat: p.lat,
    lng: p.lng,
    memo: p.memo || undefined,
    placeUrl:
      p.placeUrl ||
      (p.placeId ? `https://map.naver.com/p/entry/place/${p.placeId}` : undefined),
    restaurantId: matched ? matched.id : `naver-${hashId(key)}`,
    isNew: !matched,
    ...(matched
      ? {
          movedMeters,
          atlasBefore: {
            lat: matched.coordinates?.lat,
            lng: matched.coordinates?.lng,
            address: matched.address,
          },
        }
      : {}),
    restaurant: matched
      ? undefined
      : {
          id: `naver-${hashId(key)}`,
          name: p.name,
          region: regionCode,
          city: (p.address.match(/([가-힣]+(?:시|군|구))/) || [])[1] || regionMeta.shortName,
          category: guessCategory(`${p.category || ''} ${p.name}`),
          signatureMenu: '대표 메뉴',
          priceRange: '매장 확인',
          priceTier: 2,
          rating: 4.5,
          coordinates: { lat: p.lat ?? regionMeta.center.lat, lng: p.lng ?? regionMeta.center.lng },
          address: p.address || `${regionMeta.name} (네이버 지도 저장)`,
          hours: '매장 확인',
          closedDays: '정보 없음',
          story: p.memo || `네이버 지도 '${folder}' 폴더에 저장한 맛집입니다.`,
          tags: [folder, '네이버별표'],
          bestSeason: '사계절',
          tvCount: 1,
          tvShows: [],
          isCustom: true,
          createdAt: new Date().toISOString(),
          addedBy: WRITER,
          addedAt: new Date().toISOString(),
        },
  };

  duplicates.set(key, record);
  placesOut.push(record);
}

// 폴더 요약
const folderCounts = new Map();
for (const p of placesOut) {
  for (const f of p.folderNames) folderCounts.set(f, (folderCounts.get(f) || 0) + 1);
}
const folders = [...folderCounts.entries()]
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => b.count - a.count);

const file = {
  syncedAt: input.syncedAt,
  source: path.basename(INPUT),
  folders,
  places: placesOut,
};

const matchedCount = placesOut.filter((p) => !p.isNew).length;
const newCount = placesOut.filter((p) => p.isNew).length;
const moved = placesOut
  .filter((p) => !p.isNew && typeof p.movedMeters === 'number' && p.movedMeters >= 10)
  .sort((a, b) => b.movedMeters - a.movedMeters);

const header = `import { Restaurant } from '../types';

/**
 * 네이버 지도 저장(별표) 목록에서 가져온 맛집.
 *
 * 이 파일은 \`scripts/sync-naver-bookmarks.mjs\`가 자동으로 다시 씁니다. 손으로 고치지 마세요.
 * 마지막 동기화: ${file.syncedAt} · 원본: ${file.source}
 * 폴더: ${folders.map((f) => `${f.name}(${f.count})`).join(', ') || '없음'}
 * 총 ${placesOut.length}곳 (기존 데이터 매칭 ${matchedCount} · 신규 ${newCount})
 */
export interface NaverStarredPlace {
  placeId: string;
  name: string;
  folder: string;
  folderNames: string[];
  address: string;
  roadAddress?: string;
  category?: string;
  /** 네이버 지도가 준 좌표(WGS84). 매칭된 기존 식당도 이 좌표로 그린다. */
  lat?: number;
  lng?: number;
  memo?: string;
  placeUrl?: string;
  restaurantId: string;
  isNew: boolean;
  /** 기존 아틀라스 좌표에서 네이버 좌표로 옮긴 거리(m). 매칭된 곳만. */
  movedMeters?: number;
  /** 옮기기 전 아틀라스 좌표·주소(되돌릴 때 참고). */
  atlasBefore?: { lat?: number; lng?: number; address?: string };
  restaurant?: Restaurant;
}

export interface NaverStarredFile {
  syncedAt: string;
  source: string;
  folders: { name: string; count: number }[];
  places: NaverStarredPlace[];
}

export const NAVER_STARRED: NaverStarredFile = `;

const body = JSON.stringify(file, null, 2) + ';\n';

console.log(`입력: ${path.relative(ROOT, INPUT)} · 장소 ${normalized.length}곳`);
console.log(`반영: ${placesOut.length}곳 (기존 매칭 ${matchedCount} · 신규 ${newCount})`);
if (folders.length) console.log(`폴더: ${folders.map((f) => `${f.name}(${f.count})`).join(', ')}`);
if (skipped.length) console.log(`제외(식당 아님): ${skipped.length}곳 — ${skipped.slice(0, 5).map((s) => s.name).join(', ')}${skipped.length > 5 ? ' …' : ''}`);
if (moved.length) {
  console.log(
    `좌표 정렬(매칭 ${matchedCount}곳 중 ${moved.length}곳): ${moved
      .map((p) => `${p.name} ${p.movedMeters}m`)
      .join(', ')}`
  );
} else if (matchedCount) {
  console.log(`좌표 정렬: 매칭 ${matchedCount}곳 모두 기존 좌표와 10m 이내`);
}

const report = {
  syncedAt: file.syncedAt,
  input: path.relative(ROOT, INPUT),
  total: placesOut.length,
  matched: matchedCount,
  added: newCount,
  folders,
  skipped,
  places: placesOut.map((p) => ({
    name: p.name,
    folder: p.folder,
    restaurantId: p.restaurantId,
    isNew: p.isNew,
    hasCoords: Boolean(p.lat && p.lng),
    movedMeters: p.movedMeters,
    atlasBefore: p.atlasBefore,
  })),
};

if (CHECK_ONLY) {
  console.log('(--check) 파일을 쓰지 않았습니다.');
} else {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, header + body);
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log(`기록: ${path.relative(ROOT, OUT)} · ${path.relative(ROOT, REPORT)}`);
}
