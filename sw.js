const SCOPE = new URL(self.registration.scope);
// 이전 앱의 업데이트 버튼이 구형 접두어의 캐시를 모두 지워도 활성 앱 셸을 보존한다.
const LEGACY_CACHE_PREFIX = `cokkers-pwa:${SCOPE.pathname}:`;
const CACHE_PREFIX = `cokkers-app-shell:${SCOPE.pathname}:`;
const CACHE_NAME = CACHE_PREFIX + 'v435';
const BUILD_ASSETS = ["./assets/App-Dt6OICOQ.css","./assets/App-cw4Zfd2L.js","./assets/CourtTab-CIVAEY5l.js","./assets/CourtTab-LDw9gymr.css","./assets/DuesPrepayment-B_4tZ-mh.js","./assets/DuesPrepayment-CYljSEkX.css","./assets/LedgerTab-CASKajUL.js","./assets/LightningPointsPreview-DDGaQjSo.js","./assets/MagnetBoard-0jAyRk44.css","./assets/MagnetBoard-CtuEv5kV.js","./assets/MemberPhoto-yT5k21Wu.js","./assets/PersonalCourt-COYFGmfK.js","./assets/PersonalPointBalance-BhyArYxF.js","./assets/PretendardVariable-CJuje-Rk.woff2","./assets/Quiz-BomacjXl.css","./assets/Quiz-WojgfimK.js","./assets/StatsSummary-BnVR5oh3.js","./assets/WorkoutRoster-BxH91Zbv.js","./assets/WorkoutRoster-nJG0rPFG.css","./assets/WorkoutSchedulePicker-BQiLDV8q.css","./assets/WorkoutSchedulePicker-CKOTs42a.js","./assets/app-B0kZLcx-.css","./assets/app-BBWdHQ5M.js","./assets/index-72bFvKQY.js","./assets/index-DjhbhSup.css","./assets/join-xPi5EdxH.js","./assets/lightningPointPolicy-CkjRgAwz.js","./assets/style-CmOaxbEI.js","./assets/vendor-motion-D6LEBztW.js","./assets/vendor-react-nIsVP3fj.js","./assets/vendor-supabase-34S9942t.js","./assets/web-DPdLnNhN.js"];
const STATIC_MEDIA = ["./app-icon-192.png","./app-icon-maskable.png","./app-icon.png","./assets/board-art-BPquuFHo.png","./avatars/kr-female-1.jpg","./avatars/kr-female-2.jpg","./avatars/kr-female-3.jpg","./avatars/kr-female-4.jpg","./avatars/kr-female-5.jpg","./avatars/kr-female-6.jpg","./avatars/kr-female-7.jpg","./avatars/kr-female-8.jpg","./avatars/kr-female-9.jpg","./avatars/kr-male-1.jpg","./avatars/kr-male-2.jpg","./avatars/kr-male-3.jpg","./avatars/kr-male-4.jpg","./avatars/kr-male-5.jpg","./avatars/kr-male-6.jpg","./avatars/kr-male-7.jpg","./avatars/kr-male-8.jpg","./avatars/kr-male-9.jpg","./brand/app-icon.png","./brand/athlete-hero.png","./brand/community-banner.png","./brand/demo-club-emblem.svg","./brand/hero-banner.png","./brand/horizontal-logo-dark.png","./brand/horizontal-logo-light.png","./brand/login-court.webp","./brand/primary-logo-light.png","./brand/shuttle-court.png","./brand/shuttle-symbol.png","./community/thumbnails/court.jpg","./community/thumbnails/grip.jpg","./community/thumbnails/racket.jpg","./community/thumbnails/shuttles.jpg","./community_hero.png","./dev-preview/tournaments/busan-winter.webp","./dev-preview/tournaments/chilgok-peace.png","./dev-preview/tournaments/damyang-bamboo.png","./dev-preview/tournaments/division-league.jpg","./dev-preview/tournaments/gp-smash.jpg","./dev-preview/tournaments/gyeongnam-governor.png","./dev-preview/tournaments/haeundae-festival.webp","./dev-preview/tournaments/sangju-gotgam.png","./dev-preview/tournaments/seoul-hanmaeum.jpg","./icon.svg","./mintest/0.webp","./mintest/1.webp","./mintest/10.webp","./mintest/11.webp","./mintest/12.webp","./mintest/13.webp","./mintest/14.webp","./mintest/15.webp","./mintest/2.webp","./mintest/3.webp","./mintest/4.webp","./mintest/5.webp","./mintest/6.webp","./mintest/7.webp","./mintest/8.webp","./mintest/9.webp","./mintest/preview.png"];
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
const SHELL_URLS = new Set(PRECACHE_URLS.map(path => new URL(path, SCOPE).href));
const MEDIA_URLS = new Set(STATIC_MEDIA.map(path => new URL(path, SCOPE).href));
const RECOVERY_DB = `cokkers-static-recovery:${SCOPE.pathname}`;
let installedFiles;

