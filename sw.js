const CACHE_NAME = 'duytools-v3.2.1';
const CORE_ASSETS = ['./', './index.html', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Let browser handle HTML tools & binary files natively (prevents SW hangs on large tools)
  if (url.pathname.includes('/tools/') || url.pathname.includes('/files/')) return;

  // Always fresh manifest & data/tools.json
  if (url.pathname.endsWith('manifest.json') || url.pathname.endsWith('data/tools.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request)));
    return;
  }

  // Stale-While-Revalidate for app shell
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cached) => {
        const netPromise = fetch(event.request)
          .then((res) => {
            if (res && res.ok && res.type === 'basic') {
              cache.put(event.request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || netPromise;
      })
    )
  );
});
