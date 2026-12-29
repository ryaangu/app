from base import *
async def uma(p,b,c,pg,nome,cf):
    J=pg.evaluate; W=pg.wait_for_timeout; await demo(pg)
    for h in 'saldos horizonte totais economias menu lancamentos cartoes contas devem repeticoes orcamento categorias analise sync previsoes config dfc plano fechamento'.split():
        await J("h=>{location.hash=h}",h); await W(220); r=await J("()=>[document.querySelector('#raiz').innerText.length,document.documentElement.scrollWidth<=innerWidth,/undefined|NaN|\\[object/.test(document.querySelector('#raiz').innerText)]"); r[0]>40 and r[1] and not r[2] or cf('fin '+h,False,r)
    await pg.goto(O+'notas/'); await W(700); qs=await J("()=>A.E.quadros.map(q=>'q-'+q.id)")
    for h in ['hoje','quadros','notas','calendario','ano','arquivo','buscar']+qs:
        await J("h=>{location.hash=h}",h); await W(220); r=await J("()=>[document.querySelector('#raiz').innerText.length,document.documentElement.scrollWidth<=innerWidth,/undefined|NaN|\\[object/.test(document.querySelector('#raiz').innerText)]"); r[0]>10 and r[1] and not r[2] or cf('notas '+h,False,r)
    await pg.goto(O); await W(900); cf('início',await J("()=>document.querySelector('#raiz').innerText.length>50")); await pg.goto(O+'config/'); await W(500); cf('config',await J("()=>document.querySelector('#cfg').innerText.length>200"))
roda(uma)
