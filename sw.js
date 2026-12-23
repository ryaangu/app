// Funciona sem internet: guarda o hub no aparelho e atualiza quando houver versão nova.
const CACHE = 'hub-20261223102513';
const ARQUIVOS = ['./', 'financas/', 'notas/', 'manifest.webmanifest', 'hub.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // rede primeiro; sem rede, ou se ela demorar, usa o que está no aparelho (a volta do login, com ?code, nunca é guardada)
    const guardado = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match(u.pathname.includes('/notas') ? 'notas/' : u.pathname.includes('/financas') ? 'financas/' : './') : undefined));
    const rede = fetch(e.request).then((r) => { if (r.ok && !u.search) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; });
    const espera = new Promise((ok) => { setTimeout(() => guardado().then((r) => r && ok(r)), 1500); });
    e.respondWith(Promise.race([rede, espera]).catch(() => guardado().then((r) => r || Response.error())));
    e.waitUntil(rede.catch(() => {}));
  } else if (u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { const c = x.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return x; })));
  }
});
