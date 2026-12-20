#!/usr/bin/env node
/**
 * 지도 핀·주소 정합성 점검 — 네이버 별표 59곳이 '화면에 실제로 그려지는 좌표'로
 * 네이버 지도 좌표와 같은 곳을 가리키는지 확인한다.
 *
 * 사용법
 *   npm run check:coords          # data/naver-bookmarks.json + 앱 병합 결과 대조
 *   node scripts/check-map-alignment.mjs --verbose
 *
 * 확인 항목
 *   1) 별표 전부에 좌표가 있고, 위경도가 뒤집히지 않았는가(한국 범위 33–39 / 124–132)
 *   2) 앱 병합 결과(atlasData.loadAtlasDataset)의 좌표 == 네이버 좌표 (허용 오차 1m)
 *      — 매칭된 기존 식당이 아틀라스 옛 좌표로 남아 핀과 네이버 주소가 어긋나는 회귀를 막는다.
 *   3) 매칭된 곳의 주소가 네이버 도로명 주소와 같은가
 *   4) 기존 2,878곳의 좌표 중복(같은 좌표에 여러 집)·범위 이탈 요약
 *
 * 실패(1) 조건: 1)·2) 위반이 하나라도 있으면 exit 1.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const BOOKMARKS = path.join(ROOT, 'data/naver-bookmarks.json');

const fail = [];
const warn = [];

function haversine(a, b) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

const inKorea = (lat, lng) =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat > 33 &&
  lat < 38.7 &&
  lng > 124 &&
  lng < 132;

async function loadDataset() {
  const entry = path.join(ROOT, '.tmp-check-entry.ts');
  fs.writeFileSync(
    entry,
    `export { loadAtlasDataset } from './src/data/atlasData';\nexport { NAVER_STARRED } from './src/data/naverStarred';\n`
  );
  const outfile = path.join(ROOT, '.tmp-check-entry.mjs');
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'silent',
  });
  const mod = await import(`${new URL(`file://${outfile}`)}?t=${Date.now()}`);
  fs.rmSync(entry, { force: true });
  fs.rmSync(outfile, { force: true });
  return mod;
}

const bookmarks = fs.existsSync(BOOKMARKS)
  ? JSON.parse(fs.readFileSync(BOOKMARKS, 'utf8'))
  : { places: [] };
const mod = await loadDataset();
const { restaurants } = await mod.loadAtlasDataset();
const byId = new Map(restaurants.map((r) => [r.id, r]));

console.log(`데이터: 맛집 ${restaurants.length.toLocaleString()}곳 · 네이버 별표 ${mod.NAVER_STARRED.places.length}곳`);

// 1) 입력 좌표 자체 점검
let noCoord = 0;
for (const p of bookmarks.places) {
  if (!inKorea(p.lat, p.lng)) {
    noCoord += 1;
    fail.push(`좌표 없음/범위 밖: ${p.name} (${p.lat}, ${p.lng}) — ${p.roadAddress || p.address}`);
  }
}
console.log(`1) 네이버 입력 좌표: ${bookmarks.places.length - noCoord}/${bookmarks.places.length} 정상`);

// 2)·3) 화면에 그려지는 좌표·주소가 네이버와 같은가
let aligned = 0;
let addressSame = 0;
const worst = [];
for (const p of mod.NAVER_STARRED.places) {
  const r = byId.get(p.restaurantId);
  if (!r) {
    fail.push(`화면 데이터에 없음: ${p.name} (${p.restaurantId})`);
    continue;
  }
  const d = haversine(p, r.coordinates);
  if (d <= 1) aligned += 1;
  else {
    worst.push({ name: p.name, d: Math.round(d), rendered: r.coordinates, naver: { lat: p.lat, lng: p.lng } });
    fail.push(
      `좌표 미정렬: ${p.name} 화면(${r.coordinates.lat}, ${r.coordinates.lng}) ≠ 네이버(${p.lat}, ${p.lng}) ${Math.round(d)}m`
    );
  }
  if (!p.isNew) {
    const want = p.roadAddress || p.address || '';
    if (want && r.address === want) addressSame += 1;
    else warn.push(`주소 불일치(매칭): ${p.name} 화면 '${r.address}' ≠ 네이버 '${want}'`);
  }
}
console.log(`2) 화면 좌표 = 네이버 좌표: ${aligned}/${mod.NAVER_STARRED.places.length}`);
const matched = mod.NAVER_STARRED.places.filter((p) => !p.isNew).length;
console.log(`3) 매칭 ${matched}곳의 주소 = 네이버 도로명 주소: ${addressSame}/${matched}`);

// 4) 기존 데이터 구조 점검
const coordKey = (r) => `${r.coordinates.lat.toFixed(5)},${r.coordinates.lng.toFixed(5)}`;
const groups = new Map();
for (const r of restaurants) {
  const k = coordKey(r);
  groups.set(k, (groups.get(k) || 0) + 1);
}
const dupGroups = [...groups.values()].filter((n) => n > 1).length;
const outOfBounds = restaurants.filter((r) => !inKorea(r.coordinates.lat, r.coordinates.lng)).length;
console.log(
  `4) 전체: 같은 좌표에 겹친 그룹 ${dupGroups}개 · 좌표 범위 이탈 ${outOfBounds}곳 · 고유 좌표 ${groups.size}/${restaurants.length}`
);

// 5) 기존 2,878곳 주소 기준 지오코딩(data/geocode-results.json) 반영 확인
const GEOCODE = path.join(ROOT, 'data/geocode-results.json');
if (fs.existsSync(GEOCODE)) {
  const geo = JSON.parse(fs.readFileSync(GEOCODE, 'utf8')).records;
  const applied = Object.entries(geo).filter(([, r]) => r.status === 'applied');
  // 네이버 별표와 매칭된 식당은 네이버 좌표가 정본이므로(2항에서 확인) 지오코딩 좌표와 달라도 실패가 아니다.
  const naverOverrideIds = new Set(
    mod.NAVER_STARRED.places
      .filter((p) => !p.isNew && typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((p) => p.restaurantId)
  );
  let matched = 0;
  let overridden = 0;
  const drift = [];
  for (const [id, r] of applied) {
    if (naverOverrideIds.has(id)) {
      overridden += 1;
      continue;
    }
    const shown = byId.get(id);
    if (!shown) {
      fail.push(`지오코딩 반영 대상이 화면 데이터에 없음: ${r.name} (${id})`);
      continue;
    }
    const d = haversine({ lat: r.lat, lng: r.lng }, shown.coordinates);
    if (d <= 1) matched += 1;
    else drift.push(`${r.name} ${Math.round(d)}m`);
  }
  if (drift.length) fail.push(`주소 지오코딩 좌표가 화면에 반영되지 않음 ${drift.length}곳: ${drift.slice(0, 5).join(', ')}`);
  const holds = Object.values(geo).filter((r) => r.status !== 'applied').length;
  console.log(
    `5) 주소 기준 지오코딩 반영: ${matched}/${applied.length - overridden} 일치 · 네이버 좌표 우선 ${overridden}곳 · 미반영(보류·실패) ${holds}곳`
  );
}

if (VERBOSE) {
  for (const w of worst) {
    console.log(`   - ${w.name} ${w.d}m 화면(${w.rendered.lat}, ${w.rendered.lng}) 네이버(${w.naver.lat}, ${w.naver.lng})`);
  }
}

if (warn.length) {
  console.log(`\n주의 ${warn.length}건`);
  for (const w of warn.slice(0, 20)) console.log(`  · ${w}`);
}
if (fail.length) {
  console.log(`\n실패 ${fail.length}건`);
  for (const f of fail.slice(0, 40)) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log('\n✓ 별표 맛집의 지도 핀 좌표와 네이버 주소가 일치합니다.');
