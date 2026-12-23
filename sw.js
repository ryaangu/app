// Funciona sem internet: guarda o hub no aparelho e atualiza quando houver versão nova.
const CACHE = 'hub-20261223103119';
const ARQUIVOS = ['./', 'financas/', 'notas/', 'manifest.webmanifest', 'hub.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // aparelho primeiro: abre na hora. Versão nova chega por este arquivo (muda a cada build): o navegador baixa tudo em segundo plano e ela vale na próxima troca de tela
    const reserva = () => (e.request.mode === 'navigate' ? caches.match(u.pathname.includes('/notas') ? 'notas/' : u.pathname.includes('/financas') ? 'financas/' : './') : undefined);
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(async () => (await reserva()) || Response.error())));
  } else if (u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { const c = x.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return x; })));
  }
});
