/* Joshi's Corner dashboard - service worker for the installable app.
   LIVE DATA RULE: prices / feeds are NEVER cached here - every data request goes straight to the network.
   Pages are always fetched fresh from the site (so every repo change shows up at once); only when the phone is
   offline does it show the last copy of the page with an "offline" notice, or the offline screen. */
const V = 'jc-shell-v2';
const OFFLINE = './offline.html';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll([OFFLINE, './icons/icon-192.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;                       // backend, GitHub data, Yahoo, video: untouched, always live
  /* scripts and styles carry ?v=: shown at once from this device, and the copy is renewed in the background for the next opening */
  if (/\.(js|css|svg|png|woff2?)$/.test(u.pathname) && u.searchParams.has('v')) {
    e.respondWith(caches.open(V).then((c) => c.match(r).then((m) => { const n = fetch(r).then((res) => { if (res.ok) { c.put(r, res.clone()); c.keys().then((ks) => ks.forEach((k) => { if (k.url !== r.url && new URL(k.url).pathname === u.pathname) c.delete(k); })); } return res; }); if (m) { e.waitUntil(n.catch(() => 0)); return m; } return n; })));
    return;
  }
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r, { cache: 'no-store' }).then((res) => { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then((m) => m || caches.match(OFFLINE))));
  }
});
