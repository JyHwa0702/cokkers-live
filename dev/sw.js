const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = `cokkers-pwa:${SCOPE.pathname}:`;
const CACHE_NAME = CACHE_PREFIX + 'v279';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './app-icon.png',
  './app-icon-192.png',
  './app-icon-maskable.png',
  './brand/shuttle-court.png',
  './brand/athlete-hero.png',
  './brand/community-banner.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (url.pathname.slice(SCOPE.pathname.length).startsWith('dev/')) return;
  // version.json은 절대 캐시하지 않고 항상 서버에서 최신 배포 버전을 확인
  if (event.request.url.includes('version.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(async () => (await (await caches.open(CACHE_NAME)).match(event.request)) || Response.error())
  );
});
