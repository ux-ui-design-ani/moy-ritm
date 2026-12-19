const scope = self.registration.scope;
const tag = 'moy-ritm:' + scope + ':';
const cacheName = tag + '15';
const assets = ['', 'index.html', 'offline.js', 'gym.js?v=15', 'logic.js?v=15', 'catalog.js?v=15', 'kitchen.js?v=15', 'app.js?v=15', 'style.css?v=15', 'icon.svg', 'icon.png', 'manifest.webmanifest'].map(path => new URL(path, scope).href);
const approved = new Set(assets);
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll(assets);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(key => key.startsWith(tag) && key !== cacheName).map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !approved.has(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(request)) || fetch(request);
  })());
});
