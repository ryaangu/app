"""O texto da página grava sozinho: enquanto se escreve (também em tela cheia) e ao fechar. Só abrir não grava; tirar da página não ressuscita."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'notas/#q-PN'); T = "(t)=>A.E.blocos.filter(b=>b.q==='PN'&&b.t==='txt'&&(b.txt||'').includes(t)).length"
    await J("()=>editarPeca({q:'PN',t:'txt'})"); await W(400); await pg.locator('[data-escrever]').click(); await W(500); await pg.keyboard.type('Rascunho inventado'); await W(1800); cf('novo: grava sem tocar em nada, em tela cheia', await J(T, 'Rascunho inventado') == 1)
    await pg.keyboard.type(' que cresce'); await J("()=>fecharCamada()"); await W(300); await J("()=>fecharCamada()"); await W(500); cf('fechar logo guarda tudo, uma peça só', await J(T, 'Rascunho inventado que cresce') == 1 and await J(T, 'Rascunho') == 1); cf('aparece na página', await pg.locator('.visao .bl.k-txt', has_text='que cresce').count() == 1)
    u = await J("()=>A.E.blocos.find(b=>(b.txt||'').includes('que cresce')).upd"); await J("()=>editarPeca(A.E.blocos.find(b=>(b.txt||'').includes('que cresce')))"); await W(400); await J("()=>fecharCamada()"); await W(400); cf('só abrir não grava', u == await J("()=>A.E.blocos.find(b=>(b.txt||'').includes('que cresce')).upd"))
    await J("()=>editarPeca(A.E.blocos.find(b=>(b.txt||'').includes('que cresce')))"); await W(400); await pg.fill('.fcorpo [data-k=nome]', 'Com título'); await pg.locator('.fcorpo [data-f=ok]').click(); await W(500); cf('Pronto guarda', await J("()=>A.E.blocos.find(b=>(b.txt||'').includes('que cresce')).nome") == 'Com título')
    await J("()=>editarPeca(A.E.blocos.find(b=>(b.txt||'').includes('que cresce')))"); await W(400); await pg.fill('.fcorpo [data-k=nome]', 'Outro'); await pg.locator('.fcorpo [data-f=excluir]').click(); await W(1500); cf('tirar da página tira mesmo', await J(T, 'que cresce') == 0)
    n = await J("()=>A.E.blocos.length"); await J("()=>editarPeca({q:'PN',t:'txt'})"); await W(400); await J("()=>fecharCamada()"); await W(400); cf('vazio não cria peça', n == await J("()=>A.E.blocos.length"))
roda(uma)
