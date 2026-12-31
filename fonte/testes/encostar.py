"""Arrastar um quadro da lateral até um dos lados divide a tela; no meio não faz nada; já dividida, abre no outro lado."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    if nome != 'pc': return
    J = pg.evaluate; W = pg.wait_for_timeout; q = await exemplo(pg); await J("()=>Casca.ir(Casca.base+'notas/#q-KB')"); await W(1200); D = "()=>{const d=Casca.lista.div;const u=(i)=>Casca.lista.xs.find(x=>x.id===i)?.u;return d&&[u(d.a),u(d.b)]}"
    N = lambda: [f for f in pg.frames if '/notas/' in f.url and '#q-KB' in f.url][-1]
    async def leva(alvo, k, solta=True):
        bx = await N().locator(f'.lateral a[href="#q-{alvo}"]').bounding_box(); await pg.mouse.move(bx['x'] + 60, bx['y'] + 15); await pg.mouse.down(); await pg.mouse.move(bx['x'] + 90, bx['y'] + 15, steps=4); await pg.mouse.move(k, 450, steps=8); await W(250); g = await J("()=>{const g=document.getElementById('guia');return g.hidden?'':g.innerText}"); await pg.screenshot(path=f'{FOTOS}/encostar{k}.png')
        if not solta: await pg.keyboard.press('Escape')
        await pg.mouse.up(); await W(900); return g
    ordem = "()=>A.E.quadros.slice().sort(porOrd).map(x=>x.id+(x.pasta||'')).join()"; o = await N().evaluate(ordem)
    g = await leva('SW', 800); cf('no meio, nada', g == '' and await J(D) is None, g)
    await N().evaluate("()=>{while(Passos.feitos.length)Passos.ir(false)}"); await W(300); o = await N().evaluate(ordem)
    g = await leva('SW', 1350, False); cf('Esc desiste', 'direita' in g and await J(D) is None, g); await W(300)
    g = await leva('SW', 1350); r = await J(D); cf('à direita', 'direita' in g and r == ['notas/#q-KB', 'notas/#q-SW'], [g, r]); cf('a ordem dos quadros não muda', await N().evaluate(ordem) == o); await pg.screenshot(path=f'{FOTOS}/encostar-fim.png')
    await J("()=>{const x=Casca.lista.xs.find(a=>a.u==='notas/#q-KB');Casca.juntar();document.querySelector(`[data-aba='${x.id}'] .aba-b`).click()}"); await W(700); g = await leva('LV', 420); r = await J(D); cf('à esquerda', 'esquerda' in g and r == ['notas/#q-LV', 'notas/#q-KB'], [g, r])
roda(uma, moldura=True)
