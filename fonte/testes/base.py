"""Testes do Hub com o usuário de exemplo (dados inventados, nunca os do dono). Rodar todos: python3 fonte/testes/rodar.py. Um só: python3 fonte/testes/casca.py
Cada arquivo tem `async def uma(p, b, c, pg, nome, cf)` e termina em roda(uma), que passa por PC ('pc') e celular ('cel'). cf(nome, certo, detalhe) marca o resultado.
roda(uma, moldura=True) entrega a moldura como o sw.js faria; sem isso, cada módulo abre sozinho. O relógio começa em 29/12/2026, às 10h, para data nenhuma mudar o resultado."""
import asyncio, datetime, functools, http.server, os, pathlib, re, sys, threading
from playwright.async_api import async_playwright
RAIZ = pathlib.Path(__file__).resolve().parents[2]; FOTOS = os.environ.get('HUB_FOTOS', '/tmp/hub-fotos'); os.makedirs(FOTOS, exist_ok=True)
PC = dict(viewport={'width': 1440, 'height': 900}, color_scheme='dark'); CEL = dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); MOLDURA = {'v': False}
class Serve(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        p, _, q = self.path.partition('?')
        if MOLDURA['v'] and self.headers.get('Sec-Fetch-Dest') == 'document' and re.match(r'^/app/(financas/|notas/|config/)?$', p) and not re.search(r'code|error|simples', q): p = '/app/casca.html'
        self.path = p[4:] if p.startswith('/app/') else '/nao-existe'; super().do_GET()
_s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Serve, directory=str(RAIZ))); threading.Thread(target=_s.serve_forever, daemon=True).start(); O = f'http://localhost:{_s.server_port}/app/'
def roda(uma, moldura=False, so=None):
    MOLDURA['v'] = moldura; falhas = []
    async def main():
        async with async_playwright() as p:
            for nome, kw in (('pc', PC), ('cel', CEL)):
                if so and so != nome: continue
                b = await p.chromium.launch(); c = await b.new_context(service_workers='block', locale='pt-BR', timezone_id='America/Sao_Paulo', **kw); await c.clock.install(time=datetime.datetime(2026, 12, 29, 13, 0, tzinfo=datetime.timezone.utc))
                await c.route('https://login.microsoftonline.com/**', lambda r: r.fulfill(status=204)); await c.route('https://fonts.*/**', lambda r: r.abort()); pg = await c.new_page()
                pg.on('pageerror', lambda e, n=nome: falhas.append(f'{n}: {str(e)[:300]}'))
                def cf(n, ok, x='', nome=nome):
                    print('ok   ' if ok else 'FALHA', nome, n, '' if ok else str(x)[:500], flush=True)
                    if not ok: falhas.append(f'{nome}: {n}')
                await uma(p, b, c, pg, nome, cf); await b.close()
    asyncio.run(main()); print('erros', falhas); sys.exit(1 if falhas else 0)
async def demo(pg, mod='financas/'):
    await pg.goto(O); await pg.wait_for_timeout(500); await pg.click('.ver-demo'); await pg.wait_for_url('**/notas/#q-VB'); await pg.wait_for_timeout(700)
    await pg.goto(O + mod); await pg.wait_for_timeout(1000)
async def exemplo(pg):
    """Na moldura: entra no usuário de exemplo e devolve quadro(trecho do endereço)."""
    await pg.goto(O); await pg.wait_for_timeout(900); await pg.frames[1].click('.ver-demo'); await pg.wait_for_timeout(3000)
    return lambda s: [f for f in pg.frames if s in f.url and f != pg.main_frame][-1]
async def abrir_dividir(pg, nome):
    """O menu de dividir: no PC, botão na faixa; no toque, dentro do "+"."""
    if nome == 'pc': await pg.click('#abas-f [data-k="div"]')
    else: await pg.locator('.aba-n').click(); await pg.wait_for_timeout(200); await pg.locator('.mhub button', has_text='Dividir a tela').click()
    await pg.wait_for_timeout(250)
