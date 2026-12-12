#!/usr/bin/env node
/**
 * data/geocode-results.json(주소 기준 지오코딩 결과)을 원본 데이터 파일에 반영한다.
 *
 * 대상
 *   - src/data/regions/*.json  (좌표는 "lat": / "lng": 키)
 *   - src/data/restaurants.ts, moreRestaurants.ts  (coordinates: { lat, lng })
 *
 * 원칙
 *   - status === 'applied' 인 레코드만 바꾼다. 보류·실패는 옛 좌표를 그대로 둔다.
 *   - JSON 재직렬화로 전체 파일을 뒤집지 않고, 해당 레코드의 숫자만 텍스트로 치환한다(포맷 유지).
 *   - 네이버 별표 59곳(기존 데이터와 매칭된 10곳)은 이미 네이버 정본 좌표가 화면에 쓰이므로 건드리지 않는다.
 *
 * 사용법
 *   node scripts/apply-geocode.mjs --dry-run
 *   node scripts/apply-geocode.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src/data');
const RESULTS = path.join(ROOT, 'data/geocode-results.json');
const DRY = process.argv.includes('--dry-run');

const results = JSON.parse(fs.readFileSync(RESULTS, 'utf8')).records;
const applied = new Map(
  Object.entries(results)
    .filter(([, r]) => r.status === 'applied')
    .map(([id, r]) => [id, r])
);
console.log(`반영 대상(applied) ${applied.size}곳`);

// ---- 1) regions/index.ts 에서 파일 ↔ 접두어·지역 매핑을 읽는다
const indexSrc = fs.readFileSync(path.join(DATA, 'regions/index.ts'), 'utf8');
const fileByVar = new Map();
for (const m of indexSrc.matchAll(/^import\s+(\w+)\s+from\s+'\.\/([\w_.-]+\.json)';$/gm)) {
  fileByVar.set(m[1], m[2]);
}
const batches = [];
for (const m of indexSrc.matchAll(
  /toRestaurants\('(\w+)',\s*'([\w-]+)',\s*(\w+)\s+as\s+RawRegionalSpot\[\]\)/g
)) {
  const file = fileByVar.get(m[3]);
  if (!file) throw new Error(`index.ts: ${m[3]} 파일을 찾지 못했습니다`);
  batches.push({ region: m[1], prefix: m[2], file });
}
console.log(`지역 배치 ${batches.length}개`);

let changedJson = 0;
const touchedFiles = [];

for (const batch of batches) {
  const filePath = path.join(DATA, 'regions', batch.file);
  const text = fs.readFileSync(filePath, 'utf8');
  const list = JSON.parse(text);
  const latValues = [];
  const lngValues = [];
  list.forEach((item, idx) => {
    const id = item.id || `${batch.prefix}-${idx + 1}`;
    const hit = applied.get(id);
    latValues.push(hit ? hit.lat : null);
    lngValues.push(hit ? hit.lng : null);
  });

  // "lat": 37.1234 / "lng": 126.1234 키를 레코드 순서대로 치환
  let i = 0;
  let j = 0;
  let fileChanges = 0;
  const next = text
    .replace(/"lat"\s*:\s*-?\d+(?:\.\d+)?/g, (whole) => {
      const v = latValues[i++];
      if (v == null) return whole;
      fileChanges += 1;
      return `"lat": ${v}`;
    })
    .replace(/"lng"\s*:\s*-?\d+(?:\.\d+)?/g, (whole) => {
      const v = lngValues[j++];
      if (v == null) return whole;
      fileChanges += 1;
      return `"lng": ${v}`;
    })
    .replace(/"longitude"\s*:\s*-?\d+(?:\.\d+)?/g, (whole) => whole);

  if (i !== list.length) {
    // lat 키 개수가 레코드 수와 다르면 순서 치환이 위험하다 → 중단
    throw new Error(`${batch.file}: lat 키 ${i}개 ≠ 레코드 ${list.length}개`);
  }
  if (j !== list.length) {
    throw new Error(`${batch.file}: lng 키 ${j}개 ≠ 레코드 ${list.length}개`);
  }
  if (fileChanges) {
    changedJson += fileChanges / 2;
    touchedFiles.push(`${batch.file} (${fileChanges / 2}곳)`);
    if (!DRY) fs.writeFileSync(filePath, next);
  }
}
console.log(`JSON 지역 파일: ${touchedFiles.length}개 파일 ${changedJson.toFixed(0)}곳 수정`);

// ---- 2) TS 파일(코어·추가) — id 블록 안의 coordinates 숫자만 치환
let changedTs = 0;
for (const file of ['restaurants.ts', 'moreRestaurants.ts']) {
  const filePath = path.join(DATA, file);
  let text = fs.readFileSync(filePath, 'utf8');
  let fileChanges = 0;
  const idRegex = /id: '([^']+)',/g;
  const marks = [];
  let m;
  while ((m = idRegex.exec(text))) marks.push({ id: m[1], start: m.index });
  // 뒤에서부터 바꿔 위치가 밀리지 않게 한다
  for (let k = marks.length - 1; k >= 0; k--) {
    const { id, start } = marks[k];
    const hit = applied.get(id);
    if (!hit) continue;
    const end = k + 1 < marks.length ? marks[k + 1].start : text.length;
    const block = text.slice(start, end);
    const replaced = block.replace(
      /coordinates:\s*\{\s*lat:\s*-?\d+(?:\.\d+)?,\s*lng:\s*-?\d+(?:\.\d+)?\s*\}/,
      `coordinates: { lat: ${hit.lat}, lng: ${hit.lng} }`
    );
    if (replaced !== block) {
      text = text.slice(0, start) + replaced + text.slice(end);
      fileChanges += 1;
    }
  }
  if (fileChanges) {
    changedTs += fileChanges;
    touchedFiles.push(`${file} (${fileChanges}곳)`);
    if (!DRY) fs.writeFileSync(filePath, text);
  }
}
console.log(`TS 코어·추가 파일: ${changedTs}곳 수정`);

console.log(`\n총 ${changedJson + changedTs}곳 좌표 반영${DRY ? ' (dry-run: 파일 미변경)' : ''}`);
