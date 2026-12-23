"""Monta o hub: python3 fonte/build.py  (rodar da raiz do repositório ou de qualquer lugar)
Compila o Finanças (sem mudar o fonte dele), põe o seletor por fora, monta o Notas e grava os arquivos publicados na raiz.
"""
import json, pathlib, re, subprocess, sys, time
F = pathlib.Path(__file__).resolve().parent; RAIZ = F.parent; N = F / 'nucleo'
ler = lambda p: (F / p).read_text(encoding='utf-8')
MODULOS = [('financas', 'Finanças', '', '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>'),
           ('notas', 'Notas', 'notas/', '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h3"/>')]

def seletor(atual, raiz):
    return '<nav class="hub" aria-label="Módulos">' + ''.join(
        f'<a href="{(raiz + c) or "./"}"' + (' class="on" aria-current="page"' if i == atual else '') + f'><svg viewBox="0 0 24 24" aria-hidden="true">{ic}</svg>{n}</a>' for i, n, c, ic in MODULOS) + '</nav>'

def notas(exemplo=False):
    css = '\n'.join(ler(p) for p in ('nucleo/cores.css', 'nucleo/nucleo.css', 'nucleo/hub.css', 'notas/src/style.css'))
    js = '\n'.join(ler(p) for p in ('nucleo/nucleo.js', 'notas/src/dados.js', 'notas/src/app.js', 'notas/src/telas.js', 'notas/src/pdf.js', 'notas/src/cv.js', *(['notas/exemplo.js'] if exemplo else []), 'notas/src/acoes.js'))
    od = 'null' if exemplo else ler('financas/nuvem.json').strip()
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#161D26" media="(prefers-color-scheme: dark)">
<title>Notas</title>
{'' if exemplo else '<link rel="icon" type="image/svg+xml" href="../icone.svg"><link rel="manifest" href="../manifest.webmanifest"><link rel="apple-touch-icon" href="../icone.svg">'}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
{seletor('notas', '../')}
<aside class="lateral" id="lateral"></aside>
<div class="app"><main id="raiz"></main></div>
<nav class="barra" id="barra" aria-label="Telas"></nav>
<script>
const ONEDRIVE_PADRAO = {od};
{js}
</script>
</body>
</html>
'''

def main():
    subprocess.run([sys.executable, str(F / 'financas/build.py')], check=True)
    d = F / 'financas/dist'; fin = (d / 'index.html').read_text(encoding='utf-8')
    assert fin.count('<body>') == 1 and fin.count('</style>\n</head>') == 1
    fin = fin.replace('</style>\n</head>', '</style>\n<style>\n' + ler('nucleo/hub.css') + '</style>\n</head>').replace('<body>', '<body>\n' + seletor('financas', '') + '\n<script>\n' + ler('nucleo/hub.js') + '</script>')
    (RAIZ / 'index.html').write_text(fin, encoding='utf-8')
    (RAIZ / 'icone.svg').write_text((d / 'icone.svg').read_text(encoding='utf-8'), encoding='utf-8')
    m = json.loads((d / 'manifest.webmanifest').read_text(encoding='utf-8'))
    m.update(name='Hub', short_name='Hub'); m['shortcuts'].insert(2, {'name': 'Nova nota', 'short_name': 'Nota', 'url': './notas/#novo'})
    (RAIZ / 'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding='utf-8')
    (RAIZ / 'sw.js').write_text(ler('nucleo/sw.js').replace('__VERSAO__', time.strftime('%Y%m%d%H%M%S')), encoding='utf-8')
    (RAIZ / 'notas').mkdir(exist_ok=True); (RAIZ / 'notas/index.html').write_text(notas(), encoding='utf-8')
    print('hub pronto')

if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--exemplo': pathlib.Path(sys.argv[2]).write_text(notas(True).replace('href="../"', 'href="#hoje"').replace('href="../notas/"', 'href="#hoje"').replace('<title>Notas</title>', '<title>Notas (prévia)</title><meta name="claude:search" content="Prévia do módulo Notas do hub: cartões, to-dos, quadros Kanban e SWOT, check-ins com ícones e treino com evolução de cargas, com dados de exemplo.">'), encoding='utf-8')
    else: main()
