"""Mapa de ligações e dependências: o que vira ponto e linha, toque, zoom, em volta, níveis, criar ligação pelo mapa e nada de valor no desenho."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'notas/#quadros'); await pg.click('.topo [data-v=mapa]'); await W(1500)
    await pg.screenshot(path=f'{FOTOS}/mp1{nome}.png'); r = await J("()=>[Mapa.g.nos.size,Mapa.g.ls.length,[...Mapa.pos.values()].every(p=>isFinite(p.x+p.y)),Mapa.g.ls.some(l=>l.t==='dep'),Mapa.g.ls.some(l=>l.b[0]==='f')]"); cf('pontos e linhas', r[0] > 10 and r[1] > 10 and all(r[2:]), r)
    r = await J("()=>{const s=new Set();for(const l of Mapa.g.ls){if(!Mapa.g.nos.has(l.a)||!Mapa.g.nos.has(l.b))return 'solta';const k=l.a+l.b+l.t;if(s.has(k))return 'dobro';s.add(k)}const fora=A.E.itens.flatMap(t=>(t.dep||[]).map(d=>[d,t.id])).filter(([a,b])=>!Mapa.g.ls.some(l=>l.t==='dep'&&l.a==='i:'+a&&l.b==='i:'+b));return fora}"); cf('toda dependência está no mapa', r == [], r)
    cf('cabe na tela', await J("()=>{const m=document.querySelector('.mp').getBoundingClientRect();const b=document.getElementById('barra');const f=getComputedStyle(b).display==='none'?innerHeight:b.getBoundingClientRect().top;return m.bottom<=f+1&&document.documentElement.scrollWidth<=innerWidth}")); cf('nada sai do desenho', await J("()=>[...Mapa.g.nos.keys()].every(k=>{const [x,y]=Mapa.tela2(Mapa.pos.get(k));return x>0&&x<Mapa.w&&y>0&&y<Mapa.h})"))
    ponto = "(id)=>{const b=Mapa.c.getBoundingClientRect();const [x,y]=Mapa.tela2(Mapa.pos.get(id));return [b.left+x,b.top+y]}"
    toca = pg.mouse.click if nome == 'pc' else pg.touchscreen.tap; x, y = await J(ponto, 'i:I2'); await toca(x, y); await W(400); tx = await pg.inner_text('.mp-p'); cf('tocar mostra o que liga', await J("()=>Mapa.sel") == 'i:I2' and 'depois de' in tx.lower(), tx); await pg.screenshot(path=f'{FOTOS}/mp2{nome}.png')
    await pg.click('.mp-b [data-a=mp-volta]'); await W(500); r = await J("()=>[Mapa.g.nos.size,Mapa.foco]"); cf('só em volta', r[1] == 'i:I2' and 1 < r[0] < 40 and await pg.locator('.mp-f').count() == 1, r); await pg.click('.mp-f'); await W(400); cf('volta ao inteiro', await J("()=>!Mapa.foco"))
    z = await J("()=>Mapa.cam.z"); await J("()=>Mapa.zoom(2,50,50)"); await W(200); cf('zoom', abs(await J("()=>Mapa.cam.z") - 2 * z) < .01)
    await pg.fill('#mp-b', 'zzz nada'); await W(150); cf('busca sem nada', 'Nada com esse nome' in await pg.inner_text('.mp-p')); nm = await J("()=>A.E.itens.find(t=>t.id==='I2').nome"); await pg.fill('#mp-b', nm[:6]); await pg.press('#mp-b', 'Enter'); await W(200); cf('achar leva até lá', await J("()=>!!Mapa.sel"))
    # puxar um ponto
    await J("()=>AC['mp-cabe']()"); await W(300)
    if nome == 'pc':
        x, y = await J(ponto, 'i:I2'); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 60, y + 30, steps=5); await pg.mouse.up(); await W(700); n = await J(ponto, 'i:I2'); cf('puxar move o ponto', abs(n[0] - x) + abs(n[1] - y) > 20, n)
        x, y = n; await pg.mouse.click(x, y, button='right'); await W(300); cf('menu do cartão no ponto', 'Só em volta deste' in await pg.inner_text('.mhub') and 'Concluir' in await pg.inner_text('.mhub')); await pg.keyboard.press('Escape'); await W(300)
    # dependências em níveis
    await J("()=>alterar(E=>{const n=(id,dep)=>E.itens.push({id,nome:'Etapa '+id,txt:'',lista:[],tags:[],d:null,q:null,c:null,ok:false,ord:9,dep});n('E1',[]);n('E2',['E1']);n('E3',['E2']);n('E4',['E2','E3'])},'x')"); await pg.click('[data-a=mp-modo][data-v=dep]'); await W(500)
    r = await J("()=>['E1','E2','E3','E4'].map(k=>Mapa.g.nivel.get('i:'+k))"); cf('níveis', r == [0, 1, 2, 3], r); tx = await pg.inner_text('.mp-p'); cf('o que mais segura', 'Etapa E1' in tx and '3 cartões esperam' in tx, tx); await pg.screenshot(path=f'{FOTOS}/mp3{nome}.png')
    r = await J("()=>{const p=k=>Mapa.pos.get('i:'+k);return [p('E1').x<p('E2').x&&p('E2').x<p('E3').x&&p('E3').x<p('E4').x,Math.abs(p('I1').y-p('E1').y)>30||Math.abs(p('I1').x-p('E1').x)>300]}"); cf('da esquerda para a direita, sequências separadas', r == [True, True], r)
    r = await J("()=>{const E=clone(A.E);E.itens.push({id:'SO',nome:'Ligação que sumiu',lista:[],tags:[],liga:['f:pq:nada'],ok:false});return !grafo(E).nos.has('i:SO')&&grafo(E,{todos:true}).nos.has('i:SO')}"); cf('sem ponto solto', r)
    r = await J("()=>{const E=clone(A.E);E.itens.find(x=>x.id==='E1').dep=['E4'];const g=soDeps(grafo(E));return g.nos.size>3&&segura(E,'E1')<10}"); cf('dependência em círculo não trava', r)
    # criar ligação pelo mapa
    await J("()=>{Mapa.modo='liga';Mapa.abrir('i:E1')}"); await W(400); await pg.click('[data-a=mp-liga]'); await W(400); await pg.locator('.veu [data-ref^="q:"]').first.click(); await W(700); cf('ligar pelo mapa', await J("()=>A.E.itens.find(x=>x.id==='E1').liga?.length===1&&Mapa.g.ls.some(l=>l.t==='liga'&&l.a==='i:E1')"))
    await pg.click('[data-a=mp-op]'); await W(300); await pg.click('.veu [data-k=fin]'); await W(300); cf('tirar o Finanças', await J("()=>![...Mapa.g.nos.keys()].some(k=>k[0]==='f')")); await pg.click('.veu [data-k=fin]'); await pg.click('.veu [data-k=tags]'); await W(300); cf('tags', await J("()=>{Mapa.foco=null;render();return [...Mapa.g.nos.keys()].some(k=>k[0]==='t')}")); await J("()=>fecharCamada()"); await W(300)
    r = await J("()=>{const v=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t){v.push(t)};Mapa.zoom(4,Mapa.w/2,Mapa.h/2);Mapa.pintar();CanvasRenderingContext2D.prototype.fillText=f;return v.filter(t=>/R\\$/.test(t))}"); cf('nenhum valor no desenho', r == [], r)
    # muitos cartões
    r = await J("()=>{for(let i=0;i<500;i++)A.E.itens.push({id:'M'+i,nome:'Muitos '+i,txt:'',lista:[],tags:[],q:'KB',c:'c0',ok:false,ord:i,dep:i%5?['M'+(i-1)]:[]});Mapa.op.todos=true;const t=performance.now();render();return performance.now()-t}"); cf('500 cartões sem demorar', r < 2500, r)
roda(uma)
