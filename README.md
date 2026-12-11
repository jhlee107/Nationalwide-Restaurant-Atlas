# Nationalwide-Restaurant-Atlas

전국 방송·유튜브 맛집 아틀라스 (2,878곳 / 232개 시·군·구).

- 라이브: https://jhlee107.github.io/Nationalwide-Restaurant-Atlas/
- 소스: React + TypeScript + Vite

## 배포

GitHub Pages는 **`gh-pages` 브랜치(Deploy from a branch)** 를 소스로 사용합니다.
`main`에 푸시했다고 자동으로 반영되지는 않으므로, 반영이 필요할 때 아래 스크립트를 실행합니다.

```bash
bash scripts/deploy-gh-pages.sh
```

스크립트는 `npm ci && npm run build` 후 `dist/` 내용을 `gh-pages` 브랜치에 강제 푸시합니다.
(GitHub Actions 워크플로우 방식은 저장소 연결 권한에 `workflows` 권한이 없어 쓸 수 없습니다.)
