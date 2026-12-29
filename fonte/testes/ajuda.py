from base import *
async def uma(p,b,c,pg,nome,cf):
    J=pg.evaluate; W=pg.wait_for_timeout; await demo(pg,'financas/#cartoes')
    toca=lambda s: pg.click(s) if nome=='pc' else pg.tap(s); q='[data-a=ajuda-folha]'
    for k,fn in (('antecipar','abrirAntecipar({})'),('adicionar','abrirAdicionar()'),('simular','abrirSimular()')):
        await J("()=>{"+fn+"}"); await W(500); await toca(q); await W(250)
        r=await J("()=>{const e=document.querySelector('.ajuda-p');if(!e)return null;const r=e.getBoundingClientRect();const x=document.elementFromPoint(r.left+20,r.top+20);return [r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,e.contains(x),!document.querySelector('.toast'),e.querySelectorAll('p').length]}"); cf(k,bool(r) and all(r),r); await pg.screenshot(path=f'/tmp/hub-fotos/aj-{nome}-{k}.png')
        await toca(q); await W(250); cf(k+': tocar de novo fecha',await pg.locator('.ajuda-p').count()==0); await toca(q); await W(200); cf(k+': abre outra vez',await pg.locator('.ajuda-p').count()==1)
        if nome=='pc': await pg.keyboard.press('Escape')
        else: await pg.go_back()
        await W(350); cf(k+': só o balão fecha',await pg.locator('.ajuda-p').count()==0 and await J("()=>pilha.length")==1,await J("()=>pilha.length")); await J("()=>fecharCamada()"); await W(400)
roda(uma)
