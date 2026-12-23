"""Monta o hub: python3 fonte/build.py  (rodar da raiz do repositório ou de qualquer lugar)
Compila o Finanças (sem mudar o fonte dele), põe o seletor por fora, monta o Notas e grava os arquivos publicados na raiz.
"""
import json, pathlib, re, subprocess, sys, time
F = pathlib.Path(__file__).resolve().parent; RAIZ = F.parent; N = F / 'nucleo'
ler = lambda p: (F / p).read_text(encoding='utf-8')
MODULOS = [('financas', 'Finanças', 'financas/', 'Saldos, faturas e previsões'), ('notas', 'Notas', 'notas/', 'Cartões, quadros e check-ins')]
# ícones no mesmo estilo: o do Finanças vem do build dele; Notas e Hub ficam em nucleo/icones
def icone(i): return (ler('financas/dist/icone.svg') if i == 'financas' else ler(f'nucleo/icones/{i}.svg')).strip()

def seletor(atual, raiz='../'):
    svg = lambda i: icone(i).replace('<svg ', '<svg aria-hidden="true" ', 1)
    nome = next(n for i, n, *_ in MODULOS if i == atual)
    linha = lambda i, n, c, sub: f'<a href="{raiz + c}"' + (' class="on" aria-current="page"' if i == atual else '') + f'>{svg(i)}<span><b>{n}</b><small>{sub}</small></span></a>'
    return (f'<nav class="hub" aria-label="Módulos"><button type="button" class="hub-b" aria-expanded="false" aria-label="{nome}: trocar de módulo">{svg("hub")}<span>{nome}</span><svg class="seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="hub-deck">'
        + linha('hub', 'Início', '', 'Sua conta e os módulos') + ''.join(linha(*m) for m in MODULOS) + '</div></nav>\n<script>\n' + ler('nucleo/seletor.js') + ler('nucleo/proprio.js') + '</script>')

def casa():
    css = '\n'.join(ler(p) for p in ('nucleo/cores.css', 'nucleo/nucleo.css', 'nucleo/hub.css', 'hub/style.css'))
    mods = json.dumps([{'i': i, 'n': n, 'c': c, 'sub': sub, 'ic': icone(i).replace('<svg ', '<svg aria-hidden="true" ', 1)} for i, n, c, sub in MODULOS], ensure_ascii=False)
    pag = notas(); cab = pag[:pag.index('<style>')].replace('<title>Notas</title>', '<title>Hub</title>').replace('"../', '"')
    return f'''{cab}<style>
{css}
</style>
</head>
<body>
<main id="casa"></main>
<script>
const HUB_RAIZ = './'; const ONEDRIVE_PADRAO = {ler('financas/nuvem.json').strip()};
const MODULOS = {mods};
{ler('nucleo/proprio.js')}
{ler('nucleo/nucleo.js')}
{ler('hub/app.js')}
</script>
</body>
</html>
'''

def notas(exemplo=False):
    css = '\n'.join(ler(p) for p in ('nucleo/cores.css', 'nucleo/nucleo.css', 'nucleo/hub.css', 'notas/src/style.css'))
    js = '\n'.join(ler(p) for p in ('nucleo/nucleo.js', 'notas/src/dados.js', 'notas/src/app.js', 'notas/src/telas.js', 'notas/src/pdf.js', 'notas/src/cv.js', *(['notas/exemplo.js'] if exemplo else []), 'notas/src/acoes.js', 'notas/src/menu.js'))
    od = 'null' if exemplo else ler('financas/nuvem.json').strip()
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#161D26" media="(prefers-color-scheme: dark)">
<title>Notas</title>
{'' if exemplo else '<link rel="icon" type="image/svg+xml" href="../hub.svg"><link rel="manifest" href="../manifest.webmanifest"><link rel="apple-touch-icon" href="../hub.svg">'}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
{seletor('notas')}
<aside class="lateral" id="lateral"></aside>
<div class="app"><main id="raiz"></main></div>
<nav class="barra" id="barra" aria-label="Telas"></nav>
<script>
const HUB_RAIZ = '../'; const ONEDRIVE_PADRAO = {od};
{js}
</script>
</body>
</html>
'''

def main():
    subprocess.run([sys.executable, str(F / 'financas/build.py')], check=True)
    d = F / 'financas/dist'; fin = (d / 'index.html').read_text(encoding='utf-8')
    assert fin.count('<body>') == 1 and fin.count('</style>\n</head>') == 1
    fin = fin.replace('</style>\n</head>', '</style>\n<style>\n' + ler('nucleo/hub.css') + '</style>\n</head>').replace('<body>', '<body>\n' + seletor('financas') + '\n<script>\n' + ler('nucleo/hub.js') + '</script>')
    # o ícone da aba e do app instalado é o do Hub
    fin, n = re.subn(r'<link rel="icon"[^>]*>', '<link rel="icon" type="image/svg+xml" href="../hub.svg">', fin, count=1); assert n == 1
    assert fin.count('<link rel="apple-touch-icon" href="icone.svg">') == 1; fin = fin.replace('<link rel="apple-touch-icon" href="icone.svg">', '<link rel="apple-touch-icon" href="../hub.svg">').replace('<link rel="manifest" href="manifest.webmanifest">', '<link rel="manifest" href="../manifest.webmanifest">')
    (RAIZ / 'financas').mkdir(exist_ok=True); (RAIZ / 'financas/index.html').write_text(fin, encoding='utf-8')
    (RAIZ / 'index.html').write_text(casa(), encoding='utf-8')
    (RAIZ / 'hub.svg').write_text(icone('hub'), encoding='utf-8')
    m = json.loads((d / 'manifest.webmanifest').read_text(encoding='utf-8'))
    m.update(name='Hub', short_name='Hub'); m['icons'][0]['src'] = 'hub.svg'
    for x in m['shortcuts']: x['url'] = x['url'].replace('./', './financas/', 1)
    m['shortcuts'].insert(2, {'name': 'Nova nota', 'short_name': 'Nota', 'url': './notas/#novo'})
    (RAIZ / 'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding='utf-8')
    (RAIZ / 'sw.js').write_text(ler('nucleo/sw.js').replace('__VERSAO__', time.strftime('%Y%m%d%H%M%S')), encoding='utf-8')
    (RAIZ / 'notas').mkdir(exist_ok=True); (RAIZ / 'notas/index.html').write_text(notas(), encoding='utf-8')
    print('hub pronto')

if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--exemplo': pathlib.Path(sys.argv[2]).write_text(notas(True).replace('href="../"', 'href="#hoje"').replace('href="../financas/"', 'href="#hoje"').replace('href="../notas/"', 'href="#hoje"').replace('<title>Notas</title>', '<title>Notas (prévia)</title><meta name="claude:search" content="Prévia do módulo Notas do hub: cartões, to-dos, quadros Kanban e SWOT, check-ins com ícones e treino com evolução de cargas, com dados de exemplo.">'), encoding='utf-8')
    else: main()
