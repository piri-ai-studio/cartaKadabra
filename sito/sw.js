// Service worker di Cartacadabra: rende l'app installabile e la apre anche con rete scarsa.
// Le pagine si prendono sempre prima dalla rete (così gli aggiornamenti arrivano subito);
// i dati (/api) non passano mai dalla cache.
const CACHE = "cartacadabra-v10";
const BASE = ["/", "/index.html", "/manifest.webmanifest", "/icone/icona-192.png", "/icone/icona-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  const pagina = e.request.mode === "navigate";
  if (pagina || u.pathname.endsWith(".html") || u.pathname === "/") {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(pagina ? "/" : e.request, c)); } return r; }).catch(() => caches.match(pagina ? "/" : e.request).then(r => r || caches.match("/"))));
    return;
  }
  // foto e icone: prima la cache, poi la rete
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok && /\.(jpe?g|png|webp|svg)$/.test(u.pathname)) { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return res; })));
});
