"""Estilo sóbrio: cartão em linhas de propriedades, um número por tela, check-ins em uma linha, menu no cabeçalho do quadro, colunas do tamanho do conteúdo. O clássico continua por extenso."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; cel = nome == 'cel'; await demo(pg, 'notas/#hoje')
    async def ir(u): await pg.goto(O + 'config/?simples'); await pg.goto(O + u); await W(800)
    # cartão
    await ir('notas/#q-KB'); t = await J("()=>{const t=A.E.itens.find(x=>x.nome==='Medir a janela');AC.abrir({id:t.id});return t.id}"); await W(400); f = pg.locator('.veu .fcorpo'); it = lambda: J("(i)=>{const x=A.E.itens.find(y=>y.id===i);return {d:x.d,q:x.q,c:x.c,tags:x.tags,rep:x.rep&&x.rep.f,lista:x.lista,txt:x.txt}}", t)
    cf('começa em linhas', await f.locator('.pr-b').count() >= 3 and await f.locator('.chips').count() == 0); cf('vazio fica em Adicionar', await f.locator('.pr-m button').count() >= 6)
    await f.locator('[data-v=d].pr-b').click(); await f.locator('.chip:has-text("Amanhã")').click(); cf('escolher a data fecha a linha', await f.locator('.pr-d').count() == 0 and 'amanhã' in (await f.locator('[data-v=d].pr-b').inner_text()).lower())
    await f.locator('.pr-m [data-v=rep]').click(); await f.locator('.chip:has-text("Toda semana")').click(); cf('repetição vira linha', await f.locator('[data-v=rep].pr-b').count() == 1)
    await f.locator('.pr-m [data-v=tags]').click(); await f.locator('.pr-d .chip[data-f=tag]').first.click(); cf('tags continuam abertas', await f.locator('.pr-d .chip.on').count() == 1)
    await f.locator('[data-v=c].pr-b').click(); cf('uma linha aberta por vez', await f.locator('.pr-d').count() == 1); await f.locator('.pr-d .chip:has-text("Fazendo")').click()
    await f.locator('.pr-m [data-f=item]').click(); await W(80); await pg.keyboard.type('Item novo'); await f.locator('.pr-m [data-f=coment]').click(); await W(80); await pg.keyboard.type('Um comentário'); await pg.screenshot(path=f'{FOTOS}/enxuto-{nome}.png')
    await f.locator('.pe .btn.pri').click(); await W(500); r = await it(); cf('gravou tudo', r['d'] == '2026-12-30' and r['rep'] == 'sem' and len(r['tags']) == 1 and r['lista'][0]['t'] == 'Item novo' and await J("(i)=>colDe(quadroDe(A.E,'KB'),A.E.itens.find(x=>x.id===i))===quadroDe(A.E,'KB').cols[1].id", t), r); cf('e o comentário', await J("(i)=>A.E.comentarios.some(x=>x.de===i&&x.t==='Um comentário')", t))
    await J("()=>abrirCartao({})"); await W(400); cf('nota nova já mostra a data', await f.locator('.pr.ab .chip:has-text("Hoje")').count() == 1); await J("()=>fecharCamada()"); await W(300)
    # cabeçalho e colunas
    h = await J("()=>[...document.querySelectorAll('.colunas > .col')].map(x=>x.offsetHeight)"); cf('coluna do tamanho do conteúdo', len(set(h)) > 1 and min(h) < 300, h)
    if cel:
        v = await J("()=>[...document.querySelectorAll('.topo .ib')].filter(x=>x.offsetWidth&&!x.matches('.seta')).length"); cf('cabeçalho com até 2 botões', v <= 2, v); await pg.click('.topo .mm-b'); await W(300); tx = await pg.inner_text('.mhub'); cf('o resto no menu', 'Ajustar quadro' in tx and 'Selecionar' in tx, tx); await pg.locator('.mhub button:has-text("Ajustar quadro")').click(); await W(400); cf('e funciona', await pg.locator('.veu h2:has-text("Ajustar quadro")').count() == 1); await J("()=>fecharCamada()"); await W(300)
    # check-ins
    for u in ('notas/#hoje', ''):
        await ir(u); r = await J("()=>{const g=document.querySelector('.habs');return [new Set([...g.children].map(x=>Math.round(x.getBoundingClientRect().top))).size,g.scrollWidth>g.clientWidth,document.documentElement.scrollWidth<=innerWidth,document.querySelector('.lista .cx').getBoundingClientRect().top]}"); cf(f'check-ins {u or "início"}', r[2] and (not cel or (r[0] == 1 and r[1] and r[3] < 560)), r)
        if cel: await J("()=>{document.querySelector('.habs').scrollLeft=120}"); await W(100); await J("()=>render()"); x = await J("()=>document.querySelector('.habs').scrollLeft"); cf('continua onde estava', x == 120, x)
        cf('fechamentos lado a lado', await J("()=>{const x=[...document.querySelectorAll('.fech .btn')].map(e=>e.getBoundingClientRect().top);return x.length===2&&x[0]===x[1]}"))
    # um número por tela, sem letras
    for u, s in (('financas/#economias', '10.764,00'), ('financas/#cartoes', '')):
        await ir(u); r = await J("()=>[document.querySelectorAll('.ct-topo').length,document.querySelectorAll('.ct-c.on strong').length&&getComputedStyle(document.querySelector('.ct-c.on strong')).display,document.querySelector('.ct-topo').innerText,document.querySelectorAll('.ct-det .ct-h').length]"); cf(f'número no alto {u}', r[0] == 1 and r[1] == 'none' and s in r[2] and 'R$' in r[2] and r[3] == 0, r); await pg.locator('.ct-c').nth(1).click(); await W(500); r2 = await pg.inner_text('.ct-topo'); cf('acompanha a escolha', 'R$' in r2 and await pg.locator('.ct-det .ct-h').count() == 0, r2); await pg.screenshot(path=f"{FOTOS}/enxuto-{nome}-{u.split('#')[1]}.png")
    await ir('financas/#totais')
    if cel: await pg.locator('.dob').first.click(); await W(300)
    tx = await pg.locator('.calc').all_inner_texts(); cf('conta em palavras', 'entradas menos tudo o que sai' in tx[0] and await J("()=>![...document.querySelectorAll('.dot,.bol')].some(x=>/^[DECRF]$/.test(x.textContent.trim()))"), tx)
    # clássico
    await J("()=>Ajustes.mudar({estilo:'classico'})"); await ir('financas/#economias'); cf('clássico: número no quadro', await pg.locator('.ct-topo').count() == 0 and await pg.locator('.ct-det .ct-h').count() == 1); await ir('financas/#totais'); cf('clássico: letras', await J("()=>[...document.querySelectorAll('.calc .dot')].some(x=>x.textContent.trim()==='D')")); await ir('notas/#q-KB'); await J("()=>AC.abrir({id:A.E.itens.find(x=>x.q==='KB').id})"); await W(400); cf('clássico: cartão por extenso', await pg.locator('.veu .prs').count() == 0 and await pg.locator('.veu [data-f=d]').count() == 3)
roda(uma)
