"""Busca do Hub, criar pela frase, conjuntos de abas e arrastar do Finanças para o Notas."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; fr = await exemplo(pg); N = fr('/notas/'); F = fr('/financas/')
    cf('listas de telas iguais', await F.evaluate("()=>TELAS_FIN.map(t=>t[0]).join()") == await J("()=>TELAS_BUSCA.financas.map(t=>t[0]).join()") and await N.evaluate("()=>TELAS_NOTAS.map(t=>t[0]).join()") == await J("()=>TELAS_BUSCA.notas.filter(t=>true).map(t=>t[0]).join()"))
    T = await N.evaluate("""()=>{const h='2026-12-29';return ['ligar pro dentista amanhã','Pagar IPVA 04/01','academia toda segunda','revisar contas todo dia 5 #casa','comprar pão','reunião na sexta','viajar mês que vem','trocar filtro em 3 semanas','mandar relatório dia 31','estudar inglês todo dia','ver filme depois de amanhã','festa 10/02/27'].map(t=>{const r=lerTarefa(t,h);return [r.nome,r.d,r.rep,r.tags.join()].join('|')})}""")
    cf('frases', T == ['Ligar pro dentista|2026-12-30||', 'Pagar IPVA|2027-01-04||', 'Academia|2027-01-04|sem|', 'Revisar contas|2027-01-05|mes|casa', 'Comprar pão|||', 'Reunião|2027-01-01||', 'Viajar|2027-01-01||', 'Trocar filtro|2027-01-19||', 'Mandar relatório|2026-12-31||', 'Estudar inglês|2026-12-29|dia|', 'Ver filme|2026-12-31||', 'Festa|2027-02-10||'], T)
    async def busca(q):
        if not await J("()=>Busca.aberta"):
            if nome == 'pc': await pg.keyboard.press('Control+k')
            else: await pg.locator('[data-k="busca"]').tap()
        await pg.wait_for_selector('.bu input'); await W(350); await pg.fill('.bu input', q); await W(150); return await J("()=>[...document.querySelectorAll('.bu-i')].map(b=>[b.querySelector('em').innerText,b.querySelector('b').innerText,b.querySelector('small')?.innerText||''])")
    r = await busca('arrumar'); cf('acha quadro', r and r[0][:2] == ['Quadro', 'Arrumar o quarto'], r); await pg.screenshot(path=f'{FOTOS}/bu1{nome}.png'); await pg.keyboard.press('Enter'); await W(500); cf('abre quadro', pg.url.endswith('#q-KB'), pg.url)
    r = await busca('comprar tinta'); cf('acha cartão', r and r[0][:2] == ['Cartão', 'Comprar tinta'], r); await pg.keyboard.press('Enter'); await W(500); cf('abre cartão', await N.locator('.veu .tit').input_value() == 'Comprar tinta'); await N.evaluate("()=>{while(pilha.length)fecharCamada()}"); await W(200)
    r = await busca('mercado'); cf('acha categoria e lançamento', any(x[0] == 'Categoria' for x in r) and any(x[0] == 'Lançamento' for x in r), r); await J("()=>[...document.querySelectorAll('.bu-i')].find(b=>b.querySelector('em').innerText==='Categoria').click()"); await W(600); cf('abre categoria', await F.locator('.gc').count() == 1); await F.evaluate("()=>fecharTudo()"); await W(200)
    r = await busca('fechamento'); cf('acha tela', ['Tela', 'Fechamento do mês'] in [x[:2] for x in r], r)
    n0 = await F.evaluate("()=>A.E.lancamentos.length"); r = await busca('mercado 45,90'); cf('propõe gasto', r[0][0] == 'Lançar' and '45,90' in r[0][1], r[:3]); await pg.screenshot(path=f'{FOTOS}/bu2{nome}.png'); await pg.keyboard.press('Enter'); await W(700); cf('abre o formulário sem gravar', await F.evaluate("()=>A.E.lancamentos.length") == n0 and await F.locator('.veu, .tela').count() == 1); await F.evaluate("()=>fecharTudo()"); await W(300)
    r = await busca('ligar pro dentista amanhã'); cf('propõe tarefa', r[0] == ['Criar tarefa', 'Ligar pro dentista', 'amanhã'], r[:2]); await pg.keyboard.press('Enter'); await W(700); cf('cria a tarefa', await N.evaluate("()=>A.E.itens.some(t=>t.nome==='Ligar pro dentista'&&t.d===addDias(hojeISO(),1))") and await N.locator('.veu').count() == 1); await N.evaluate("()=>{while(pilha.length)fecharCamada()}"); await W(200)
    r = await busca('zzqq'); cf('sem resultado oferece criar', r and r[-1][0] == 'Criar tarefa', r)
    if nome == 'pc': await pg.keyboard.press('Escape')
    else: await pg.locator('.bu [data-x]').tap()
    await W(200); cf('fecha', not await J("()=>Busca.aberta"))
    # conjuntos
    abas = lambda: J("()=>Casca.lista.xs.map(x=>x.u)"); a0 = await abas(); await pg.locator('.aba-n').click(); await W(200); await pg.locator('.mhub button', has_text='Conjuntos de abas').click(); await W(300); await pg.fill('.cj form input', 'Estudo'); await pg.click('.cj form .pri'); await W(200); await pg.screenshot(path=f'{FOTOS}/bu3{nome}.png'); cf('guarda', await J("()=>Casca.conjuntos().map(c=>c.n).join()") == 'Estudo')
    await pg.locator('.cj-a', has_text='Fechar o mês').click(); await W(1500); r = await abas(); cf('sugestão abre dividida', len(r) == 2 and r[0] == 'financas/#fechamento' and r[1].startswith('notas/#q-') and await J("()=>document.querySelectorAll('.mod-t.on').length") == 2, r); await pg.screenshot(path=f'{FOTOS}/bu4{nome}.png')
    await pg.locator('.toast button').click(); await W(900); cf('desfazer traz as de antes', await abas() == a0, (a0, await abas())); await pg.locator('.aba-n').click(); await W(200); await pg.locator('.mhub button', has_text='Fechar o mês').click(); await W(900); cf('pelo menu', len(await abas()) == 2)
    # arrastar do Finanças para o Notas
    await J("()=>Casca.abrirConjunto(null,{n:'x',xs:[{u:'financas/#lancamentos',t:''},{u:'notas/#q-KB',t:''}],div:[0,1,.5],at:0})"); await W(1800); N = fr('/notas/'); F = fr('/financas/')
    async def meio(f, sel, i=0): b2 = await f.locator(sel).nth(i).bounding_box(); return b2['x'] + min(60, b2['width'] / 2), b2['y'] + min(18, b2['height'] / 2)
    await F.evaluate("()=>{const e=document.querySelector('.item[data-editar]');e.scrollIntoView({block:'center'})}"); await W(300); idl = await F.evaluate("()=>{const e=[...document.querySelectorAll('.item[data-editar]')].find(e=>{const r=e.getBoundingClientRect();return r.top>110&&r.bottom<innerHeight-110});e.id='origem';return e.dataset.editar}"); ref = 'f:lan:' + idl
    cdp = await c.new_cdp_session(pg)
    async def leva(de, para, foto=None):
        if nome == 'pc':
            await pg.mouse.move(*de); await pg.mouse.down(); await pg.mouse.move(de[0] + 15, de[1] + 4, steps=2); await pg.mouse.move(*para, steps=8); await W(200)
            if foto: await pg.screenshot(path=foto)
            await pg.mouse.up()
        else:
            tq = lambda t, *pt: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': pt[0], 'y': pt[1]}] if pt else []})
            await tq('touchStart', *de); await W(650)
            for k in range(1, 9): await tq('touchMove', de[0] + (para[0] - de[0]) * k / 8, de[1] + (para[1] - de[1]) * k / 8); await W(40)
            await W(150)
            if foto: await pg.screenshot(path=foto)
            await tq('touchEnd')
        await W(500)
    k = await N.evaluate("()=>document.querySelector('[data-cartao]').dataset.cartao"); await leva(await meio(F, '#origem'), await meio(N, '[data-cartao]'), f'{FOTOS}/bu5{nome}.png'); cf('solto no cartão vira ligação', await N.evaluate("([k,r])=>A.E.itens.find(t=>t.id===k).liga?.includes(r)", [k, ref]), await N.evaluate("(k)=>A.E.itens.find(t=>t.id===k).liga", k)); cf('origem não abriu nem mudou', await F.locator('.veu, .tela, .pop').count() == 0)
    cf('nome da ligação', await N.evaluate("(r)=>verRef(r)?.nome===Fin.C.todos.find(l=>l.id===r.slice(6)).descricao&&/\\d\\d\\/\\d\\d/.test(verRef(r).sub)", ref) , await N.evaluate("(r)=>JSON.stringify(verRef(r))", ref))
    await N.evaluate("()=>{location.hash='q-VB'}"); await W(600); n = await N.evaluate("()=>A.E.blocos.filter(b=>b.q==='VB').length"); bb = await J("()=>{const r=[...document.querySelectorAll('.mod-t.on')].at(-1).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"); await leva(await meio(F, '#origem'), bb); r = await N.evaluate("()=>A.E.blocos.filter(b=>b.q==='VB').length"); cf('solto no vision board vira bloco', r == n + 1, (n, r))
    await N.evaluate("()=>Passos.ir(false)"); cf('desfaz', await N.evaluate("()=>A.E.blocos.filter(b=>b.q==='VB').length") == n)
    await F.evaluate("()=>irPara('#economias')"); await W(500); ok = await F.evaluate("()=>{const e=document.querySelector('[data-pqm],[data-ct=\"pq\"]:not([data-v=\"*\"])');return Ligar.de(e)}"); cf('porquinho pode ligar', ok and ok['ref'].startswith('f:pq:'), ok); await F.evaluate("(d)=>Ligar.escolher(d)", ok); await W(900); N = [f for f in pg.frames if '/notas/' in f.url and f != pg.main_frame][-1]; cf('sem arrastar, escolhe na lista', await N.locator('.veu [data-ref^="q:"]').count() > 0); await N.locator('.veu [data-ref="q:VB"]').click(); await W(500); cf('ligou pelo menu', await N.evaluate("(r)=>A.E.blocos.some(b=>b.q==='VB'&&b.ref===r)", ok['ref']))
roda(uma, moldura=True)
