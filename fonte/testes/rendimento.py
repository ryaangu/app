"""Acertar o total rendido de um porquinho sem mexer no saldo, sozinho ou junto com o saldo."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'financas/#porquinhos')
    v = "()=>{const id=A.E.porquinhos[0].id;return [A.C.saldoPorquinho(id,A.hoje),rendeuPorquinho(A.C,id),A.C.saldoConta(A.C.principal,A.hoje,true),A.E.lancamentos.length]}"
    async def poe(saldo, rend):
        await J("()=>rendimentoPeloSaldo(A.E.porquinhos[0].id)"); await W(350)
        for k, x in (('saldo', saldo), ('rend', rend)):
            if x is not None: await J("([k,x])=>{const i=document.querySelector(`.fs [name=${k}]`);i.value=fmtNum.format(x);i.dispatchEvent(new Event('input',{bubbles:true}))}", [k, x])
        await pg.screenshot(path=f'{FOTOS}/rend{nome}.png'); await pg.click('.fs .btn.pri'); await W(600)
    perto = lambda a, z: abs(a - z) < 0.006
    a = await J(v); await poe(None, a[1] + 37.5); d = await J(v); cf('só o rendido muda', perto(d[1], a[1] + 37.5) and perto(d[0], a[0]) and perto(d[2], a[2]) and d[3] == a[3], (a, d))
    await poe(d[0] + 10, d[1] + 25); e = await J(v); cf('saldo e rendido juntos', perto(e[0], d[0] + 10) and perto(e[1], d[1] + 25) and perto(e[2], a[2]) and e[3] == a[3] + 1, (d, e))
    await poe(None, a[1] - 5); f = await J(v); cf('para menos', perto(f[1], a[1] - 5) and perto(f[0], e[0]), f); await poe(f[0] + 3, None); g = await J(v); cf('rendimento novo soma ao acertado', perto(g[1], a[1] - 2) and perto(g[0], f[0] + 3), g)
    await poe(None, 0); cf('aceita zero', perto((await J(v))[1], 0)); await poe(None, None); cf('vazio não faz nada', perto((await J(v))[1], 0)); cf('fica gravado', await J("()=>typeof normalizar(copiaE(A.E)).porquinhos[0].rend_acerto==='number'"))
roda(uma)
