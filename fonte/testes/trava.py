"""Tela de bloqueio, nos dois estilos: cobre tudo, texto do botão legível, saída com confirmação, cabe em tela baixa."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await c.add_init_script("try{sessionStorage.removeItem('hub:aberto')}catch{}"); await pg.goto(O); await W(500)
    for est in ('sobrio', 'classico'):
        for tema in ('escuro', 'claro'):
            await J("([e,t])=>{localStorage.setItem('hub:trava',JSON.stringify({id:btoa('teste'),min:1}));Ajustes.mudar({estilo:e,tema:t})}", [est, tema]); await pg.reload(); await W(900)
            r = await J("""()=>{const t=document.querySelector('.trava');if(!t)return null;const b=t.querySelector('[data-t=abrir]').getBoundingClientRect(),z=t.querySelector('[data-t=sair]').getBoundingClientRect(),q=t.getBoundingClientRect();const k=document.createElement('canvas').getContext('2d');const L=(s)=>{k.fillStyle=s;k.fillRect(0,0,1,1);return '#'+[...k.getImageData(0,0,1,1).data].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('')};const c=getComputedStyle(t.querySelector('[data-t=abrir]'));return {cobre:q.width===innerWidth&&q.height===innerHeight,dentro:b.top>0&&z.bottom<=innerHeight,ct:Ajustes.contraste(L(c.color),L(c.backgroundColor)),resto:[...document.body.children].filter(x=>!x.matches('.trava,script,style')&&getComputedStyle(x).visibility!=='hidden').length}}""")
            cf(f'{est} {tema}: cobre tudo e cabe', bool(r) and r['cobre'] and r['dentro'] and r['resto'] == 0, r)
            if est == 'sobrio': cf(f'{tema}: botão legível', r['ct'] >= 4.5, r['ct'])
            await pg.screenshot(path=f'{FOTOS}/trava-{est}-{tema}-{nome}.png')
    await J("()=>Ajustes.mudar({estilo:'sobrio',tema:'escuro'})"); await pg.click('[data-t=sair]'); await W(150); cf('sair pede confirmação', await pg.locator('.trava [data-t=apagar]').count() == 1); await pg.screenshot(path=f'{FOTOS}/trava-sair-{nome}.png'); await pg.click('[data-t=volta]'); cf('cancelar volta', await pg.locator('.trava [data-t=abrir]').count() == 1)
    await pg.set_viewport_size({'width': 640, 'height': 320}); await W(200); r = await J("()=>document.querySelector('.trava').firstChild.getBoundingClientRect().top>=0&&document.querySelector('.trava [data-t=sair]').getBoundingClientRect().bottom<=innerHeight"); cf('cabe em tela baixa', r)
roda(uma)
