"""O "voltar" fecha o que está aberto antes de mudar de tela, e só sai do app sem nada aberto. Duas entradas: o aviso do aparelho (CloseWatcher) e o histórico."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    if nome == 'pc': return
    # CloseWatcher de mentira, para o teste apertar o "voltar" do aparelho: entrega ao mais novo da página pedida
    await c.add_init_script("""window.__cw=[];window.CloseWatcher=class{constructor(){__cw.push(this)}destroy(){const i=__cw.indexOf(this);if(i>=0)__cw.splice(i,1)}};window.__voltar=()=>{const g=__cw.pop();if(!g)return false;g.onclose?.();return true}""")
    J = pg.evaluate; W = pg.wait_for_timeout; fr = await exemplo(pg); N = fr('/notas/'); F = fr('/financas/')
    async def vai(m): await J("(m)=>{const x=Casca.lista.xs.find(a=>a.u.startsWith(m));document.querySelector(`[data-aba='${x.id}'] .aba-b`).click()}", m); await W(350)
    abertas = lambda f: f.evaluate("()=>document.querySelectorAll('.veu,.tela,.pop,.mhub,.leque').length")
    for jeito in ('moldura', 'quadro', 'histórico'):
        async def voltar(f):
            r = await (J("()=>__voltar()") if jeito == 'moldura' else f.evaluate("()=>__voltar()") if jeito == 'quadro' else J("()=>{const n=history.state.c;history.back();return n>0}")); await W(450); return r
        await vai('financas/'); await F.evaluate("()=>irPara('#cartoes')"); await W(400); await F.evaluate("()=>abrirAntecipar({})"); await W(400)
        cf(f'{jeito}: antecipar aberta', await abertas(F) == 1); cf(f'{jeito}: com o teclado aberto, fecha só ele', await F.evaluate("()=>!Teclado.aberto()") or (await voltar(F) and await F.evaluate("()=>!Teclado.aberto()") and await abertas(F) == 1)); cf(f'{jeito}: voltar fecha antecipar', await voltar(F) and await abertas(F) == 0 and F.url.endswith('#cartoes'), F.url)
        await F.evaluate("()=>abrirForm(A.E.lancamentos.find(l=>l.tipo==='diario'),{editar:true})"); await W(300); await F.evaluate("()=>{categorizar([A.E.lancamentos.find(l=>l.tipo==='diario').id])}"); await W(300); n = await abertas(F); await voltar(F); m = await abertas(F); await voltar(F); cf(f'{jeito}: duas janelas, uma por vez', n >= 2 and m == n - 1 and await abertas(F) == 0, (n, m, await abertas(F)))
        await vai('notas/'); await N.evaluate("()=>{location.hash='hoje'}"); await W(300); await N.evaluate("()=>{location.hash='q-KB'}"); await W(300); await N.evaluate("()=>AC.abrir({id:A.E.itens.find(t=>t.q==='KB').id})"); await W(350); await N.evaluate("()=>menuHub([['Um','',()=>{}],['Dois','',()=>{}]],80,300)"); await W(200)
        await voltar(N); cf(f'{jeito}: primeiro o menu', await N.locator('.mhub').count() == 0 and await N.locator('.veu').count() == 1); await voltar(N); cf(f'{jeito}: depois o cartão', await N.locator('.veu').count() == 0 and N.url.endswith('#q-KB'), N.url); await voltar(N); cf(f'{jeito}: depois a tela', N.url.endswith('#hoje'), N.url)
        await pg.locator('[data-k="busca"]').tap(); await W(300)
        if jeito != 'quadro': await voltar(N); cf(f'{jeito}: fecha a busca', not await J("()=>Busca.aberta")); 
        await J("()=>Busca.aberta&&Busca.fechar()"); await W(200)
    # até o começo: sem nada aberto nem tela para voltar, ninguém segura a saída
    for _ in range(40):
        if not await N.evaluate("()=>__quadro.podeVoltar()"): break
        await J("()=>__voltar()"); await W(120)
    await W(800); cf('no começo, sai do app', await J("()=>__cw.length===0&&history.state.c===0") and await N.evaluate("()=>__cw.length===0"), await J("()=>[__cw.length,history.state]"))
    n = await pg.locator('.aba').count(); await pg.locator('.aba.on .aba-x').tap(); await W(400); cf('x fecha a aba', await pg.locator('.aba').count() == n - 1); await pg.screenshot(path=f'{FOTOS}/voltar.png')
roda(uma, moldura=True)
