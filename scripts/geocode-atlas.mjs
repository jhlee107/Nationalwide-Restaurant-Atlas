#!/usr/bin/env node
/**
 * 아틀라스 식당 좌표를 '주소 기준'으로 다시 잡는다.
 *
 * 왜: 기존 2,878곳의 좌표는 방송·기사에서 대략 찍은 값이라 상세창의 도로명 주소와
 * 핀이 수백 m~수 km 어긋났다. 주소(도로명)로 지오코딩한 좌표로 맞춘다.
 *
 * 쓰는 API: 카카오/다음 지도 검색(mapsearch) — 키 없이 동작하고, 도로명 주소
 * (`new_address`)와 건물 단위 좌표를 함께 준다. 네이버 별표 59곳은 이미 네이버
 * 정본 좌표가 있으므로 대상에서 뺀다.
 *
 * 매칭 순서(레코드마다 최대 3회 질의)
 *   1) 이름으로 검색 → ① 도로명+번지 완전 일치 ② 같은 시군구 + 이름 일치 ③ 같은 도로명 근접
 *   2) 1)이 실패하면 주소로 검색 → 그 주소에 있는 장소(건물 좌표)
 *   3) 그래도 없으면 "이름 + 주소"로 검색
 *
 * 가드: 한국 범위(33~39 / 124~132), 기존 좌표 대비 15km 초과 이동은 보류,
 *       주소의 시·군·구와 결과 주소의 시·군·구 불일치는 보류.
 *
 * 사용법
 *   node scripts/geocode-atlas.mjs                 # 이어서 실행(중간 저장)
 *   node scripts/geocode-atlas.mjs --max-seconds 240
 *   node scripts/geocode-atlas.mjs --limit 100 --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_PATH = path.join(ROOT, 'data/geocode-cache.json');
const RESULT_PATH = path.join(ROOT, 'data/geocode-results.json');

const argv = process.argv.slice(2);
const argValue = (name, fallback = null) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const MAX_SECONDS = Number(argValue('max-seconds', '240'));
const LIMIT = Number(argValue('limit', '0')) || Infinity;
const DRY_RUN = argv.includes('--dry-run');

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const REQUEST_GAP_MS = 170;

// ---------------------------------------------------------------- helpers
const KOREA = { minLat: 33, maxLat: 39, minLng: 124, maxLng: 132 };
const inKorea = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) &&
  lat >= KOREA.minLat && lat <= KOREA.maxLat && lng >= KOREA.minLng && lng <= KOREA.maxLng;

function haversine(aLat, aLng, bLat, bLng) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

// 시·도 표기 정규화 ('전남광주통합특별시' 같은 신표기, 카카오의 짧은 표기 '대구' 포함)
const SIDO_PREFIXES = [
  '서울특별시', '부산광역시', '대구광역시', '인천광역시', '광주광역시', '대전광역시',
  '울산광역시', '세종특별자치시', '경기도', '강원특별자치도', '강원도', '충청북도',
  '충청남도', '전북특별자치도', '전라북도', '전라남도', '경상북도', '경상남도',
  '제주특별자치도', '제주도', '전남광주통합특별시', '전남광주통합시',
];
const SIDO_SHORT_ONLY = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
const SIDO_SHORT = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천',
  광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종',
  경기도: '경기', 강원특별자치도: '강원', 강원도: '강원', 충청북도: '충북', 충청남도: '충남',
  전북특별자치도: '전북', 전라북도: '전북', 전라남도: '전남', 경상북도: '경북',
  경상남도: '경남', 제주특별자치도: '제주', 제주도: '제주',
  전남광주통합특별시: '광주', 전남광주통합시: '광주',
};

function stripSido(address) {
  let text = String(address || '').replace(/\s+/g, ' ').trim();
  for (const prefix of SIDO_PREFIXES) {
    if (text.startsWith(prefix)) return { rest: text.slice(prefix.length).trim(), sido: SIDO_SHORT[prefix] || prefix };
  }
  // 카카오·네이버는 '대구 중구 …'처럼 짧은 시·도로 쓴다. 단어 경계일 때만 뗀다
  // ('대구'가 '대구면' 같은 지명을 먹지 않도록 뒤가 공백인 경우만).
  for (const short of SIDO_SHORT_ONLY) {
    if (text === short) return { rest: '', sido: short };
    if (text.startsWith(`${short} `)) return { rest: text.slice(short.length).trim(), sido: short };
  }
  return { rest: text, sido: null };
}

/** '서울특별시 중구 창경궁로 62-29' → { sgg:'중구', road:'창경궁로', num:'62-29', key:'중구창경궁로62-29' }
 *  '익산대로70길 91'처럼 도로명 자리에 숫자가 들어간 경우도 도로명을 통째로 잡는다. */
