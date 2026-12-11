#!/usr/bin/env bash
# main 브랜치의 최신 소스로 정적 빌드 후 gh-pages 브랜치에 배포합니다.
# GitHub Pages 소스가 "Deploy from a branch: gh-pages / (root)" 인 저장소용.
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v npm >/dev/null 2>&1; then
  echo "npm(Node 20+)이 필요합니다. PATH에 node를 추가한 뒤 다시 실행하세요." >&2
  exit 1
fi

REMOTE=$(git config --get remote.origin.url || true)
: "${REMOTE:=https://github.com/jhlee107/Nationalwide-Restaurant-Atlas.git}"

npm ci
npm run build

TMP=$(mktemp -d)
cp -r dist/. "$TMP"/
touch "$TMP/.nojekyll"

cd "$TMP"
git init -q
git checkout -q -b gh-pages
git add -A
git -c user.name="${GIT_AUTHOR_NAME:-Jaehyuk Lee}" \
    -c user.email="${GIT_AUTHOR_EMAIL:-jhlee107@gmail.com}" \
    commit -q -m "build: $(date '+%Y-%m-%d %H:%M') 정적 빌드 배포"
git remote add origin "$REMOTE"
git push -f origin gh-pages

echo "deployed: https://jhlee107.github.io/Nationalwide-Restaurant-Atlas/"
