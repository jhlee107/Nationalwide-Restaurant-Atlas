# Nationalwide-Restaurant-Atlas

전국 방송·유튜브 맛집 아틀라스 (2,878곳 / 232개 시·군·구).

- 라이브: https://jhlee107.github.io/Nationalwide-Restaurant-Atlas/
- 소스: React + TypeScript + Vite

## 화면 구성 (2026-12 개편)

- 지도 하나로 고정: 네이버 지도 타일 기반 Leaflet 지도(일반·위성)가 전체 화면을 채웁니다.
- 줌아웃 시에는 화면 공간 기준 그리드 클러스터(맛집 수 배지)만 그리고, 확대하면 현재 화면 안의 개별 핀만 그립니다.
- 상단은 떠 있는 검색창 + 음식 종류/지역/상태 필터 칩으로 단순화했고, 나머지 기능은 `···` 메뉴로 모았습니다.
- 목록·미식 코스는 지도를 가리지 않는 접이식 시트, 맛집 상세는 모바일 바텀시트/데스크톱 사이드 카드로 표시합니다.
- 2,800여 곳 데이터는 별도 청크로 지연 로딩해 지도 화면이 먼저 뜹니다.

## 배포

GitHub Pages는 **`gh-pages` 브랜치(Deploy from a branch)** 를 소스로 사용합니다.
`main`에 푸시했다고 자동으로 반영되지는 않으므로, 반영이 필요할 때 아래 스크립트를 실행합니다.

```bash
bash scripts/deploy-gh-pages.sh
```

스크립트는 `npm ci && npm run build` 후 `dist/` 내용을 `gh-pages` 브랜치에 강제 푸시합니다.
(GitHub Actions 워크플로우 방식은 저장소 연결 권한에 `workflows` 권한이 없어 쓸 수 없습니다.)

## 네이버 지도 별표(저장) 목록 동기화

네이버 지도에 저장(별표)해 둔 식당을 아틀라스에 반영하고, 앞으로 목록이 바뀔 때마다 중복 없이 다시 반영합니다.

```bash
# 1) 네이버 지도 저장 폴더 '공유 링크'로 목록을 받는다(로그인 불필요)
npm run fetch:naver -- https://naver.me/xwo150WN   # 기본값이 이 링크(포르코 멋집)
# → data/naver-bookmarks.json (폴더명·이름·주소·업종·좌표·placeId·placeUrl)
# 2) 동기화 (기존 2,800곳과 이름·좌표로 매칭, 없으면 신규 추가)
npm run sync:naver            # = node scripts/sync-naver-bookmarks.mjs
# 미리보기만:  node scripts/sync-naver-bookmarks.mjs --check
# 좌표 없는 항목 지오코딩 끄기:  ... --no-geocode
# 한 번에:  npm run update:naver
```

- 공유 링크 조회는 로그인 없이 되는 공개 API입니다:
  `https://naver.me/{code}` → `map.naver.com/p/favorite/myPlace/folder/{shareId}` →
  `https://pages.map.naver.com/save-pages/api/maps-bookmark/v3/shares/{shareId}/bookmarks`
  (`placeInfo=true`는 페이지당 20개까지만, `placeInfo=false&limit=5000`은 전체를 한 번에).
  비공개 폴더는 shareId로도 열리지 않습니다. 폴더를 공유 상태로 두는 동안만 자동 갱신할 수 있습니다.
- 결과 파일: `src/data/naverStarred.ts` (스크립트가 자동 생성, 손으로 고치지 않음)
- 리포트: `data/naver-sync-report.json` (매칭/신규/제외 수, 폴더별 건수)
- 매번 **입력 전체를 기준으로 다시 계산**하므로, 네이버에서 저장을 풀면 다음 동기화에서도 빠집니다.
- 좌표가 없는 목록(붙여넣기)은 Photon → Nominatim으로 지오코딩합니다.
- UI: 지도 초록색 `★` 핀, `★ 네이버 별표` 필터 칩, 상세 시트의 `추천자 포르코` 뱃지.

