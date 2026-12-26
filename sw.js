/* 창가의 서재 — service worker
   - HTML(페이지 이동): network-first → 오프라인일 때 캐시로 대신
   - 이미지·mp3: cache-first (한 번 받은 것은 캐시에서)
   - 그 밖의 같은 출처 파일: network-first → 캐시 fallback
   이미지/mp3를 바꿔 넣으면 CACHE 이름의 v1을 올려 주세요. */
var CACHE = 'miowindowlibrary-pwa-v3';
var CORE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('miowindowlibrary-') === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 음악 스트리밍(Range 요청)은 캐시에 담지 않고 브라우저에 그대로 맡깁니다.
  if (req.headers.has('range')) return;

  var isPage = req.mode === 'navigate' || /\.html?$/.test(url.pathname) || url.pathname.slice(-1) === '/';
  var isMedia = /\.(png|jpe?g|webp|gif|svg|ico|mp3|m4a|ogg|wav)$/i.test(url.pathname);

  if (isMedia) {
    // cache-first
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.status === 200 && res.type === 'basic') {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
          }
          return res;
        });
      })
    );
    return;
  }

  // network-first (HTML 포함)
  e.respondWith(
    fetch(req, { cache: isPage ? 'no-cache' : 'default' }).then(function (res) {
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (isPage) return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
