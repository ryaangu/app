"""Monta o hub: python3 fonte/build.py  (rodar da raiz do repositório ou de qualquer lugar)
Compila o Finanças (sem mudar o fonte dele), põe o seletor por fora, monta o Notas e grava os arquivos publicados na raiz.
"""
import shutil, json, pathlib, re, subprocess, sys, time
F = pathlib.Path(__file__).resolve().parent; RAIZ = F.parent; N = F / 'nucleo'
# Dois estilos, sóbrio (padrão) e clássico (data-estilo="classico" no <html>): cantos e pesos de letra viram variáveis, e o resto da diferença está em nucleo/sobrio.css. No CSS se escreve o número do clássico
RAIOS = lambda n: 10 if n >= 16 else 8 if n >= 12 else 6 if n >= 7 else n
PESOS = {550: 500, 600: 500, 650: 600, 680: 600, 700: 600, 750: 600, 800: 700}
def medidas(css):
    css = re.sub(r'(border-radius:\s*)([^;}]+)', lambda m: m[0] if '%' in m[2] or '999' in m[2] else m[1] + re.sub(r'(?<![\w.-])(\d+(?:\.\d+)?)px', lambda n: f"var(--r{float(n[1]):g})".replace('.', '_') if float(n[1]) >= 7 else n[0], m[2]), css)
    return re.sub(r'(font:\s*|font-weight:\s*)(\d{3})\b', lambda m: m[1] + (f'var(--w{m[2]})' if int(m[2]) in PESOS else m[2]), css)
def ler(p): t = (F / p).read_text(encoding='utf-8'); return medidas(t) if p.endswith('.css') and p not in ('notas/src/aparencia.css', 'nucleo/sobrio.css') else t
def css_estilos():
    """Os valores das variáveis nos dois estilos e as regras do sóbrio, cada uma só com ele ligado."""
    tudo = ''.join(ler(str(x.relative_to(F))) for x in F.rglob('*.css') if 'dist' not in x.parts); rs = sorted({float(x.replace('_', '.')) for x in re.findall(r'var\(--r([\d_]+)\)', tudo)})
    nome = lambda n: f'{n:g}'.replace('.', '_'); val = lambda f, w: ' '.join(f'--r{nome(n)}: {f(n):g}px;' for n in rs) + ' ' + ' '.join(f'--w{k}: {w(k)};' for k in PESOS); so = ':root:not([data-estilo="classico"])'
    def partes(s):
        n = 0; a = ''; out = []
        for c in s:
            n += (c in '([') - (c in ')]')
            if c == ',' and not n: out.append(a); a = ''
            else: a += c
        return out + [a]
    um = lambda x: f':where({so}) {x[2:]}' if x.startswith('~ ') else so + x[5:] if x.startswith(':root') else f'{so} {x}'
    def escopo(css):
        out = []; i = 0
        while i < len(css):
            a = css.find('{', i)
            if a < 0: break
            sel = css[i:a].strip(); n = 1; j = a + 1
            while n: n += (css[j] == '{') - (css[j] == '}'); j += 1
            corpo = css[a + 1:j - 1]; out.append(f'{sel} {{ {escopo(corpo)} }}' if sel.startswith('@media') else f'{sel} {{{corpo}}}' if sel[0] == '@' else ', '.join(um(x.strip()) for x in partes(sel)) + f' {{{corpo}}}'); i = j
        return '\n'.join(out)
    return f':root {{ {val(lambda n: n, lambda k: k)} }}\n{so} {{ {val(RAIOS, PESOS.get)} }}\n' + escopo(re.sub(r'/\*.*?\*/', '', ler('nucleo/sobrio.css'), flags=re.S)) + '\n'
MODULOS = [('financas', 'Finanças', 'financas/', 'Saldos, faturas e previsões'), ('notas', 'Notas', 'notas/', 'Cartões, quadros e check-ins'),
           ('config', 'Configurações', 'config/', 'Tema, cores, conta e dados')]
