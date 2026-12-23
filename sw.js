// v7.12 : ② app disponible sans réseau (Upstream Cycle Count, ex-Inventaire Galia).
// - la page (index.html) : réseau d'abord (les mises à jour arrivent tout de suite), copie gardée sur le téléphone si le réseau manque ;
// - les bibliothèques des CDN (Excel, lecteurs QR, OCR, Firebase) : copie du téléphone d'abord, mise à jour en arrière-plan ;
// - la base Firebase (scans, modules) n'est JAMAIS gardée ici : elle a son propre mode hors ligne.
const V = 'galia-v11.4';
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|www\.gstatic\.com\/firebasejs|fonts\.googleapis\.com|fonts\.gstatic\.com|tessdata\.projectnaptha\.com)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.add(new Request('./', { cache: 'reload' }))).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const put = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(V).then(x => x.put(req, c)).catch(() => {}); } return res; };

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // page de l'app (avec ?admin, ?tv… : même copie)
  if (u.origin === location.origin && (r.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html'))) {
    e.respondWith((async () => {
      const key = new Request(new URL('./', location).href);
      try {
        const net = await Promise.race([fetch(r), new Promise((_, ko) => setTimeout(() => ko(new Error('lent')), 6000))]);
        if (net.ok) { const c = net.clone(); caches.open(V).then(x => x.put(key, c)); }
        return net;
      } catch (err) {
        const hit = await caches.match(key);
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }
  if (CDN.test(r.url)) {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => put(r, res)).catch(() => hit);
      return hit || net;
    }));
  }
});
