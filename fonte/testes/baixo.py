from base import *
async def uma(p,b,c,pg,nome,cf):
    J=pg.evaluate; W=pg.wait_for_timeout
    await pg.goto(O); await W(900); await pg.frames[1].click('.ver-demo'); await W(3000); fr=lambda s: [f for f in pg.frames if s in f.url and f!=pg.main_frame][-1]; N=fr('/notas/'); F=fr('/financas/')
    if nome=='pc':
        await N.evaluate("()=>{location.hash='calendario'}"); await W(500); d=N.locator('.cl-d').nth(12); dia=await d.get_attribute('data-dia'); await d.click(button='right',position={'x':80,'y':60}); await W(300); t=await N.locator('.mhub button').first.inner_text(); await N.locator('.mhub button').first.click(); await W(400); cf('cartão no dia',f'{int(dia[8:])} de' in t and (await N.evaluate("()=>document.querySelector('.veu').innerText")).find(dia[8:]+'/'+dia[5:7])>=0,(t,dia,await N.evaluate("()=>document.querySelector('.veu').innerText.slice(0,200)"))); await pg.keyboard.press('Escape'); await N.evaluate("()=>{while(pilha.length)fecharCamada()}"); await W(500); await N.evaluate("()=>{location.hash='ano'}"); await N.wait_for_selector('.an-m'); await W(300); cf('alinhado',await N.evaluate("()=>Math.abs(document.querySelector('.an-b .btn').getBoundingClientRect().left-document.querySelector('.an-m').getBoundingClientRect().left)")<1); return
    await J("()=>{const x=Casca.lista.xs.find(a=>a.u.startsWith('financas/'));Casca.dividir(x.id,true)}"); await W(700)
    async def fora(f,sel): return await f.evaluate("(s)=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth).filter(e=>{const r=e.getBoundingClientRect();return r.top<0||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1}).length",sel)
    for p0 in (0.5,0.75):
        await J("(p)=>{Casca.lista.div.p=p;dispatchEvent(new Event('resize'))}",p0); await W(400); k=int(p0*100); await pg.screenshot(path=f'/tmp/hub-fotos/b{k}a.png')
        await F.locator('.barra [data-menu]').tap(); await W(600); await pg.screenshot(path=f'/tmp/hub-fotos/b{k}b.png'); cf(f'menu cabe {k}',await fora(F,'.lq-telas')==0); await F.evaluate("()=>fecharTudo()"); await W(300)
        await F.locator('.barra .mais').tap(); await W(600); await pg.screenshot(path=f'/tmp/hub-fotos/b{k}c.png'); cf(f'+ cabe {k}',await fora(F,'.lq,.lq-pe button,.lq-telas')==0); await F.evaluate("()=>fecharTudo()"); await W(300)
        await F.evaluate("()=>abrirForm({tipo:'diario'})"); await W(500); await pg.screenshot(path=f'/tmp/hub-fotos/b{k}d.png'); cf(f'formulário cabe {k}',await fora(F,'.folha')==0); await F.evaluate("()=>fecharTudo()"); await W(300)
roda(uma, moldura=True)
