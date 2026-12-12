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
