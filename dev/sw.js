const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = `cokkers-pwa:${SCOPE.pathname}:`;
const CACHE_NAME = CACHE_PREFIX + 'v326';
const BUILD_ASSETS = ["./assets/App-Ce5ntN8b.js","./assets/App-tm8ma9KF.css","./assets/PretendardVariable-CJuje-Rk.woff2","./assets/WorkoutRoster-BiUuWlfY.css","./assets/WorkoutRoster-DFD9jvt8.js","./assets/index-DAL1JUuH.css","./assets/index-q88-ZNE2.js","./assets/vendor-motion-d7LbcLiN.js","./assets/vendor-react-DNDOsJc4.js","./assets/vendor-supabase-34S9942t.js","./assets/web-CtXN8itF.js"];
const IMMUTABLE = new Set(BUILD_ASSETS.map(path => new URL(path, SCOPE).href));
const PRECACHE_URLS = [
  './index.html',
  './manifest.json',
  './icon.svg',
  './app-icon.png',
  './app-icon-192.png',
  './app-icon-maskable.png',
  './brand/login-court.webp',
  ...BUILD_ASSETS,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS.map(path =>
      path === './index.html' ? new Request(new URL(path, SCOPE), { cache:'reload' }) : path
    ))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  event.waitUntil(self.clients.claim());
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
  if (url.pathname === SCOPE.pathname + 'version.json') {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }
  const appNavigation = event.request.mode === 'navigate' &&
    (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html');
  const key = appNavigation ? new URL('index.html', SCOPE).href : event.request;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (IMMUTABLE.has(url.href)) {
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    try {
      const response = await fetch(event.request);
      if (response.ok) event.waitUntil(cache.put(key, response.clone()).catch(() => {}));
      return response;
    } catch {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
