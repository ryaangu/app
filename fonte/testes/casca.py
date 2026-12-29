from base import *
async def uma(p,b,c,pg,nome,cf):
    J=pg.evaluate; W=pg.wait_for_timeout
    def fr(parte): 
        xs=[f for f in pg.frames if parte in f.url and f!=pg.main_frame]; return xs[-1] if xs else None
    await pg.goto(O); await W(900); ini=pg.frames[1]; cf('moldura',await J("()=>!!window.Casca") and await ini.evaluate("()=>NA_CASCA"))
    await ini.click('.ver-demo'); await W(2500); r=await J("()=>[...document.querySelectorAll('.aba')].map(a=>a.innerText.trim()+(a.classList.contains('on')?'*':''))"); cf('exemplo',len(r)==3 and r[2].endswith('*'),(r,pg.url)); await W(2500); cf('os outros já abertos',len(pg.frames)==4,[f.url for f in pg.frames]); await pg.screenshot(path=f'/tmp/hub-fotos/c1{nome}.png')
    A=lambda i: pg.locator('.aba-b').nth(i); N=fr('/notas/'); F=fr('/financas/'); H=[f for f in pg.frames if f.url.split('#')[0].endswith('/app/') and f!=pg.main_frame][0]
    # tempo
    T="(i)=>new Promise(ok=>{const t=performance.now();document.querySelectorAll('.aba-b')[i].click();requestAnimationFrame(()=>requestAnimationFrame(()=>ok(Math.round(performance.now()-t))))})"
    print('   tempo de troca (ms):',[await J(T,i) for i in (1,2,0,1,2)]); await W(300)
    # histórico de cada um
    await N.evaluate("()=>{location.hash='quadros'}"); await W(300); await N.evaluate("()=>{location.hash='q-KB'}"); await W(300); cf('hash síncrono',await N.evaluate("()=>{location.hash='notas';const r=location.hash;return r}")=='#notas'); await W(300)
    await A(1).click(); await W(200); await F.evaluate("()=>{irPara('#totais')}"); await W(400); await A(2).click(); await W(200)
    cf('endereço',pg.url.endswith('/notas/#notas'),pg.url); await pg.go_back(); await W(500); cf('voltar só no Notas',await N.evaluate("()=>location.hash")=='#q-KB' and await F.evaluate("()=>location.hash")=='#totais',(N.url,F.url)); await pg.go_back(); await W(500); cf('mais um',N.url.endswith('#quadros'),N.url)
    await A(1).click(); await W(200); await pg.go_back(); await W(600); cf('voltar no Finanças',F.url.split('#')[-1] in('saldos','') or not '#' in F.url,F.url)
    # janela e voltar
    await A(2).click(); await N.evaluate("()=>{location.hash='hoje'}"); await W(300); await N.evaluate("()=>AC.adicionar({})"); await W(400); cf('janela aberta',await N.locator('.veu').count()==1); await pg.go_back(); await W(500); cf('voltar fecha a janela',await N.locator('.veu').count()==0 and N.url.endswith('#hoje'),N.url)
    # botão de voltar do módulo
    await N.evaluate("()=>{location.hash='q-KB'}"); await W(300); await N.click('.volta-mod button'); await W(500); cf('voltar do módulo',N.url.endswith('#hoje'),N.url); cf('conta certa',await J("()=>history.state.c")<=4,await J("()=>history.state"))
    # ligações entre módulos
    await N.evaluate("()=>{location.hash='q-VB'}"); await W(300); await N.evaluate("()=>irFinancas('cartoes')"); await W(700); cf('Notas para Finanças',await J("()=>Casca.lista.xs.length")==3 and F.url.endswith('#cartoes') and await F.locator('.volta-mod').count()+await F.locator('.volta').count()>0,F.url); await pg.screenshot(path=f'/tmp/hub-fotos/c2{nome}.png')
    if await F.locator('.volta-mod').count(): await F.click('.volta-mod button'); await W(500); cf('volta ao quadro',pg.url.endswith('#q-VB'),pg.url)
    await N.evaluate("()=>irFinancas('novo=diario')"); await W(700); cf('novo gasto na aba viva',await F.locator('.veu, .tela').count()>0); await F.evaluate("()=>fecharTudo()"); await W(300)
    await H.evaluate("()=>AC.ir({v:'q-KB'})"); await W(600); cf('Início para o quadro',pg.url.endswith('#q-KB'),pg.url); await H.evaluate("()=>AC.fechar_mes()"); await W(600); cf('fechamento',await N.locator('.fm').count()==1)
    await N.locator('.fm-s button').nth(1).click(); await W(300); await N.click('[data-fm="fin"]'); await W(700); cf('ida ao Finanças',F.url.endswith('#fechamento'),F.url); await A(2).click(); await W(700); cf('volta no mesmo passo',await N.locator('.fm').count()==1 and 'Dinheiro' in await N.locator('.fm-h').inner_text(),await N.locator('.fm').count()); await N.evaluate("()=>{while(pilha.length)fecharCamada()}"); await W(300)
    # dados iguais
    await N.evaluate("()=>alterar(E=>{E.itens[0].nome='Trocado aqui'})"); await W(900); cf('Início acompanha',await H.evaluate("()=>A.E.itens.some(x=>x.nome=='Trocado aqui')"))
    # dividir
    await pg.click('#abas-f [data-k="div"]'); await W(200); await pg.locator('.mhub button').filter(has_text='Com ').nth(1).click(); await W(900); cf('dividida',await J("()=>document.querySelectorAll('.mod-t.on').length")==2); await pg.screenshot(path=f'/tmp/hub-fotos/c3{nome}.png')
    v=await J("()=>Casca.lista.div"); await A(0).click(); await W(300); 
    d=await J("()=>{const r=document.getElementById('divisor').getBoundingClientRect();return r.width?[r.x+r.width/2,r.y+r.height/2,r.width]:null}"); print('   par',v,d)
    if d is None: await pg.locator('.aba.par .aba-b').first.click(); await W(300); d=await J("()=>{const r=document.getElementById('divisor').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width]}")
    await pg.mouse.move(d[0],d[1]); await pg.mouse.down(); await pg.mouse.move(d[0]+(150 if nome=='pc' else 0),d[1]+(0 if nome=='pc' else 120),steps=5); await pg.mouse.up(); cf('divisor',abs((await J("()=>Casca.lista.div.p"))-.5)>.05,await J("()=>Casca.lista.div"))
    await pg.click('#divisor > span'); await W(300); await pg.screenshot(path=f'/tmp/hub-fotos/c6{nome}.png'); await pg.locator('.mhub button',has_text='Ficar só').first.click(); await W(300); cf('juntar',await J("()=>document.querySelectorAll('.mod-t.on').length")==1)
    if nome=='pc':
        async def solta(i,x,y,foto=None):
            bb=await A(i).bounding_box(); await pg.mouse.move(bb['x']+30,bb['y']+15); await pg.mouse.down(); await pg.mouse.move(bb['x']+60,bb['y']+17,steps=3); await pg.mouse.move(x,y,steps=6); await W(150)
            if foto: await pg.screenshot(path=foto)
            await pg.mouse.up(); await W(700)
        await solta(0,700,20); r=await J("()=>[...document.querySelectorAll('.aba')].map(a=>a.innerText.trim())"); cf('ordem',r[-1]=='Início',r)
        await solta(0,1400,500,'/tmp/hub-fotos/c4pc.png'); cf('borda divide',await J("()=>!!Casca.lista.div && Casca.lista.div.b==Casca.lista.at")); await pg.click('#divisor > span'); await W(200); await pg.locator('.mhub button',has_text='Ficar só').last.click()
        async with c.expect_page() as e: await solta(0,700,500,'/tmp/hub-fotos/c5pc.png')
        w=await e.value; await w.wait_for_timeout(1500); cf('vira janela',await w.locator('.aba').count()==1 and await pg.locator('.aba').count()==2); await w.close()
        await pg.keyboard.press('Alt+1'); await W(200); cf('Alt+1',await J("()=>Casca.lista.xs[0].id==Casca.lista.at"))
    await pg.reload(); await W(1500); cf('recarregar mantém',await J("()=>Casca.lista.xs.length")==(2 if nome=='pc' else 3)); 
    await pg.locator('.hub-demo').click(); await W(1500); cf('sair do exemplo',await J("()=>!HUB_DEMO") and pg.url.endswith('/app/'),pg.url)
roda(uma, moldura=True)