# cor de destaque: (chave, nome, no claro, no escuro); a azul é a de cores.css
CORES = [('azul', 'Azul', '#2F55D4', '#7F9CFF'), ('ardosia', 'Ardósia', '#4A5B78', '#A3B4D1'), ('petroleo', 'Petróleo', '#1D7380', '#63BFCD'), ('verde', 'Verde', '#2C7A57', '#6FC79B'), ('terracota', 'Terracota', '#A4532F', '#E39A76'), ('ameixa', 'Ameixa', '#8A4A78', '#D69AC5')]
# ícones no mesmo estilo: o do Finanças vem do build dele; os outros ficam em nucleo/icones
def icone(i): return (ler('financas/dist/icone.svg') if i == 'financas' else ler(f'nucleo/icones/{i}.svg')).strip()

def css_cores():
    claro = lambda c: f'--pri: {c}; --foco: {c}; --pri-suave: color-mix(in srgb, {c} 12%, #FFFFFF);'
    escuro = lambda c: f'--pri: {c}; --foco: {c}; --pri-suave: color-mix(in srgb, {c} 18%, #161D26);'
    out = []
    for k, _, c, e in CORES:
        out.append(f'[data-amostra="{k}"] {{ --amostra: {c}; }} @media (prefers-color-scheme: dark) {{ :root:not([data-tema="claro"]) [data-amostra="{k}"] {{ --amostra: {e}; }} }} :root[data-tema="escuro"] [data-amostra="{k}"] {{ --amostra: {e}; }}')
        if k != 'azul': out.append(f':root[data-cor="{k}"][data-cor] {{ {claro(c)} }} @media (prefers-color-scheme: dark) {{ :root[data-cor="{k}"]:not([data-tema="claro"]) {{ {escuro(e)} }} }} :root[data-cor="{k}"][data-tema="escuro"] {{ {escuro(e)} }}')
    out.append(f':root[data-cor="livre"][data-cor] {{ {claro("var(--livre-c)")} }} @media (prefers-color-scheme: dark) {{ :root[data-cor="livre"]:not([data-tema="claro"]) {{ {escuro("var(--livre-e)")} }} }} :root[data-cor="livre"][data-tema="escuro"] {{ {escuro("var(--livre-e)")} }}')
    return '\n'.join(out)
def hub_css(): return ler('nucleo/hub.css') + ler('nucleo/teclado.css') + ler('nucleo/ia.css') + css_cores() + '\n'
# a primeira pintura espera a página toda ser lida (#pronto), para a animação de entrada não perder a tela
PRONTO = '<span id="pronto" hidden></span>'
def ajustes(): return '<link rel="expect" href="#pronto" blocking="render">\n<script>\n' + ler('nucleo/demo.js') + ler('nucleo/dentro.js') + ler('nucleo/trava.js') + ler('nucleo/ajustes.js').replace('__CORES__', json.dumps([c[0] for c in CORES])).replace("__MODULOS__", ', '.join(f"'{m[0]}'" for m in MODULOS if m[0] != 'config')) + ler('nucleo/transicao.js').replace('__ORDEM__', ', '.join(f"'{m[0]}'" for m in MODULOS)) + ler('nucleo/novidade.js') + '</script>'

def abas(): return ler('nucleo/janelas.js')
def js_casca(): return ler('casca/casca.js').replace('__ICO__', json.dumps({i: icone(i).replace('<svg ', '<svg aria-hidden="true" ', 1) for i in ('hub', 'financas', 'notas', 'config')}, ensure_ascii=False).replace('</', '<\\/'))

