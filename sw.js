const CACHE_NAME = 'chef-amit-food-library-plum-20270102-v6';
const ASSETS = [
  './pantry-a.webp','./pantry-b.webp','./tikka0.webp','./plum.js','./plum.webp','./plum.css',
  './',
  './index.html',
  './recipe-autofill.js',
  './recipe-media-autofill.js',
  './chef-cooking-tools.js',
  './chef-photo-viewer.js',
  './chef-v12.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './brand-logo.png',
  './chef-app-updates.js',
  './chef-status-share.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('chef-amit-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const path = url.pathname;
  const cacheable = ASSETS.some(asset => {
    const absolute = new URL(asset, self.registration.scope);
    return absolute.pathname === path;
  });

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        // Avoid indefinitely caching one-off update polling URLs.
        if (cacheable && res && res.ok && !url.searchParams.has('chef_update_check')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(new Request(url.origin + url.pathname), copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const saved = await cache.match(new Request(url.origin + url.pathname));
        if (saved) return saved;
        if (event.request.mode === 'navigate') return cache.match('./index.html');
        return Response.error();
      })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
