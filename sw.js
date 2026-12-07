// Offline-Speicher. Bei jeder neuen Version die Nummer erhöhen.
const VERSION = 'hk-v21';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/daten.js', 'js/rechnen.js', 'js/wissen.js', 'js/firebase-config.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'fonts/inter-regular.woff', 'fonts/inter-medium.woff',
  'fonts/inter-semibold.woff', 'fonts/inter-bold.woff', 'fonts/inter-display-medium.woff',
  'fonts/aboreto.woff2', 'fonts/public-sans.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firebase-Bibliothek: einmal laden, dann aus dem Speicher
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(req)) || fetch(req).then((r) => { c.put(req, r.clone()); return r; })));
    return;
  }
  if (url.origin !== location.origin) return; // Firestore/Anmeldung nie zwischenspeichern
  if (url.pathname.endsWith('/admin.html') || url.pathname.includes('/js/admin')) return;
  // Eigene Dateien: erst Netz (damit Änderungen sofort ankommen), offline aus dem Speicher
  // Immer kurz beim Server nachfragen (Änderungen kommen sofort an), offline aus dem Speicher
  const frisch = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
  e.respondWith(fetch(frisch).then((r) => {
    if (r.ok) { const k = r.clone(); caches.open(VERSION).then((c) => c.put(req, k)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
