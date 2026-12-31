"""Puxar a divisória no toque: os lados não se redesenham a cada passo, assentam ao parar e ao soltar, e o quadro continua rolando. Aviso de soltar perdido não prende nada."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    if nome != 'cel': return
    J = pg.evaluate; W = pg.wait_for_timeout; await exemplo(pg); await J("()=>Casca.ir(Casca.base+'notas/#q-KB')"); await W(1200); N = lambda: [f for f in pg.frames if '#q-KB' in f.url][-1]
    await N().evaluate("()=>{alterar(E=>{for(let i=0;i<30;i++)E.itens.push({id:'T'+i,nome:'Cartão inventado '+i,txt:'',lista:[],tags:[],d:null,q:'KB',c:quadroDe(E,'KB').cols[i%2].id,ok:false,ord:i+50})},'x')}"); await J("()=>{const a=Casca.abrir(Casca.base+'notas/#q-PN',true);Casca.dividir(a.id,false)}"); await W(1500)
    s = await c.new_cdp_session(pg); T = lambda t, y=None: s.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if y is None else [{'x': 195, 'y': y}]}); D = "()=>{const r=document.getElementById('divisor').getBoundingClientRect();return r.top+3}"
    await N().evaluate("()=>{window.__n=0;addEventListener('resize',()=>__n++)}"); d = await J(D); await T('touchStart', d)
    for i in range(1, 25): await T('touchMove', d - 7 * i); await W(12)
    await pg.screenshot(path=f'{FOTOS}/divisoria.png'); m = await J(D); cf('a divisória segue o dedo', abs(m - (d - 168)) < 14, [d, m]); n = await N().evaluate("()=>__n"); cf('sem redesenhar a cada passo', n <= 6, n); await W(350); h = await N().evaluate("()=>innerHeight"); await T('touchEnd'); await W(400)
    r = await J("()=>{const f=[...document.querySelectorAll('.mod-t.on')].map(x=>x.getBoundingClientRect()).sort((a,b)=>a.top-b.top),a=document.getElementById('area').getBoundingClientRect(),v=document.getElementById('divisor');return [Math.abs(f[0].bottom+6-f[1].top)<2,Math.abs(f[1].bottom-a.bottom)<2,v.style.transform,document.documentElement.classList.contains('divide')]}"); cf('assenta sem vão', r == [True, True, '', False], r); cf('já tinha assentado ao parar', h == await N().evaluate("()=>innerHeight"), h)
    async def rola():
        y0 = await N().evaluate("()=>scrollY"); await T('touchStart', 640)
        for i in range(1, 13): await T('touchMove', 640 - 9 * i); await W(12)
        await T('touchEnd'); await W(600); return await N().evaluate("()=>scrollY") - y0
    cf('o quadro rola depois', await rola() > 40)
    # dedo que "sumiu" sem avisar, na divisória e no quadro
    d = await J(D); await T('touchStart', d); await T('touchMove', d + 40); await J("()=>window.dispatchEvent(new Event('blur'))"); await W(100); cf('perdeu o foco: solta', not await J("()=>document.documentElement.classList.contains('divide')")); await T('touchEnd'); await W(300)
    await N().evaluate("()=>{const el=document.querySelector('.cartao');const R=regraDe(el);dedo=pegar(R,100,100)}"); await W(100); cf('arrasto esquecido não prende a rolagem', await rola() > 40 and await N().evaluate("()=>!dedo&&!document.querySelector('.fan')"))
roda(uma, moldura=True)
