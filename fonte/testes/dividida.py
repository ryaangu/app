from base import *
async def uma(p,b,c,pg,nome,cf):
    if nome=='pc': return
    J=pg.evaluate; W=pg.wait_for_timeout; await pg.set_viewport_size({'width':390,'height':756}); await pg.goto(O); await W(900); await pg.frames[1].click('.ver-demo'); await W(2800); F=[f for f in pg.frames if '/financas/' in f.url and f!=pg.main_frame][-1]
    await J("()=>{const x=Casca.lista.xs.find(a=>a.u.startsWith('financas/'));Casca.dividir(x.id,true)}"); await W(600)
    SOB="""()=>{const r=[...document.querySelectorAll('.lq .lq-ic,.lq-pe button,.lq-fr button,.lq-x')].map(e=>e.getBoundingClientRect());let n=0;for(let i=0;i<r.length;i++){if(r[i].top<0||r[i].bottom>innerHeight)n++;for(let j=i+1;j<r.length;j++)if(r[i].left<r[j].right-1&&r[j].left<r[i].right-1&&r[i].top<r[j].bottom-1&&r[j].top<r[i].bottom-1)n++}return n}"""
    H=lambda: F.evaluate("()=>innerHeight")
    async def arr(y): 
        d=await J("()=>{const r=document.querySelector('#divisor>span').getBoundingClientRect();return [r.x+10,r.y+8]}"); await pg.mouse.move(*d); await pg.mouse.down(); await pg.mouse.move(d[0],y,steps=6); await pg.mouse.up(); await W(300)
    await F.locator('.barra .mais').tap(); await W(500); h0=await H(); await arr(330); await W(200); cf('leque se refaz ao mudar a altura',await F.evaluate(SOB)==0 and await H()>h0,(await F.evaluate(SOB),h0,await H())); await pg.screenshot(path='/tmp/hub-fotos/a1.png'); await F.locator('.lq-x').tap(); await W(400)
    await arr(150); g=await H(); cf('sobe bem mais',g>550,g); await pg.screenshot(path='/tmp/hub-fotos/a2.png'); await arr(620); q=await H(); cf('desce bem mais',q<170,q); await pg.screenshot(path='/tmp/hub-fotos/a3.png')
    await F.locator('.barra .mais').tap(); await W(600); cf('cresce para o +',await H()>=375 and await F.evaluate(SOB)==0,(await H(),await F.evaluate(SOB))); await pg.screenshot(path='/tmp/hub-fotos/a4.png'); await F.locator('.lq[data-k=diario]').tap(); await W(700); cf('formulário com espaço',await H()>=375 and await F.locator('.veu, .tela').count()==1,await H()); await pg.screenshot(path='/tmp/hub-fotos/a5.png'); await F.evaluate("()=>fecharTudo()"); await W(500); cf('volta ao tamanho',await H()==q,(await H(),q))
    await F.locator('.barra [data-menu]').tap(); await W(600); cf('menu inteiro',await F.evaluate("()=>{const d=document.querySelector('.lq-telas');const r=d.getBoundingClientRect();return r.top>=0&&d.scrollHeight<=d.clientHeight+1}")); await pg.screenshot(path='/tmp/hub-fotos/a6.png')
roda(uma, moldura=True)
