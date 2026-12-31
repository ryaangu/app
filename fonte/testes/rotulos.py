"""Sóbrio: rótulos com a mesma caixa em todo o Hub (nome do dono fica como ele escreveu), gastos em lista, atalhos de Saldos, Ajustar quadro em linhas, calendário neutro e telas vazias iguais."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; cel = nome == 'cel'; await demo(pg, 'financas/#saldos')
    async def ir(u): await pg.goto(O + 'config/?simples'); await pg.goto(O + u); await W(800)
    MIN = "()=>[...document.querySelectorAll('.btn,.chip,.calc .tx>b,.barra a span,.sec,.ini-t,.topo h1')].filter(e=>e.offsetWidth&&!e.closest('.barra')).map(e=>e.textContent.trim()).filter(t=>/^\\p{Ll}/u.test(t))"
    for u in ('saldos', 'totais', 'economias', 'lancamentos', 'orcamento', 'contas'): await ir('financas/#' + u); x = await J(MIN); cf('rótulos em ' + u, not x, x)
    await ir('financas/#cartoes'); t = await pg.locator('.ct-c b').all_inner_texts(); cf('nome do cartão como o dono escreveu', 'roxo' in t and 'Todos' in t, t); await J("()=>render()"); await W(150); cf('continua depois de redesenhar', await pg.locator('.ct-c.tudo b').inner_text() == 'Todos')
    await ir('financas/#saldos'); cf('atalhos sem repetir o menu', await pg.locator('.ini-at button').count() == 2)
    await ir('financas/#totais'); n = await pg.locator('.gl').count(); cf('gastos em lista', n == 6 and await pg.locator('.mapa').count() == 0, n); await pg.click('[data-a=gastos-outras]'); await W(250); cf('mostra as outras', await pg.locator('.gl').count() > n); cf('soma bate com o total', await J("()=>{const v=t=>+t.replace(/[^\\d,]/g,'').replace(',','.');const s=[...document.querySelectorAll('.gl .vl b')].reduce((a,x)=>a+v(x.textContent),0);return Math.abs(s-v(document.querySelector('.gt b').textContent))<0.01}")); await pg.locator('.gl').first.click(); await W(400); cf('abre a categoria', await J("()=>pilha.length") == 1)
    # ajustar quadro
    await ir('notas/#q-KB'); await J("()=>ajustarQuadro('KB')"); await W(400); f = pg.locator('.veu .fcorpo'); cf('ajustar em linhas', await f.locator('.pr-b').count() == 3 and await f.locator('.chips').count() == 0); await f.locator('.pr-b[data-v=pasta]').click(); await f.locator('.chip:has-text("Trabalho")').click(); cf('escolha aparece na linha', 'Trabalho' in await f.locator('.pr-b[data-v=pasta]').inner_text()); await f.locator('.pe .btn.pri').click(); await W(400); cf('gravou', await J("()=>quadroDe(A.E,'KB').pasta") == 'Trabalho'); await J("()=>Passos.ir(false)")
    # calendário e vazias
    await ir('notas/#calendario'); await pg.screenshot(path=f'{FOTOS}/rot-{nome}-cal.png'); cf('calendário sem cor de quadro', await J("()=>new Set([...document.querySelectorAll('.cl-p i:not(.k-contas):not(.f),.cl-e:not(.k-contas):not(.vira)')].filter(x=>!x.closest('.sel')).map(x=>getComputedStyle(x).backgroundColor)).size") <= 1)
    for u in ('financas/#devem',): await ir(u); r = await J("()=>{const v=document.querySelector('.vazio');return [getComputedStyle(v).alignItems,v.firstElementChild.offsetWidth]}"); cf('tela vazia', r == ['center', 44], r)
    await ir('notas/#notas'); r = await J("()=>{document.getElementById('raiz').innerHTML=vazioHtml('Nada');const v=document.querySelector('.vazio');return [getComputedStyle(v).alignItems,v.firstElementChild.offsetWidth]}"); cf('igual no Notas', r == ['center', 44], r)
    await J("()=>Ajustes.mudar({estilo:'classico'})"); await ir('financas/#totais'); cf('clássico: mapa e minúsculas', await pg.locator('.mapa').count() == 1 and 'performance' in ' '.join(await pg.locator('.calc').all_inner_texts()))
roda(uma)