def seletor(atual, raiz='../'):
    svg = lambda i: icone(i).replace('<svg ', '<svg aria-hidden="true" ', 1)
    nome = next(n for i, n, *_ in MODULOS if i == atual)
    linha = lambda i, n, c, sub: f'<a href="{raiz + c}"' + (' class="on" aria-current="page"' if i == atual else '') + f'>{svg(i)}<span><b>{n}</b><small>{sub}</small></span></a>'
    return (f'<nav class="hub" aria-label="Módulos"><button type="button" class="hub-b" aria-expanded="false" aria-label="{nome}: trocar de módulo">{svg("hub")}<span>{nome}</span><svg class="seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="hub-deck">'
        + linha("hub", "Início", "", "O seu dia numa tela só") + ''.join(linha(*m) for m in MODULOS) + '</div></nav>' + ('<button type="button" class="hub-ia" aria-label="Abrir a IA" hidden></button>' if atual in ('notas', 'financas') else '') + '\n<script>\n' + ler('nucleo/seletor.js') + ler('nucleo/proprio.js') + abas() + ler('nucleo/paleta.js') + ler('nucleo/arrastar.js') + ler('nucleo/encaixe.js') + ler('nucleo/ia-solta.js') + '</script>')

def pagina(nome, titulo, raiz, corpo):
    css = '\n'.join([ler('nucleo/cores.css'), ler('nucleo/nucleo.css'), hub_css(), ler(f'{nome}/style.css')])
    mods = json.dumps([{'i': i, 'n': n, 'c': c, 'sub': sub, 'ic': icone(i).replace('<svg ', '<svg aria-hidden="true" ', 1)} for i, n, c, sub in MODULOS], ensure_ascii=False)
    pag = notas(); cab = pag[:pag.index('<style>')].replace('<title>Notas</title>', f'<title>{titulo}</title>').replace('"../', f'"{raiz}')
    return f'''{cab}<style>
{css}
{css_estilos()}</style>
</head>
<body>
{corpo}
<script>
const HUB_RAIZ = '{raiz or './'}'; const VERSAO_HUB = '{time.strftime('%d/%m às %H:%M', time.gmtime(time.time() - 10800))}'; const CORES_HUB = {json.dumps([c[:2] for c in CORES], ensure_ascii=False)}; const ONEDRIVE_PADRAO = window.HUB_DEMO ? null : {ler('financas/nuvem.json').strip()};
const MODULOS = {mods};
{'' if nome == 'config' else ler('nucleo/proprio.js') + ler('nucleo/paleta.js') + ler('nucleo/arrastar.js')}{ler('nucleo/encaixe.js')}
{ler('nucleo/nucleo.js')}
{ler('nucleo/pasta.js') + ler('nucleo/ia.js') + ler('config/backup.js').replace('/*__DADOS__*/', ler('notas/src/dados.js')).replace('/*__CORE__*/', ler('financas/src/core.js')) if nome == 'config' else ''}
{ler('demo/financas.js')}
{ler('config/gosto.js') if nome == 'config' else ''}
{ler(f'{nome}/app.js')}
</script>
{PRONTO}
</body>
</html>
'''

def icones_financas():
    """Desenhos, cores e regras de categoria do Finanças, para o Notas usar os mesmos."""
    app = ler('financas/src/app.js'); g = ler('financas/src/gastos.js'); des = dict(re.findall(r"(\w+): ('<[^']*')", app[app.index('const IC = {'):app.index('const ic = ')] + g[g.index('Object.assign(IC'):g.index('const SEM_CAT')])); assert len(des) > 70
    return 'const ICF = {' + ', '.join(f'{k}: {v}' for k, v in des.items()) + '};\n' + g[g.index('const CAT_VISUAL'):g.index('const visualCat')]

