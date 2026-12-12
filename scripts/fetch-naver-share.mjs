#!/usr/bin/env node
/**
 * 네이버 지도 '저장 폴더' 공유 링크 → data/naver-bookmarks.json
 *
 * 사용법
 *   node scripts/fetch-naver-share.mjs                       # 기본: https://naver.me/xwo150WN (포르코 멋집)
 *   node scripts/fetch-naver-share.mjs https://naver.me/xxxx  # 다른 공유 링크
 *   node scripts/fetch-naver-share.mjs <shareId>              # shareId 직접 지정
 *   npm run fetch:naver
 *
 * 동작
 *   - 로그인 없이 공개 공유 폴더를 조회한다(네이버 지도 저장 공유 API).
 *     GET https://naver.me/{code} → https://map.naver.com/p/favorite/myPlace/folder/{shareId}
 *     GET https://pages.map.naver.com/save-pages/api/maps-bookmark/v3/shares/{shareId}/bookmarks
 *         ?placeInfo=true&start=..&limit=20   (placeInfo=true 는 limit 20 이하만 허용 → 20개씩 페이지)
 *         ?placeInfo=false&start=0&limit=5000 (도로명 주소·전체 목록)
 *   - 결과를 sync-naver-bookmarks.mjs 가 읽는 형식(folders[].places[])으로 저장한다.
 *   - 공개 공유 폴더만 된다. 비공개 폴더는 shareId 로 열리지 않는다(로그인 필요).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SHARE = 'https://naver.me/xwo150WN';
const args = process.argv.slice(2);
const argOf = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const OUT = path.resolve(ROOT, argOf('--out', 'data/naver-bookmarks.json'));
const INPUT = args.find((a) => !a.startsWith('--')) || DEFAULT_SHARE;

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, referer) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': UA,
      Accept: 'application/json',
      'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
      ...(referer ? { Referer: referer } : {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${url}\n${text.slice(0, 300)}`);
  return { data: JSON.parse(text), ok: res.ok };
}

/** 공유 링크/폴더 URL/shareId 어느 쪽이든 shareId 를 뽑는다. */
async function resolveShareId(input) {
  if (/^[0-9a-f]{32}$/i.test(input)) return input;
  const res = await fetch(input, {
    headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'ko-KR,ko;q=0.9' },
    redirect: 'follow',
  });
  const finalUrl = res.url || input;
  await res.text().catch(() => '');
  const m = finalUrl.match(/(?:folder|shares?)\/([0-9a-f]{32})/i);
  if (!m) {
    throw new Error(`공유 링크에서 shareId 를 찾지 못했습니다: ${finalUrl}`);
  }
  return m[1];
}

const shareId = await resolveShareId(INPUT);
const detailReferer = `https://pages.map.naver.com/save-pages/pc/detail-list/${shareId}`;
const api = (query) =>
  `https://pages.map.naver.com/save-pages/api/maps-bookmark/v3/shares/${shareId}/bookmarks?${query}`;

// 1) 전체 목록(도로명 주소 포함, placeInfo=false 는 limit 5000 허용)
const all = (await getJSON(api('placeInfo=false&start=0&limit=5000&sort=lastUseTime&createIdNo=false'), detailReferer))
  .data;
const folder = all.folder || {};
const listed = Array.isArray(all.bookmarkList) ? all.bookmarkList : [];

// 2) 상세 업종(중식당·베이커리 등)·지번 주소는 placeInfo=true 로 20개씩
const detail = new Map();
for (let start = 0; start < listed.length; start += 20) {
  const { data } = await getJSON(
    api(`placeInfo=true&start=${start}&limit=20&sort=lastUseTime&createIdNo=false`),
    detailReferer
  );
  for (const b of data.bookmarkList || []) detail.set(b.bookmarkId, b);
  if (start + 20 < listed.length) await sleep(600);
}

const places = [];
for (const b of listed) {
  if (b.type && b.type !== 'place') continue;
  const d = detail.get(b.bookmarkId) || {};
  const info = (d.placeInfo && typeof d.placeInfo === 'object' ? d.placeInfo : {}) || {};
  const roadAddress = String(b.address || '').trim();
  const jibunAddress = String(d.address || '').trim();
  const placeId = String(b.sid || '').trim();
  places.push({
    placeId,
    name: String(b.name || '').trim(),
    folder: String(folder.name || '').trim(),
    address: roadAddress || jibunAddress,
    roadAddress,
    jibunAddress,
    category: String(info.category || d.mcidName || b.mcidName || '').trim(),
    mcid: String(b.mcid || '').trim(),
    lat: Number(b.py) || undefined,
    lng: Number(b.px) || undefined,
    memo: String(b.memo || '').trim(),
    available: b.available !== false,
    placeUrl: placeId ? `https://map.naver.com/p/entry/place/${placeId}` : '',
    bookmarkId: String(b.bookmarkId || ''),
  });
}

const file = {
  syncedAt: new Date().toISOString(),
  source: 'naver-map-share',
  shareUrl: /^https?:/.test(INPUT) ? INPUT : undefined,
  shareId,
  folderId: folder.folderId,
  folderName: folder.name,
  folderBookmarkCount: folder.bookmarkCount,
  owner: folder.placeUserProfile?.nick,
  places,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(file, null, 2) + '\n');

console.log(`폴더: ${folder.name} (${folder.folderId}) · 주인: ${folder.placeUserProfile?.nick || '?'}`);
console.log(`API 보고: ${folder.bookmarkCount}곳 · 받은 곳: ${places.length}곳 (상세 업종 ${detail.size}곳)`);
const noCoord = places.filter((p) => !p.lat || !p.lng).length;
if (noCoord) console.log(`좌표 없음: ${noCoord}곳`);
console.log(`기록: ${path.relative(ROOT, OUT)}`);