function parseAddress(address) {
  const { rest, sido } = stripSido(address);
  const tokens = rest.split(' ').filter(Boolean);
  let sgg = null;
  let i = 0;
  if (tokens[0] && /^([가-힣]+?(?:시|군|구))$/.test(tokens[0])) {
    sgg = tokens[0];
    i = 1;
  }
  let road = null;
  let num = null;
  for (; i < tokens.length; i++) {
    const token = tokens[i];
    const next = tokens[i + 1];
    if (/(?:로|길)$/.test(token) && next && /^\d+(?:-\d+)?$/.test(next)) {
      road = token;
      num = next;
      break;
    }
  }
  if (!road) {
    const loose = rest.match(/([가-힣A-Za-z0-9·]+?(?:로|길))\s*(\d+(?:-\d+)?)/);
    if (loose) { road = loose[1]; num = loose[2]; }
  }
  return { sido, sgg, road, num, key: `${sgg || ''}${road || ''}${num || ''}` };
}

/** 도로명+번지 키만 비교('1층', 'B동 128호' 같은 부가 정보 무시). */
function addressKey(address) {
  const p = parseAddress(address);
  return p.road && p.num ? `${p.road}${p.num}` : null;
}

function canonName(name) {
  return String(name || '')
    .replace(/\(주\)|㈜|주식회사/g, '')
    .replace(/\s+/g, '')
    .replace(/(본점|본관|직영점|지점)$/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();
}

function nameSimilarity(a, b) {
  const x = canonName(a);
  const y = canonName(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.includes(y) || y.includes(x)) return 0.85;
  const bigrams = (s) => {
    const map = new Map();
    for (let i = 0; i < s.length - 1; i++) {
      const g = s.slice(i, i + 2);
      map.set(g, (map.get(g) || 0) + 1);
    }
    return map;
  };
  const ba = bigrams(x);
  const bb = bigrams(y);
  let inter = 0;
  let total = 0;
  for (const [g, n] of ba) { total += n; inter += Math.min(n, bb.get(g) || 0); }
  for (const [, n] of bb) total += n;
  return total ? (2 * inter) / total : 0;
}

// ---------------------------------------------------------------- dataset
async function loadCurrentDataset() {
  const entry = path.join(ROOT, '.tmp-geocode-entry.ts');
  const outfile = path.join(ROOT, '.tmp-geocode-entry.mjs');
  fs.writeFileSync(
    entry,
    `export { INITIAL_RESTAURANTS } from './src/data/restaurants';\nexport { NAVER_STARRED } from './src/data/naverStarred';\n`
  );
  await esbuild.build({
    entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'silent',
  });
  const mod = await import(`file://${outfile}?t=${Date.now()}`);
  fs.rmSync(entry, { force: true });
  fs.rmSync(outfile, { force: true });
  const starredIds = new Set((mod.NAVER_STARRED.places || []).map((p) => p.restaurantId));
  return mod.INITIAL_RESTAURANTS.map((r) => ({
    id: r.id,
    name: r.name,
    address: r.address,
    region: r.region,
    city: r.city,
    lat: r.coordinates.lat,
    lng: r.coordinates.lng,
    naver: starredIds.has(r.id),
  }));
}

// ---------------------------------------------------------------- kakao search
const cache = fs.existsSync(CACHE_PATH) ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8')) : {};
let networkRequests = 0;

function slimPlace(pl) {
  return {
    name: pl.name || '',
    lat: Number(pl.lat),
    lon: Number(pl.lon),
    road: pl.new_address || '',
    jibun: pl.address || '',
    category: [pl.cate_name_depth1, pl.cate_name_depth2, pl.last_cate_name].filter(Boolean).join('>'),
    id: pl.confirmid || '',
  };
}

async function kakaoSearch(query, page = 1) {
  const key = `${query.replace(/\s+/g, ' ').trim()}${page > 1 ? ` #p${page}` : ''}`;
  if (cache[key]) return { ...cache[key], cached: true };
  const url = `https://search.map.kakao.com/mapsearch/map.daum?q=${encodeURIComponent(
    query.replace(/\s+/g, ' ').trim()
  )}&callback=cb${page > 1 ? `&page=${page}` : ''}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      networkRequests += 1;
      const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://map.kakao.com/' } });
      const text = await res.text();
      const match = text.match(/^\/\*\*\/cb\(([\s\S]*)\)\s*;?\s*$/);
      if (res.ok && match) {
        const data = JSON.parse(match[1]);
        const entry = {
          at: new Date().toISOString(),
          places: (data.place || []).map(slimPlace).filter((p) => p.name),
          addresses: data.address || [],
        };
        cache[key] = entry;
        return { ...entry, cached: false };
      }
      // 차단/오류 — 잠시 쉬고 재시도
      await sleep(1500 * (attempt + 1));
    } catch {
      await sleep(1500 * (attempt + 1));
    }
  }
  return { at: new Date().toISOString(), places: [], addresses: [], failed: true, cached: false };
}

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

/** 캐시에 없어 실제로 요청했을 때만 간격을 둔다. */
async function ask(query, page = 1) {
  const r = await kakaoSearch(query, page);
  if (!r.cached) await sleep(REQUEST_GAP_MS);
  return r;
}

// ---------------------------------------------------------------- matching
const MAX_MOVE_M = 15000;

function pickFromPlaces(item, places) {
  const me = parseAddress(item.address);
  const myKey = me.road && me.num ? `${me.road}${me.num}` : null;
  const scored = places
    .filter((p) => inKorea(p.lat, p.lon))
    .map((p) => {
      const their = parseAddress(p.road || p.jibun);
      const sim = nameSimilarity(item.name, p.name);
      const d = haversine(item.lat, item.lng, p.lat, p.lon);
      const roadKey = p.road ? `${their.road || ''}${their.num || ''}` : null;
      const exactAddress = Boolean(myKey) && roadKey === myKey;
      const sameSgg = Boolean(me.sgg) && their.sgg === me.sgg;
      const sameRoad = Boolean(me.road) && their.road === me.road;
      return { p, their, sim, d, exactAddress, sameSgg, sameRoad };
    });

  // ① 도로명+번지 완전 일치 (이름이 비슷한 쪽 우선, 없으면 가장 가까운 쪽)
  const exact = scored.filter((c) => c.exactAddress && c.d <= MAX_MOVE_M);
  if (exact.length) {
    exact.sort((a, b) => b.sim - a.sim || a.d - b.d);
    return { ...exact[0], method: 'road-exact', confidence: 'high' };
  }
  // ② 같은 도로명 + 가까움 (번지 표기 차이·도로명 변경)
  const sameRoadNear = scored.filter((c) => c.sameRoad && c.d <= 1500);
  if (sameRoadNear.length) {
    sameRoadNear.sort((a, b) => b.sim - a.sim || a.d - b.d);
    if (sameRoadNear[0].sim >= 0.5) return { ...sameRoadNear[0], method: 'road-near', confidence: 'high' };
  }
  // ③ 이름 일치 + 같은 시·군·구 + 1.5km 이내
  const nameNear = scored.filter((c) => c.sim >= 0.8 && c.sameSgg && c.d <= 1500);
  if (nameNear.length) {
    nameNear.sort((a, b) => a.d - b.d);
    return { ...nameNear[0], method: 'name-sgg', confidence: 'medium' };
  }
  return null;
}

function pickFromAddressPlaces(item, places) {
  const me = parseAddress(item.address);
  const myKey = addressKey(item.address);
  const scored = places
    .filter((p) => inKorea(p.lat, p.lon))
    .map((p) => {
      const their = parseAddress(p.road || p.jibun);
      return {
        p,
        their,
        sim: nameSimilarity(item.name, p.name),
        d: haversine(item.lat, item.lng, p.lat, p.lon),
        key: addressKey(p.road || p.jibun),
      };
    })
    .filter((c) => c.d <= MAX_MOVE_M)
    // 주소로 찾은 결과는 반드시 '우리 주소의 도로명' 위에 있어야 한다.
    // (카카오 주소 검색은 없는 번지를 비슷한 다른 도로로 틀어 주기도 한다)
    .filter((c) => (myKey && c.key === myKey) || (me.road && c.their.road === me.road));
  if (!scored.length) return null;

  const sameAddr = scored.filter((c) => myKey && c.key === myKey);
  if (sameAddr.length) {
    sameAddr.sort((a, b) => b.sim - a.sim || a.d - b.d);
    const best = sameAddr[0];
    return {
      ...best,
      method: best.sim >= 0.5 ? 'addr-name' : 'addr-building',
      confidence: best.sim >= 0.5 ? 'high' : 'medium',
    };
  }
  // 같은 도로, 번지만 다른 경우 — 이름이 비슷할 때만
  const sameRoad = scored.filter((c) => c.sim >= 0.6 && c.d <= 1500);
  if (sameRoad.length) {
    sameRoad.sort((a, b) => b.sim - a.sim || a.d - b.d);
    return { ...sameRoad[0], method: 'addr-road', confidence: 'medium' };
  }
  return null;
}

/** 검색 결과 후보를 그대로 판정(가드 포함)해 결과 레코드를 만든다. */
// 행정구역 개편으로 이름이 바뀐 동급 구역 — 같은 곳으로 본다(2026.7 인천 개편 등).
const SGG_EQUIV = {
  인천: [['중구', '동구', '제물포구', '영종구'], ['서구', '서해구', '검단구']],
};

function sameSggUnit(me, their) {
  if (!me.sgg || !their.sgg) return true;
  if (me.sgg === their.sgg) return true;
  const groups = SGG_EQUIV[me.sido] || [];
  return groups.some((g) => g.includes(me.sgg) && g.includes(their.sgg));
}

function judge(item, matched, method, confidence, sim) {
  const me = parseAddress(item.address);
  const lat = matched.lat;
  const lng = matched.lon;
  const moved = haversine(item.lat, item.lng, lat, lng);
  const theirSgg = parseAddress(matched.road || matched.jibun || '').sgg;
  const guards = [];
  if (!inKorea(lat, lng)) guards.push('out-of-korea');
  if (moved > MAX_MOVE_M) guards.push('moved-over-15km');
  if (me.sgg && theirSgg && !sameSggUnit(me, { sgg: theirSgg, sido: parseAddress(matched.road || matched.jibun || '').sido }))
    guards.push('sgg-mismatch');
  return {
    id: item.id,
    name: item.name,
    address: item.address,
    region: item.region,
    prevLat: item.lat,
    prevLng: item.lng,
    searchedAt: new Date().toISOString(),
    status: guards.length ? 'hold' : 'applied',
    guards,
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    movedMeters: Math.round(moved),
    matchedName: matched.name,
    matchedAddress: matched.road || matched.jibun || '',
    matchedCategory: matched.category,
    method,
    confidence,
    nameSimilarity: Number((sim ?? nameSimilarity(item.name, matched.name)).toFixed(2)),
  };
}

/** 좌표는 이미 있는데 가드만 다시 계산(연산 고장으로 잘못 보류된 것 복구). */
function judgeStored(item, record) {
  return judge(
    item,
    {
      name: record.matchedName,
      lat: record.lat,
      lon: record.lng,
      road: record.matchedAddress,
      jibun: '',
      category: record.matchedCategory,
    },
    record.method,
    record.confidence,
    record.nameSimilarity
  );
}

// ---------------------------------------------------------------- main
const started = Date.now();
const overBudget = () => (Date.now() - started) / 1000 > MAX_SECONDS;

const dataset = await loadCurrentDataset();
const stored = fs.existsSync(RESULT_PATH) ? JSON.parse(fs.readFileSync(RESULT_PATH, 'utf8')) : {};
const results = {};
(function flatten(node) {
  for (const [key, value] of Object.entries(node || {})) {
    if (!value || typeof value !== 'object') continue;
    if (value.status) results[key] = value;
    else flatten(value);
  }
})(stored.records && typeof stored.records === 'object' ? stored.records : stored);
const pending = argv.includes('--force')
  ? dataset.filter((r) => !r.naver)
  : dataset.filter((r) => !r.naver && !results[r.id]);
console.log(`대상 ${dataset.length}곳 · 네이버 별표 ${dataset.filter((r) => r.naver).length}곳 제외 · 남은 ${pending.length}곳`);

const RECHECK = argv.includes('--recheck');
const RETRY = argv.includes('--retry');

let done = 0;
let saveCounter = 0;

function save() {
  if (DRY_RUN) return;
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache));
  fs.writeFileSync(
    RESULT_PATH,
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      total: dataset.length,
      records: results,
    }, null, 1)
  );
}

// --- 복구 모드: 이미 매칭된 결과의 가드만 새 파서로 다시 계산
if (RECHECK) {
  let changed = 0;
  for (const item of dataset) {
    const r = results[item.id];
    if (!r || r.status !== 'hold' || !r.matchedName) continue;
    const next = judgeStored(item, r);
    if (next.status !== r.status) {
      results[item.id] = next;
      changed += 1;
    } else {
      results[item.id] = { ...next, guards: r.guards };
    }
  }
  save();
  console.log(`가드 재계산: 보류→반영 ${changed}곳`);
  process.exit(0);
}

// --- 재시도 모드: 매칭 실패한 곳에 질의 변형을 더해 본다
const retryTargets = RETRY
  ? dataset.filter((r) => !r.naver && results[r.id] && results[r.id].status === 'no-match')
  : [];
console.log(`재시도 대상 ${retryTargets.length}곳`);

for (const item of retryTargets) {
  if (overBudget() || done >= LIMIT) break;
  const p = parseAddress(item.address);
  const rawDong = (item.city || '').split(' ').filter(Boolean).pop() || '';
  // '사상구'처럼 시·군·구 이름이 시내 마지막 토큰으로 온 경우는 동 근거로 쓰지 않는다.
  const dong = /(동|읍|면|가|리)$/.test(rawDong) && rawDong !== p.sgg ? rawDong : '';
  const variants = [
    p.sgg ? `${item.name} ${p.sgg}` : null,
    dong && dong !== p.sgg ? `${item.name} ${dong}` : null,
    p.road && p.num ? `${p.road} ${p.num}` : null,
    p.road || null,
  ].filter(Boolean);

  let match = null;
  for (const variant of variants) {
    if (overBudget()) break;
    const r = await ask(variant);
    match = pickFromPlaces(item, r.places) || pickFromAddressPlaces(item, r.places);
    if (!match) {
      for (const pl of r.places) {
        if (!inKorea(pl.lat, pl.lon)) continue;
        const sim = nameSimilarity(item.name, pl.name);
        const d = haversine(item.lat, item.lng, pl.lat, pl.lon);
        const their = parseAddress(pl.road || pl.jibun);
        const sameSgg = p.sgg && their.sgg === p.sgg;
        const dongHit = Boolean(dong) && (pl.jibun || '').includes(dong);
        const roadHit = Boolean(p.road) && their.road === p.road;
        // 이름만 같은 다른 지점으로 튀지 않도록, 주소 근거(같은 도로/같은 동)나 가까운 거리를 함께 본다.
        const strong = sim >= 0.9 && (roadHit || dongHit) && d <= MAX_MOVE_M;
        const near = sim >= 0.9 && d <= 1500;
        const soft = sim >= 0.85 && dongHit && d <= MAX_MOVE_M;
        if (sameSgg && (strong || near || soft)) {
          match = { p: pl, sim, method: 'retry-name', confidence: strong ? 'high' : 'medium' };
          break;
        }
      }
    }
    if (match) break;
  }

  if (match) {
    results[item.id] = judge(item, match.p, match.method, match.confidence, match.sim);
  } else {
    results[item.id] = { ...results[item.id], retriedAt: new Date().toISOString() };
  }
  done += 1;
  if (++saveCounter % 40 === 0) save();
}
save();
if (RETRY) {
  const all = Object.values(results);
  console.log(
    `재시도 ${done}곳 · applied ${all.filter((r) => r.status === 'applied').length} · ` +
      `hold ${all.filter((r) => r.status === 'hold').length} · no-match ${all.filter((r) => r.status === 'no-match').length} · ` +
      `요청 ${networkRequests}회 · ${Math.round((Date.now() - started) / 1000)}s`
  );
  process.exit(0);
}


for (const item of pending) {
  if (overBudget() || done >= LIMIT) break;
  const p = parseAddress(item.address);

  let match = null;
  // 1) 이름 검색 — '본점' 같은 꼬리표를 떼고 한 번 더
  const variants = [item.name, item.name.replace(/\s*(본점|본관|직영점|지점)$/, '')].filter(
    (v, i, arr) => v && arr.indexOf(v) === i
  );
  for (const variant of variants) {
    const byName = await ask(variant);
    match = pickFromPlaces(item, byName.places);
    if (!match && byName.places.length >= 15) {
      const page2 = await ask(variant, 2);
      match = pickFromPlaces(item, page2.places);
    }
    if (match) break;
  }

  // 2) 주소 검색
  if (!match) {
    const byAddr = await ask(item.address);
    match = pickFromAddressPlaces(item, byAddr.places);
  }
  // 3) 이름 + 주소
  if (!match) {
    const both = await ask(`${item.name} ${item.address}`);
    match = pickFromPlaces(item, both.places) || pickFromAddressPlaces(item, both.places);
  }

  if (!match) {
    results[item.id] = {
      id: item.id, name: item.name, address: item.address, region: item.region,
      prevLat: item.lat, prevLng: item.lng, searchedAt: new Date().toISOString(),
      status: 'no-match',
    };
    done += 1;
    if (++saveCounter % 40 === 0) save();
    continue;
  }

  results[item.id] = judge(item, match.p, match.method, match.confidence, match.sim);
  done += 1;
  if (++saveCounter % 40 === 0) save();
}

save();

const all = Object.values(results);
const stat = (s) => all.filter((r) => r.status === s).length;
console.log(
  `이번 실행 ${done}곳 · 누적 ${all.length}/${dataset.length - dataset.filter((r) => r.naver).length} · ` +
    `applied ${stat('applied')} · hold ${stat('hold')} · no-match ${stat('no-match')} · 요청 ${networkRequests}회 · ` +
    `${Math.round((Date.now() - started) / 1000)}s`
);