def css_notas(): return '\n'.join([ler('nucleo/cores.css'), ler('nucleo/nucleo.css'), hub_css(), ler('notas/src/style.css'), ler('notas/src/estampas.css'), ler('notas/src/aparencia.css'), ler('notas/src/ano.css'), ler('notas/src/escrita.css')])
def js_notas():
    js = '\n'.join(ler(p) for p in ('nucleo/nucleo.js', 'nucleo/pasta.js', 'nucleo/teclado.js', 'notas/src/dados.js', 'notas/src/app.js', 'notas/src/fin.js', 'notas/src/telas.js', 'notas/src/visao.js', 'notas/src/estampas.js', 'notas/src/icones.js', 'notas/src/aparencia.js', 'notas/src/comentarios.js', 'notas/src/propriedades.js', 'nucleo/movimento.js', 'notas/src/repetir.js', 'notas/src/anexos.js', 'notas/src/guardados.js', 'notas/src/calendario.js', 'notas/src/dependencias.js', 'notas/src/pagina.js', 'notas/src/importar.js', 'notas/src/corpo.js', 'notas/src/agenda.js', 'notas/src/fichas.js', 'notas/src/semana.js', 'notas/src/ano.js', 'notas/src/mapa.js', 'notas/src/ordem.js', 'notas/src/mencao.js', 'notas/src/fecho.js', 'notas/src/evolucao.js', 'notas/src/fechoano.js', 'nucleo/parcelas.js', 'notas/src/origem.js', 'notas/src/pastas.js', 'notas/src/rico.js', 'notas/src/escrita.js', 'notas/src/pdf.js', 'notas/src/cv.js', 'notas/src/cvtexto.js', 'notas/src/vaga.js', 'notas/src/visita.js', 'notas/exemplo.js', 'notas/src/acoes.js', 'notas/src/menu.js', 'notas/src/mover.js', 'notas/src/massa.js', 'notas/src/frase.js', 'notas/src/caminho.js', 'nucleo/ia.js', 'nucleo/ia-fin.js', 'nucleo/ia-conversas.js', 'nucleo/ia-chat.js', 'notas/src/ia.js'))
    assert js.count('/*__ICONES__*/') == 1; js = js.replace('/*__ICONES__*/', icones_financas())
    assert js.count('/*__CORE__*/') == 1; js = js.replace('/*__CORE__*/', ler('financas/src/core.js'))
    return js

def casa():
    """Início: o código do Notas com a tela própria do hub por cima (hub/app.js, no lugar do inicio.js)."""
    mods = json.dumps([{'i': i, 'n': n, 'c': c, 'sub': sub, 'ic': icone(i).replace('<svg ', '<svg aria-hidden="true" ', 1)} for i, n, c, sub in MODULOS], ensure_ascii=False)
    pag = notas(); cab = pag[:pag.index('<style>')].replace('<title>Notas</title>', '<title>Hub</title>').replace('"../', '"')
    return f'''{cab}<style>
{css_notas()}
{ler('hub/style.css')}
{css_estilos()}</style>
</head>
<body>
<div class="app"><main id="raiz"></main></div>
<script>
{ler('hub/antes.js')}
</script>
<script>
{ler('nucleo/proprio.js') + abas() + ler('nucleo/paleta.js') + ler('nucleo/arrastar.js') + ler('nucleo/encaixe.js') + ler('nucleo/ia-solta.js')}
</script>
<script>
const HUB_RAIZ = './'; const EH_PREVIA = false; const ONEDRIVE_PADRAO = window.HUB_DEMO ? null : {ler('financas/nuvem.json').strip()};
const MODULOS = {mods};
{js_notas()}
{ler('demo/financas.js')}
{ler('hub/app.js')}
</script>
{PRONTO}
</body>
</html>
'''

