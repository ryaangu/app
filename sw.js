// Funciona sem internet: guarda o hub no aparelho e atualiza quando houver versão nova.
const CACHE = 'hub-20270101231019';
const ARQUIVOS = ['casca.html', './', 'financas/', 'notas/', 'config/', 'manifest.webmanifest', 'hub.svg', 'ocr/leitor.js'];
const OCR = 'ocr-1'; // motor de leitura de prints (cerca de 2 MB): guardado no primeiro uso, não muda a cada versão. Trocou o motor, mude o número
const FICAM = [CACHE, OCR, 'recebidos', 'recebidos-notas', 'fontes-1'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !FICAM.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/receber')) { // veio do "compartilhar" do Android: guarda e abre. Print e extrato vão para o Finanças; link, texto e PDF, para o Notas
    e.respondWith((async () => {
      const d = await e.request.formData(); const fs = d.getAll('arquivos').filter((f) => f.size); const ehPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''); const pdfs = fs.filter(ehPdf); const outros = fs.filter((f) => !ehPdf(f)); const guarda = (c, f, i, tipo) => c.put(`recebido-${Date.now()}-${i}`, new Response(f, { headers: { 'content-type': tipo, 'x-nome': encodeURIComponent(f.name || 'print') } }));
      if (outros.length) { const c = await caches.open('recebidos'); await Promise.all(outros.map((f, i) => guarda(c, f, i, f.type || (/\.csv$/i.test(f.name) ? 'text/csv' : 'application/octet-stream')))); return Response.redirect('financas/#novo=print', 303); }
      const c = await caches.open('recebidos-notas'); for (const k of await c.keys()) await c.delete(k); const t = (k) => String(d.get(k) || ''); await Promise.all(pdfs.map((f, i) => guarda(c, f, i, 'application/pdf'))); await c.put('recebido-texto', new Response(JSON.stringify({ titulo: t('titulo'), texto: t('texto'), url: t('url') }), { headers: { 'content-type': 'application/json' } })); return Response.redirect('notas/#recebido', 303);
    })()); return;
  }
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.includes('/ocr/') && !u.pathname.endsWith('/leitor.js')) { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { if (x.ok) { const c = x.clone(); caches.open(OCR).then((k) => k.put(e.request, c)); } return x; }))); return; }
  // página aberta: a moldura, em qualquer endereço do Hub; ela abre o módulo num quadro (destination 'iframe'). A volta do login é da página de verdade
  if (e.request.mode === 'navigate' && e.request.destination === 'document' && /\/(financas\/|notas\/|config\/)?(index\.html)?$/.test(u.pathname) && !/[?&](code|error|simples)\b/.test(u.search)) { e.respondWith(caches.match('casca.html').then((r) => r || caches.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))); return; }
  if (u.origin === location.origin) {
    // aparelho primeiro: abre na hora. Versão nova chega por este arquivo (muda a cada build): o navegador baixa tudo em segundo plano e ela vale na próxima troca de tela
    const reserva = () => (e.request.mode === 'navigate' ? caches.match(['notas/', 'financas/', 'config/'].find((m) => u.pathname.includes('/' + m)) || './') : undefined);
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(async () => (await reserva()) || Response.error())));
  } else if (u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { const c = x.clone(); caches.open('fontes-1').then((k) => k.put(e.request, c)); return x; })));
  }
});
