"""Encaixe: em qualquer largura, grade sem buraco no fim, mural sem vão e colunas equilibradas; nada pula ao tocar; o tamanho gravado do bloco não muda."""
from base import *
FALTA = """()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};const out=[];
for(const g of document.querySelectorAll('.lista.larga,.grade:not(.notas),.habs,.fq,.visao')){const s=getComputedStyle(g);if(s.display!=='grid'||!vis(g))continue;const G=g.getBoundingClientRect();const pr=parseFloat(s.paddingRight)||0;const ks=[...g.children].filter(vis).map(k=>k.getBoundingClientRect());if(ks.length<2)continue;
 for(const k of ks){const viz=ks.some(o=>o!==k&&o.left>=k.right-2&&o.top<k.bottom-4&&o.bottom>k.top+4);if(!viz&&G.right-pr-k.right>8)out.push([g.className,Math.round(G.right-pr-k.right)])}
 for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++)if(ks[i].left<ks[j].right-2&&ks[j].left<ks[i].right-2&&ks[i].top<ks[j].bottom-2&&ks[j].top<ks[i].bottom-2)out.push([g.className,'sobrepôs'])}
if(document.documentElement.scrollWidth>innerWidth+1)out.push('anda de lado');return out}"""
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'notas/#quadros'); q = await J("()=>Object.fromEntries(A.E.quadros.map(x=>[x.m,x.id]))")
    larguras = [(1100, 800), (1440, 900), (1920, 1080)] if nome == 'pc' else [(360, 780), (600, 960), (800, 1280), (1280, 800)]
    for w, h in larguras:
        await pg.set_viewport_size({'width': w, 'height': h}); ruim = []
        for u in ('', 'notas/#quadros', 'notas/#hoje', 'notas/#q-' + q['visao'], 'notas/#q-' + q['pagina'], 'notas/#q-' + q['checkins'], 'financas/#cartoes', 'financas/#repeticoes', 'financas/#categorias'):
            await pg.goto('about:blank'); await pg.goto(O + u); await W(650); r = await J(FALTA)
            if r: ruim.append([u, r[:3]])
        cf(f'{w}px sem buraco', not ruim, ruim)
    ALT = "()=>[...document.querySelectorAll('.cols,.duas')].map(w=>[...w.children].filter(c=>c.style.display!=='none').map(c=>Math.round(Math.max(...[...c.children].map(k=>k.getBoundingClientRect().bottom))-w.getBoundingClientRect().top)))"
    if nome == 'cel': await pg.set_viewport_size({'width': 800, 'height': 1280})
    await pg.goto('about:blank'); await pg.goto(O + 'notas/#hoje'); await W(700); r = await J(ALT); cf('colunas equilibradas', r and max(r[0]) - min(r[0]) < 260, r)
    onde = "()=>[...document.querySelectorAll('.cols > div')].map(c=>[...c.querySelectorAll('.sec')].map(x=>x.textContent.replace(/[^a-zA-Zà-ú-]/g,'')))"; a = await J(onde); await J("()=>render()"); await W(200); cf('redesenhar não troca nada de lugar', a == await J(onde), a)
    await pg.goto(O + 'notas/#q-' + q['cv']); await W(700); r = await J("()=>[...document.querySelectorAll('.cols > div')].map(c=>c.querySelector('.sec')?.textContent)"); cf('no currículo, a experiência continua no topo', 'Experiência' in r, r)
    # mural: o tamanho gravado é o do dono; ao puxar o canto, mostra o de verdade
    await pg.goto(O + 'notas/#q-' + q['visao']); await W(800); antes = await J("()=>JSON.stringify(A.E.blocos.map(b=>[b.id,b.tam]))"); esticou = await J("()=>document.querySelector('.visao')._enc"); cf('mural se ajusta', esticou == 1, esticou); await J("()=>render()"); await W(200); cf('sem mudar o que está gravado', antes == await J("()=>JSON.stringify(A.E.blocos.map(b=>[b.id,b.tam]))"))
    if nome == 'cel': await J("()=>{A.org=A.E.quadros.find(x=>x.m==='visao').id;render()}"); await W(200); cf('organizando, mostra o tamanho de verdade', not await J("()=>document.querySelector('.visao')._enc")); return
    await J("()=>document.querySelector('.visao .alca').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); cf('ao puxar o canto, solta o ajuste', not await J("()=>document.querySelector('.visao')._enc")); await J("()=>document.querySelector('.visao .alca').dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))"); await W(300); cf('e volta depois', await J("()=>document.querySelector('.visao')._enc") == 1)
roda(uma)