def notas(exemplo=False):
    css = css_notas(); js = js_notas() + '\n' + ler('notas/src/inicio.js')
    od = 'null' if exemplo else ler('financas/nuvem.json').strip()
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#161D26" media="(prefers-color-scheme: dark)">
<title>Notas</title>
{'' if exemplo else '<link rel="icon" type="image/svg+xml" href="../hub.svg"><link rel="manifest" href="../manifest.webmanifest"><link rel="apple-touch-icon" href="../hub.svg">'}
{ajustes()}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet">
<style>
{css}
{css_estilos()}</style>
</head>
<body>
{seletor('notas')}
<aside class="lateral" id="lateral"></aside>
<div class="app"><main id="raiz"></main></div>
<nav class="barra" id="barra" aria-label="Telas"></nav>
<script>
const HUB_RAIZ = '../'; const EH_PREVIA = {'true' if exemplo else 'false'}; const ONEDRIVE_PADRAO = window.HUB_DEMO ? null : {od};
{js}
</script>
{PRONTO}
</body>
</html>
'''

def casca():
    """A moldura: abas e quadros. É o sw.js que a entrega no lugar das páginas."""
    pag = notas(); cab = pag[:pag.index('<style>')].replace('<title>Notas</title>', '<title>Hub</title>').replace('"../', '"/app/')
    return f'''{cab}<style>
{ler('nucleo/cores.css')}
{ler('nucleo/nucleo.css')}
{hub_css()}
{ler('casca/style.css')}
{css_estilos()}</style>
</head>
<body>
<div class="abas"><div id="abas-l" role="tablist" aria-label="Abas"></div><div class="abas-f" id="abas-f"><button type="button" data-k="fixa" hidden></button><button type="button" data-k="busca" aria-label="Buscar no Hub (Ctrl+K)"></button><button type="button" data-k="div"></button><button type="button" data-k="ia" aria-label="Abrir a IA" hidden><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4l1.700 5.300L18 11l-5.300 1.700L11 18l-1.700-5.300L4 11l5.300-1.700z"/><path d="M18.500 16.500v4M16.500 18.500h4"/></svg></button></div></div>
<main id="area"><div id="divisor" role="separator" tabindex="0" aria-label="Tela dividida: arraste para mudar o tamanho, toque para as opções"><span><i></i><i></i><i></i></span></div><div id="guia" hidden><span></span></div></main>
<script>
{ler('nucleo/proprio.js')}
{js_casca()}
{ler('casca/busca.js')}
</script>
{PRONTO}
</body>
</html>
'''

def conferir():
    """Erro de sintaxe para a montagem aqui, antes de o sw.js mudar (sem ele, nenhum aparelho baixa a versão). Precisa do node; sem ele, só avisa."""
    if not shutil.which('node'): print('sem node: sintaxe não conferida'); return
    for f in ('casca.html', 'index.html', 'financas/index.html', 'notas/index.html', 'config/index.html'):
        for js in re.findall(r'<script>(.*?)</script>', (RAIZ / f).read_text(encoding='utf-8'), re.S):
            r = subprocess.run(['node', '--check', '-'], input=js, text=True, capture_output=True); assert not r.returncode, f'{f}: {r.stderr[:600]}'

def main():
    subprocess.run([sys.executable, str(F / 'financas/build.py')], check=True)
    d = F / 'financas/dist'; fin = (d / 'index.html').read_text(encoding='utf-8')
    assert fin.count('<body>') == 1 and fin.count('</style>\n</head>') == 1; k = fin.index('</style>\n</head>'); fin = medidas(fin[:k]) + fin[k:]
    fin = fin.replace('</style>\n</head>', '</style>\n<style>\n' + hub_css() + css_estilos() + '</style>\n' + ajustes() + '\n</head>').replace('<body>', '<body>\n' + seletor('financas') + '\n<script>\n' + ler('nucleo/hub.js') + ler('nucleo/ligar.js') + '</script>')
    assert fin.count('const ONEDRIVE_PADRAO = {') == 1; fin = fin.replace('const ONEDRIVE_PADRAO = {', 'const ONEDRIVE_PADRAO = window.HUB_DEMO ? null : {')  # usuário de exemplo não sincroniza
    nu = ler('nucleo/nucleo.js'); bl = nu[nu.index('const IC = {'):nu.index('const ic = ')]; ics = {k: re.search(r"\b%s: '(<[^']*)'" % k, bl).group(1) for k in ('coracao', 'halter', 'remedio', 'musica', 'cafe', 'estudo', 'idioma', 'bike', 'lua', 'sol', 'gota', 'lapis')}
    fin = fin.replace('<body>', '<body>\n<script>window.IC_HUB = ' + json.dumps(ics) + ';</script>', 1)
    assert fin.count('</body>') == 1; fin = fin.replace('</body>', PRONTO + '\n</body>')
    # o ícone da aba e do app instalado é o do Hub
    fin, n = re.subn(r'<link rel="icon"[^>]*>', '<link rel="icon" type="image/svg+xml" href="../hub.svg">', fin, count=1); assert n == 1
    assert fin.count('<link rel="apple-touch-icon" href="icone.svg">') == 1; fin = fin.replace('<link rel="apple-touch-icon" href="icone.svg">', '<link rel="apple-touch-icon" href="../hub.svg">').replace('<link rel="manifest" href="manifest.webmanifest">', '<link rel="manifest" href="../manifest.webmanifest">')
    (RAIZ / 'financas').mkdir(exist_ok=True); (RAIZ / 'financas/index.html').write_text(fin, encoding='utf-8')
    (RAIZ / 'index.html').write_text(casa(), encoding='utf-8')
    (RAIZ / 'config').mkdir(exist_ok=True); (RAIZ / 'config/index.html').write_text(pagina('config', 'Configurações', '../', seletor('config') + '\n<main id="cfg"></main>'), encoding='utf-8')
    (RAIZ / 'hub.svg').write_text(icone('hub'), encoding='utf-8')
    m = json.loads((d / 'manifest.webmanifest').read_text(encoding='utf-8'))
    m.update(name='Hub', short_name='Hub'); m['icons'][0]['src'] = 'hub.svg'
    for x in m['shortcuts']: x['url'] = x['url'].replace('./', './financas/', 1)
    m['share_target'] = {'action': './receber', 'method': 'POST', 'enctype': 'multipart/form-data', 'params': {'title': 'titulo', 'text': 'texto', 'url': 'url', 'files': [{'name': 'arquivos', 'accept': ['image/*', 'application/pdf', '.pdf', 'text/csv', 'text/comma-separated-values', 'application/x-ofx', '.csv', '.ofx']}]}}  # Android: "compartilhar" para o Hub; o sw.js separa o que vai para o Finanças e para o Notas
    m['shortcuts'].insert(2, {'name': 'Nova nota', 'short_name': 'Nota', 'url': './notas/#novo'})
    (RAIZ / 'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding='utf-8')
    (RAIZ / 'ocr').mkdir(exist_ok=True); (RAIZ / 'ocr/leitor.js').write_text(ler('ocr/leitor.js'), encoding='utf-8')  # o motor (motor.bin, por.bin, tesseract-core.js) já fica na pasta
    (RAIZ / 'casca.html').write_text(casca(), encoding='utf-8')
    conferir()
    (RAIZ / 'sw.js').write_text(ler('nucleo/sw.js').replace('__VERSAO__', time.strftime('%Y%m%d%H%M%S')), encoding='utf-8')
    (RAIZ / 'notas').mkdir(exist_ok=True); (RAIZ / 'notas/index.html').write_text(notas(), encoding='utf-8')
    print('hub pronto')

if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--exemplo': pathlib.Path(sys.argv[2]).write_text(notas(True).replace('href="../"', 'href="#hoje"').replace('href="../financas/"', 'href="#hoje"').replace('href="../notas/"', 'href="#hoje"').replace('href="../config/"', 'href="#hoje"').replace('<title>Notas</title>', '<title>Notas (prévia)</title><meta name="claude:search" content="Prévia do módulo Notas do hub: cartões, to-dos, quadros Kanban e SWOT, check-ins com ícones e treino com evolução de cargas, com dados de exemplo.">'), encoding='utf-8')
    else: main()
