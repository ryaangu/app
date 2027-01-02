import pathlib, base64, json
R = pathlib.Path(__file__).parent
src = R / 'src'; dist = R / 'dist'; dist.mkdir(exist_ok=True)
css = (src / 'style.css').read_text()
js = '\n'.join((src / f).read_text() if '/' not in f else (R.parent / f).read_text() for f in ['core.js', 'nuvem.js', 'app.js', 'telas.js', 'gastos.js', 'lancamentos.js', 'repeticoes.js', 'simular.js', 'devem.js', 'voz.js', 'cartoes.js', 'porquinhos.js', 'inicio.js', 'enxuto.js', 'nucleo/movimento.js', 'previsto.js', 'volta.js', 'mes.js', 'plano.js', 'nucleo/parcelas.js', 'antecipar.js', 'orcamento.js', 'limites.js', 'reserva.js', 'fechamento.js', 'nucleo/teclado.js', 'print.js', 'importar.js', 'leque.js', 'form.js', 'nucleo/ia.js', 'nucleo/ia-fin.js', 'nucleo/ia-conversas.js', 'nucleo/ia-chat.js', 'ia.js'])
# ID do aplicativo do OneDrive (não é segredo): se existir nuvem.json, vai embutido e o usuário só precisa entrar
_nc = R / 'nuvem.json'
js = 'const ONEDRIVE_PADRAO = ' + (_nc.read_text().strip() if _nc.exists() else 'null') + ';\n' + js
icone = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#3B4C72"/><rect x="132" y="118" width="232" height="120" rx="30" fill="#7F92BC" transform="rotate(-9 248 178)"/><rect x="92" y="164" width="328" height="236" rx="44" fill="#C8D2E8"/><rect x="92" y="164" width="328" height="56" rx="28" fill="#AEBBDA"/><rect x="300" y="248" width="120" height="84" rx="28" fill="#8C9DC6"/><circle cx="342" cy="290" r="13" fill="#3B4C72"/></svg>'''
(dist / 'icone.svg').write_text(icone)
ico64 = 'data:image/svg+xml;base64,' + base64.b64encode(icone.encode()).decode()
html = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1C1D1B" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<title>Finanças</title>
<link rel="icon" type="image/svg+xml" href="{ico64}">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icone.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
<aside class="lateral" id="lateral"></aside>
<div class="app"><main id="raiz"></main></div>
<nav class="barra" id="barra"></nav>
<script>
{js}
</script>
</body>
</html>
'''
(dist / 'index.html').write_text(html)
(dist / 'manifest.webmanifest').write_text(json.dumps({
  "name": "Finanças", "short_name": "Finanças", "start_url": "./", "scope": "./", "display": "standalone",
  "background_color": "#121315", "theme_color": "#121315", "lang": "pt-BR",
  "icons": [{"src": "icone.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any maskable"}],
  "shortcuts": [{"name": "Novo diário", "short_name": "Diário", "url": "./#novo=diario"}, {"name": "Gasto no cartão", "short_name": "Cartão", "url": "./#novo=cartao"},
                {"name": "Nova entrada", "short_name": "Entrada", "url": "./#novo=entrada"}, {"name": "Posso comprar?", "short_name": "Posso comprar?", "url": "./#novo=simular"}]}, ensure_ascii=False, indent=1))
(dist / 'sw.js').write_text('''// Funciona sem internet: guarda o app no aparelho e atualiza quando houver versão nova.
const CACHE = 'financas-v2-' + '%s';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', 'index.html', 'manifest.webmanifest', 'icone.svg'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // rede primeiro (pega versões novas), cache se estiver offline
    e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
  } else if (u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { const c = x.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return x; })));
  }
});
''' % __import__('time').strftime('%Y%m%d%H%M'))
print('ok', len(html)//1024, 'KB')
