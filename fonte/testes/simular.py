"""Posso comprar?: repetição, parcelado, vários juntos, prévia no app inteiro e lançar igual ao que se viu."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'financas/#saldos')
    foto = "()=>JSON.stringify([A.E.lancamentos.length,A.E.series.length,A.C.saldoConta(A.C.principal,A.hoje,true)])"; dia = "()=>saldoDiario(A.C,A.hoje,addMeses(A.hoje,12)).map(d=>[d.data,d.saldo])"
    z0 = await J(foto); d0 = await J(dia)
    async def poe(k, v): await J("([k,v])=>{const i=document.querySelector(`.sim [data-s=${k}]`);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}", [k, v]); await W(320)
    await J("()=>abrirSimular()"); await W(400); cf('sem valor não lança', await pg.locator('[data-lancar]').is_disabled())
    await poe('valor', '200,00'); await poe('descricao', 'Dentista teste'); await poe('forma', 'saida'); await poe('freq', 'mensal-1'); await poe('data', '2027-01-20'); tx = await pg.inner_text('.sim-res'); cf('12 meses', '2.400,00' in tx, tx[:300]); await pg.screenshot(path=f'{FOTOS}/sm1{nome}.png')
    await pg.click('[data-mais]'); await W(300); await poe('valor', '300,00'); await poe('descricao', 'Revisão teste'); await poe('forma', 'saida'); await poe('freq', 'mensal-6'); await poe('data', '2027-04-10'); await W(200)
    tx = await pg.inner_text('.sim-res'); cf('soma os dois', '3.000,00' in tx, tx[:300]); cf('linha do primeiro', 'Dentista teste' in await pg.inner_text('.sim-l')); await J("()=>document.querySelector('.sim-l').scrollIntoView()"); await pg.screenshot(path=f'{FOTOS}/sm2{nome}.png'); cf('nada gravado', await J(foto) == z0)
    await pg.click('[data-ver]'); await W(900); cf('prévia aberta', await pg.locator('.sim-pv').count() == 1 and await pg.locator('.veu').count() == 0); await pg.screenshot(path=f'{FOTOS}/sm3{nome}.png'); d1 = await J(dia)
    quer = lambda dd: 200 * sum(1 for m in ['2027-%02d-20' % k for k in range(1, 13)] if m <= dd) + 300 * ((dd >= '2027-04-10') + (dd >= '2027-10-10')); ruim = [(a[0], a[1] - b2[1], quer(a[0])) for a, b2 in zip(d0, d1) if abs(a[1] - b2[1] - quer(a[0])) > 0.02]; cf('saldo de cada dia', not ruim, ruim[:4])
    cf('gravar travado', await J("async()=>{const n=A.E.lancamentos.length;await alterar(E=>{E.lancamentos.push({id:'X'})});return A.E.lancamentos.length===n}"))
    cf('abre no mês que muda', await J("()=>A.ui.mes") == '2027-01'); await pg.click('.sim-pv [data-m="1"]'); await W(200); tx = await pg.inner_text('.sim-pv'); cf('seta de mês', 'fev' in tx and await J("()=>A.ui.mes") == '2027-02', tx)
    await J("()=>{A.ui.mes='2027-04';render()}"); await W(200); tx = await pg.inner_text('.sim-pv'); cf('faixa segue o mês', 'abr' in tx, tx); await J("()=>irPara('#totais')"); await W(500); cf('anda pelas telas', await pg.locator('.sim-pv').count() == 1); await pg.screenshot(path=f'{FOTOS}/sm4{nome}.png')
    if nome == 'cel': # segurar não abre menu, e soltar não aciona nada
        s = await c.new_cdp_session(pg)
        async def segura(sel, ms):
            r = await J("(s)=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}", sel); await s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': r[0], 'y': r[1]}]}); await W(ms); await s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await W(400)
        for q in ('.sim-pv [data-m="1"]', '.barra .mais'): await segura(q, 1300); cf(f'segurar {q} na prévia', await pg.locator('.mhub, .pop, .leque, .veu').count() == 0)
    await J("()=>abrirForm({tipo:'diario'})"); await W(200); await pg.keyboard.press('n'); await W(200); cf('nada de lançar na prévia', await pg.locator('.veu, .tela').count() == 0)
    await J("()=>IaChat.abrir()"); await W(300); cf('IA não abre por cima', await pg.locator('.veu').count() == 0)
    r = await J("()=>{const r=document.querySelector('.sim-pv').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight}"); cf('faixa cabe', r)
    await pg.click('.sim-pv [data-volta]'); await W(500); cf('volta com os dois', await pg.locator('.sim-i').count() == 1 and await pg.input_value('.sim [data-s=valor]') == '300,00' and await J(foto) == z0)
    await pg.click('[data-ver]'); await W(900); await pg.click('.sim-pv [data-sai]'); await W(400); cf('sair não deixa nada', await J(foto) == z0 and await J(dia) == d0 and not await J("()=>!!A.previa||document.body.classList.contains('com-previa')"))
    await J("()=>irPara('#saldos')"); await W(300)
    await J("()=>abrirSimular({valor:100,descricao:'Capacete teste',parcelas:3,forma:'k:'+A.E.cartoes[0].id})"); await W(400); cf('parcelado', '33,33' in await pg.inner_text('.sim-res')); await poe('modo', 'parcela'); cf('valor da parcela', '300,00' in await pg.inner_text('.sim-res')); await poe('modo', 'total')
    await pg.click('[data-ver]'); await W(900); d2 = await J(dia); await pg.click('.sim-pv [data-lanca]'); await W(900); cf('lançou como na prévia', await J(dia) == d2 and await J("()=>A.E.lancamentos.filter(l=>l.descricao==='Capacete teste').map(l=>l.valor+l.parcela).join()") == '33.331/3,33.332/3,33.343/3')
    await J("()=>abrirSimular({valor:200,descricao:'Dentista teste',forma:'saida',freq:'mensal-1',data:'2027-01-20'})"); await W(400); await pg.click('[data-lancar]'); await W(900); r = await J("()=>{const s=A.E.series.find(x=>x.descricao==='Dentista teste');const n=A.E.lancamentos.filter(l=>l.serie_id===s.id);const antes=n.length;materializar(A.E,A.hoje);return [antes,A.E.lancamentos.filter(l=>l.serie_id===s.id).length,new Set(n.map(l=>l.id)).size,n.every(l=>l.pago===false)]}"); cf('repetição criada uma vez', r[0] == r[1] == r[2] == 12 and r[3], r)
    await J("()=>irPara('#repeticoes')"); await W(400); cf('aparece em Repetições', 'Dentista teste' in await pg.inner_text('#raiz'))
    r = await J("()=>{linhaEscrita('posso dentista 200 todo mês');const g=k=>document.querySelector(`.sim [data-s=${k}]`).value;return [g('valor'),g('descricao'),g('freq')]}"); cf('pela frase', r[0] == '200,00' and r[1].lower() == 'dentista' and r[2] == 'mensal-1', r)
    if nome == 'cel':
        await J("()=>{document.querySelectorAll('.veu').length&&fecharTudo()}"); await W(300); await J("()=>irPara('#saldos')"); await W(400); n = await J("()=>pilha.length"); await segura('.ini-at [data-a="simular"]', 1500); cf('fora dela, segurar abre o menu e soltar não clica', await pg.locator('.mhub, .pop').count() == 1 and await J("()=>pilha.length") == n); await J("()=>{fecharMenu();fecharPop()}")
roda(uma)