지원 입력 형식(`data/naver-bookmarks.json`):

```json
{ "places": [ { "placeId": "11619687", "name": "평래옥", "folder": "맛집",
  "address": "서울특별시 중구 마른내로 21-1", "category": "음식점>한식",
  "lat": 37.5649, "lng": 126.9904, "memo": "평양냉면", "placeUrl": "..." } ] }
```

`{ "folders": [{ "name": "맛집", "places": [...] }] }` 또는 배열만 있는 JSON도 됩니다.
텍스트 파일(`.txt`/`.tsv`)은 `이름 | 주소 | 업종` 줄 목록으로 읽고, `# 폴더: 이름` 줄로 폴더를 구분합니다.

## 내 맛집 등록 (2026-12)

- `내 맛집 등록`은 **장소 검색 → 결과 클릭 → 즉시 등록**입니다. 이름·주소·지역·좌표·카테고리가 자동으로 채워집니다.
- 검색은 브라우저에서 바로 호출되는 OpenStreetMap 기반(Photon, 없으면 Nominatim)입니다.
  네이버 Open API는 Client Secret이 필요하고 브라우저 직접 호출(CORS)이 막혀 있어 쓰지 않습니다.
  네이버 지도에서 눈으로 확인할 수 있도록 `네이버 지도에서 검색` 링크와 `네이버 링크·좌표 붙여넣기`를 함께 둡니다.
- 등록자 이름·별명을 넣으면 `addedBy`로 저장되고 상세 시트에 표시됩니다. 한 번 입력한 별명은 다음 등록에 자동으로 채워집니다(localStorage).

### 여러 사람이 함께 모을 때

이 앱은 서버가 없는 정적 사이트라 각자 브라우저(localStorage)에 저장됩니다. 합치는 방법:

1. 각자 `···` → `JSON 백업`으로 파일을 내려받습니다(등록자 정보 포함).
2. 한 사람이 `···` → `백업 불러오기`로 다른 사람 JSON을 차례로 불러옵니다.
   같은 지역·이름의 맛집은 중복으로 들어가지 않고 건너뜁니다.
3. 필요하면 `엑셀(CSV)`로 내려받아 `등록자` 열 기준으로 확인합니다.

네이버 별표처럼 모두에게 같은 목록은 위 `sync:naver`로 만들어 `main`에 올려 배포하면 모든 사용자 화면에 함께 반영됩니다.

## 앱 설치(PWA)·공유 미리보기 (2026-12)

- `public/manifest.webmanifest`: 이름 `전국 맛집 아틀라스`, `display: standalone`, 시작/범위 `/Nationalwide-Restaurant-Atlas/`,
  아이콘 192·512·maskable, 바로가기(`?action=add`, `?filter=naver`).
- 아이콘·OG 이미지는 `python3 scripts/generate-app-assets.py`로 다시 만든다(`public/icons/*`, `public/og-image.png` 1200×630).
- `public/sw.js`: 셸만 캐시하는 최소 서비스 워커. **페이지는 네트워크 우선**이라 새 배포가 바로 반영되고,
  해시가 붙은 `/assets/*`만 캐시 우선이다. 지도 타일·폰트·검색 API는 건드리지 않는다. `src/main.tsx`에서 배포본에만 등록.
- `index.html`: Open Graph(카카오톡·슬랙 미리보기)·Twitter Card·apple-touch-icon·manifest.
- 앱 안 `···` 메뉴: `링크 공유하기`(Web Share API, 미지원 시 클립보드 복사), `홈 화면에 앱 설치`(Safari/Chrome/카톡 인앱 안내).

카카오톡 미리보기는 카카오 디벨로퍼스의 캐시 때문에 처음 한 번은 예전 이미지가 보일 수 있다.
(카카오톡 공유 디버거에서 URL 캐시를 지우면 새 이미지가 나온다.)
