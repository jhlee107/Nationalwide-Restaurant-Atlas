# 전국 방송·유튜브 맛집 아틀라스 — 229개 기초자치단체 구축 완료

목표: 대한민국 17개 시·도 전체 **229개 기초자치단체(시·군·구 + 세종시 + 제주시/서귀포시)** 각각 **최소 10곳 이상** 실사 검증 방송·유튜브 맛집 구축.

## 최종 완료 현황 (229 / 229 기초자치단체 완료 — 100.0%)
- [x] **Wave 1 — 서울특별시 (25/25 자치구, 300곳)** (`seoul_batch1..5.json`)
- [x] **Wave 2 — 부산광역시 (16/16 구·군, 194곳) + 인천광역시 (10/10 군·구, 124곳)**
- [x] **Wave 3 — 경기도 (31/31 시·군, 377곳)** (`gyeonggi_batch1..6.json`)
- [x] **Wave 4 — 대구(9/9, 109) · 대전(5/5, 61) · 광주(5/5, 60) · 울산(5/5, 60) · 세종(1/1, 18) · 제주(2/2, 40)**
- [x] **Wave 5 — 강원특별자치도 (18/18 시·군, 225곳) + 충청북도 (11/11 시·군, 129곳)**
- [x] **Wave 6 — 충청남도 (15/15 시·군, 180곳) + 전북특별자치도 (14/14 시·군, 168곳)**
- [x] **Wave 7 — 전라남도 (22/22 시·군, 264곳)** (`jeonnam_batch1..4.json`)
- [x] **Wave 8 — 경상북도 (22/22 시·군, 268곳) + 경상남도 (18/18 시·군, 216곳)** (`gyeongbuk_batch1..4.json`, `gyeongnam_batch1..3.json`)

## 전수 품질 감사 결과
- 총 지역별 고유 검증 맛집: **2,793곳** (코어·추가 데이터 중복 병합 포함)
- 10곳 미만 기초자치단체: **0곳** (229/229 전수 통과)
- 좌표·카테고리·방송목록 오류: **0건**
- 추가 기능 완료:
  - 통계청(KOSTAT) 정밀 17개 시·도 지도 + 클러스터링
  - 도로지도 복구 및 네이버 지도 JS API v3 연동 (`NaverRoadMap.tsx`)
  - 네이버 개인 저장 폴더 **`포르코`** 전용 핀·배지·필터 및 비식당 자동 제외 연동 모달 (`NaverBookmarkModal.tsx`)

## 2026-12-12 네이버 별표·내 맛집 등록 개편- `Restaurant`에 `naverStarred`/`naverFolder(s)`/`naverPlaceId`/`naverPlaceUrl`/`naverMemo`, `addedBy`/`addedAt` 추가.
- `src/data/naverStarred.ts`(스크립트 생성) + `scripts/sync-naver-bookmarks.mjs` 증분 동기화, `npm run sync:naver`.
- 지도 초록 `★` 핀, `★ 네이버 별표` 칩, 상세 시트 `추천자 포르코`/`등록자 OOO` 뱃지.
- `AddRestaurantModal`을 장소 검색(Photon→Nominatim, CORS 확인)→클릭 즉시 등록으로 교체. 네이버 링크·좌표 붙여넣기 보조, 등록자 별명 localStorage 기억.
- 백업(JSON/CSV)에 `등록자` 포함, 불러오기 시 지역+이름 중복 건너뜀.
- 네이버 로그인은 캡차 통과 후 "이 환경에서는 로그인할 수 없어요"(환경 차단)로 중단 → 목록은 data/naver-bookmarks.json 으로 받아 동기화.

## 2026-12-12 포르코 멋집(공유 링크) 실제 반영
- 네이버 지도 저장 폴더 공유 링크 `https://naver.me/xwo150WN`(폴더 `포르코 멋집`, shareId `a9df5dd9963d4de7b32985d2cfa0beb1`, 폴더 273881634)를 로그인 없이 공개 API로 읽는 `scripts/fetch-naver-share.mjs` 추가(`npm run fetch:naver` / `npm run update:naver`).
- 59곳 수집(음식점 40 · 카페 15 · BAR 3 · 생활/문화 1) → 기존 2,878곳과 매칭 10곳, 신규 49곳, 제외 0곳.
- 주소 지역 판정 보정: ① `전남광주통합특별시` 표기를 전남/광주로 되돌림, ② 주소 앞머리 시·도를 먼저 보게 해 `경기 광주시`가 광주광역시로 가던 문제 수정, ③ 동명이인 매칭에 10km 거리 가드(원주 `고향집`이 인제 `고향집`으로 잘못 붙던 문제).

## 2026-12-12 PWA·공유

- PWA: `public/manifest.webmanifest`(standalone, 아이콘 192/512/maskable, 바로가기), `public/sw.js`(셸 캐시, 페이지 네트워크 우선), `src/main.tsx` 등록.
- 아이콘·OG: `scripts/generate-app-assets.py` → `public/icons/*.png`, `public/og-image.png`(1200×630).
- 공유: `index.html` OG/Twitter 카드, 메뉴에 `링크 공유하기`·`홈 화면에 앱 설치` 안내 모달, `?action=add`/`?filter=naver` 바로가기.
