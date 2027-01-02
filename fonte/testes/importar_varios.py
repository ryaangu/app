"""Importar um arquivo com vários modelos: criar um não fecha a lista, criar todos cria o que falta, e tudo se desfaz. Dados inventados."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'notas/#quadros'); q = lambda: J("()=>A.E.quadros.filter(x=>/^Inventado/.test(x.nome)).map(x=>x.nome).sort()")
    abre = "(n)=>{const r=lerModelos({app:'hub-modelo',modelos:[1,2,3].slice(0,n).map(i=>({nome:'Inventado '+i,quadros:[{nome:'Inventado '+i,modelo:'kanban',cartoes:[{nome:'Passo'}]}]}))});verImportados(r.modelos)}"
    await J(abre, 3); await W(400); await pg.screenshot(path=f'{FOTOS}/imp{nome}.png'); await pg.click('.veu [data-usa="1"]'); await W(500)
    cf('criou um', await q() == ['Inventado 2'], await q()); cf('a lista continua aberta', await pg.locator('.veu [data-usa]').count() == 3 and await pg.locator('.veu [data-usa="1"]').is_disabled())
    await pg.click('.veu [data-cria-todos]'); await W(600); cf('cria só os que faltam', await q() == ['Inventado 1', 'Inventado 2', 'Inventado 3'], await q()); cf('fechou', await pg.locator('.veu').count() == 0); await J("()=>Passos.ir()"); await W(300); cf('um passo de desfazer', await q() == ['Inventado 2'], await q())
    await J(abre, 1); await W(400); cf('com um só, sem botão de todos', await pg.locator('.veu [data-cria-todos]').count() == 0); await pg.click('.veu [data-usa="0"]'); await W(500); cf('com um só, pergunta o nome', await pg.locator('.veu input').count() >= 1)
roda(uma)
