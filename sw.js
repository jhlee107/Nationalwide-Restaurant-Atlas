/* 전국 맛집 아틀라스 — 최소 서비스 워커
 * - 앱 설치 조건(오프라인 응답 가능)만 만족시키는 가벼운 셸 캐시
 * - 페이지(HTML)는 네트워크 우선 → 새 배포가 있으면 바로 반영
 * - 해시가 붙은 정적 자산만 캐시 우선 (이름이 바뀌면 자동으로 새 파일)
 */
const VERSION = 'atlas-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      // 일부 파일이 없어도 설치가 실패하지 않도록 개별 처리
      await Promise.all(
        SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null))
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 지도 타일·폰트·검색 API는 건드리지 않는다

  // 화면 이동: 네트워크 우선, 오프라인이면 캐시된 셸
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          const cache = await caches.open(VERSION);
          cache.put(req, fresh.clone()).catch(() => {});
          return fresh;
        } catch {
          const cache = await caches.open(VERSION);
          return (
            (await cache.match(req)) ||
            (await cache.match('./index.html')) ||
            (await cache.match('./')) ||
            Response.error()
          );
        }
      })()
    );
    return;
  }

  // 해시 붙은 번들·아이콘 등 정적 자산: 캐시 우선 + 백그라운드 갱신
  const isAsset =
    url.pathname.includes('/assets/') ||
    /\.(?:js|css|png|jpg|jpeg|svg|webp|woff2?|json|webmanifest)$/.test(url.pathname);
  if (!isAsset) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      const cached = await cache.match(req);
      if (cached) {
        fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
          })
          .catch(() => {});
        return cached;
      }
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch {
        return Response.error();
      }
    })()
  );
});