// 한 트랜잭션이 끝난 뒤에만 새 버전을 사용한다. 다음 워커 설치를 막지 않도록 연결은 바로 닫는다.
function withVersions(mode, operation) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(RECOVERY_DB, 1);
    let blocked = false;
    open.onupgradeneeded = () => open.result.createObjectStore('versions');
    open.onerror = () => reject(open.error);
    open.onblocked = () => {
      blocked = true;
      reject(new Error('정적 파일 저장소를 열 수 없습니다.'));
    };
    open.onsuccess = () => {
      const db = open.result;
      if (blocked) { db.close(); return; }
      try {
        const tx = db.transaction('versions', mode);
        const request = operation(tx.objectStore('versions'));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}

async function saveInstalledShell(cache) {
  // 고정된 설치 목록만 읽는다. 동적으로 조회한 회원·API 응답이나 요청 헤더는 보관하지 않는다.
  if (!self.indexedDB) return;
  const files = await Promise.all([...SHELL_URLS].map(async url => {
    const response = await cache.match(url);
    const headers = [...response.headers].filter(([name]) =>
      ['content-type', 'content-security-policy', 'referrer-policy', 'x-content-type-options'].includes(name));
    return [url, { body:await response.blob(), headers }];
  }));
  await withVersions('readwrite', versions => versions.put(new Map(files), CACHE_NAME));
}

function clearPastShells() {
  return withVersions('readwrite', versions => {
    const list = versions.getAllKeys();
    list.onsuccess = () => {
      for (const key of list.result) if (key !== CACHE_NAME) versions.delete(key);
    };
    return list;
  });
}

async function readStoredAsset(cache, key, event) {
  const hit = await cache.match(key);
  if (hit || !SHELL_URLS.has(key)) return hit;
  // 2.1.10은 같은 출처의 CacheStorage 전체를 삭제한다. 중지됐다가 재시작한 워커도 자기 셸만 복구한다.
  installedFiles ??= withVersions('readonly', versions => versions.get(CACHE_NAME)).catch(() => null);
  const file = (await installedFiles)?.get(key);
  if (!file) return;
  const restored = new Response(file.body, { headers:file.headers });
  event.waitUntil(cache.put(key, restored.clone()).catch(() => {}));
  return restored;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE_URLS.map(path => new Request(new URL(path, SCOPE), {
      credentials:'omit', redirect:'error', cache:path === './index.html' ? 'reload' : 'default',
    })));
    await saveInstalledShell(cache).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME && (k.startsWith(CACHE_PREFIX) || k.startsWith(LEGACY_CACHE_PREFIX)))
        .map(k => caches.delete(k)))
    )
  );
  event.waitUntil(self.clients.claim());
  event.waitUntil(clearPastShells().catch(() => {}));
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
  const key = appNavigation ? new URL('index.html', SCOPE).href : url.href;
  if (event.request.headers.has('Authorization') || (!SHELL_URLS.has(key) && !MEDIA_URLS.has(key))) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (IMMUTABLE.has(url.href)) {
      const hit = await readStoredAsset(cache, key, event);
      if (hit) return hit;
    }
    try {
      const response = await fetch(event.request);
      if (response.ok && !url.search && !response.redirected && !/(?:private|no-store)/i.test(response.headers.get('cache-control') || '')) {
        event.waitUntil(cache.put(key, response.clone()).catch(() => {}));
      }
      return response;
    } catch {
      return (await readStoredAsset(cache, key, event)) || Response.error();
    }
  })());
});
