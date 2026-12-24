// Caché exclusiva del planificador, sin guardar respuestas clínicas ni de Firebase.
const PREFIX = 'planificador-dietas-';
const CACHE = PREFIX + 'v15';
const FILES = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './lib/jspdf.umd.min.js', './lib/jspdf.plugin.autotable.min.js', './lib/firebase-app-compat.js', './lib/firebase-auth-compat.js', './lib/firebase-firestore-compat.js', './lib/firebase-app-check-compat.js'];
const URLS = new Set(FILES.map(f => new URL(f, self.registration.scope).href));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith(PREFIX) && k !== CACHE) || k === 'dietas-v2').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !URLS.has(e.request.url)) return;
  e.respondWith(fetch(e.request).then(async r => {
    if (r.ok) { const cache = await caches.open(CACHE); await cache.put(e.request, r.clone()); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
