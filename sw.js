// Funciona sem internet: guarda o hub no aparelho e atualiza quando houver versão nova.
const CACHE = 'hub-20261225034941';
const ARQUIVOS = ['./', 'financas/', 'notas/', 'config/', 'manifest.webmanifest', 'hub.svg', 'ocr/leitor.js'];
const OCR = 'ocr-1'; // motor de leitura de prints (cerca de 2 MB): guardado no primeiro uso, não muda a cada versão. Trocou o motor, mude o número
const FICAM = [CACHE, OCR, 'recebidos'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !FICAM.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/financas/receber')) { // veio do "compartilhar" do Android: guarda e abre o Finanças
    e.respondWith((async () => { const fs = (await e.request.formData()).getAll('arquivos').filter((f) => f.size); const c = await caches.open('recebidos'); await Promise.all(fs.map((f, i) => c.put(`recebido-${Date.now()}-${i}`, new Response(f, { headers: { 'content-type': f.type || (/\.csv$/i.test(f.name) ? 'text/csv' : 'application/octet-stream'), 'x-nome': encodeURIComponent(f.name || 'print') } })))); return Response.redirect('financas/#novo=print', 303); })()); return;
  }
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.includes('/ocr/') && !u.pathname.endsWith('/leitor.js')) { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { if (x.ok) { const c = x.clone(); caches.open(OCR).then((k) => k.put(e.request, c)); } return x; }))); return; }
  if (u.origin === location.origin) {
    // aparelho primeiro: abre na hora. Versão nova chega por este arquivo (muda a cada build): o navegador baixa tudo em segundo plano e ela vale na próxima troca de tela
    const reserva = () => (e.request.mode === 'navigate' ? caches.match(['notas/', 'financas/', 'config/'].find((m) => u.pathname.includes('/' + m)) || './') : undefined);
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(async () => (await reserva()) || Response.error())));
  } else if (u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { const c = x.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return x; })));
  }
});
