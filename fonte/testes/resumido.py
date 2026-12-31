"""Sóbrio: ações em "mais", número com uma linha e "por quê", grupos que abrem em Totais, dia em uma frase, altura das linhas por aparelho e o movimento ao concluir (sem atrasar o dado)."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; cel = nome == 'cel'; await demo(pg, 'notas/#hoje')
    async def ir(u): await pg.goto(O + 'config/?simples'); await pg.goto(O + u); await W(800)
    # início
    await ir(''); tx = await pg.inner_text('.dia-r'); cf('dia em uma frase', tx == '3 tarefas para hoje, 1 atrasada e nada a pagar', tx); cf('módulos em ícones', await J("()=>{const m=[...document.querySelectorAll('.perfil .mod')];return m.length===3&&m.every(x=>x.offsetWidth>30&&x.offsetWidth<60&&x.getAttribute('aria-label'))}")); cf('cabe na largura', await J("()=>document.documentElement.scrollWidth<=innerWidth")); await pg.screenshot(path=f'{FOTOS}/res-{nome}-ini.png')
    # concluir: o dado muda na hora e o que sai some da tela
    await ir('notas/#hoje'); i = await J("()=>A.E.itens.find(t=>t.nome==='Marcar dentista').id"); r = await J("(i)=>{document.querySelector(`.cx[data-id=\"${i}\"]`).click();return [A.E.itens.find(t=>t.id===i).ok,document.querySelectorAll('.mov-f').length]}", i); cf('conclui na hora', r[0], r); await W(700); cf('nada sobra por cima', await pg.locator('.mov-f').count() == 0); await J("()=>Passos.ir(false)"); await W(300); cf('desfaz', await J("(i)=>!A.E.itens.find(t=>t.id===i).ok", i))
    # ações
    for u, nomes in (('financas/#economias', ['rendimento', 'ajustar saldo', 'editar']), ('financas/#cartoes', ['acertar com o banco', 'importar', 'cartão'])):
        await ir(u); await pg.locator('.ct-c').nth(1).click(); await W(400); v = await J("()=>[...document.querySelectorAll('.ct-a .btn')].filter(x=>x.offsetWidth).length"); cf(f'duas ações e "mais" {u}', v == 3, v); await pg.click('.ct-mais'); await W(250); tx = await pg.inner_text('.mhub'); cf('o resto no menu', all(n in tx for n in nomes), tx); await pg.locator('.mhub button', has_text=nomes[-1]).last.click(); await W(500); cf('e abre', await J("()=>pilha.length") == 1); await J("()=>fecharCamada()"); await W(300)
    # números com por quê
    await ir('financas/#economias'); await pg.locator('.nr-q').first.click(); await W(250); cf('por quê abre', 'menor previsto' in await pg.inner_text('.nr-p')); await ir('financas/#economias'); cf('e fica aberto neste aparelho', await pg.locator('.nr-p').count() == 1)
    A1 = """(auto)=>{const E=A.E;const cc=A.C.principal;const pq=E.porquinhos[0].id;E.series=[];E.contas=E.contas.filter(x=>x.id===cc);Object.assign(E.contas[0],{saldo_inicial:200,data_inicial:'2026-12-01',limite:0});E.cartoes=[];E.orcamento=[];E.config.socorro={ativo:true,auto,folga:0,excluir:[],dividir:'proporcional'};
      const l=(id,tipo,valor,data,pago,x={})=>({id,tipo,valor,data,pago,descricao:id,conta_id:cc,tags:[],...x});E.lancamentos=[l('P','ajuste',2000,'2026-12-02',true,{porquinho_id:pq,conta_id:null}),l('BOLETO','saida',1030,'2027-01-15',false),l('SAL','entrada',2900,'2027-01-30',false)];A.ui.soReal=true;recalcular();render();return document.getElementById('raiz').innerText}"""
    tx = await J(A1, True); cf('socorro automático resumido', 'Socorro automático' in tx and 'retirada' in tx and 'undefined' not in tx and 'NaN' not in tx, tx[:900]); await pg.screenshot(path=f'{FOTOS}/res-{nome}-soc.png', full_page=True)
    await ir('financas/#economias'); tx = await J(A1, False); cf('socorro sugerido resumido', 'Socorro dos porquinhos' in tx and 'a retirar a partir de' in tx and 'undefined' not in tx, tx[:900]); await J("()=>{location.hash='saldos'}"); await W(500); tx = '\n'.join(await pg.locator('.avisos').all_inner_texts()); cf('aviso curto em Saldos', 'dos porquinhos' in tx and max(len(x) for x in tx.split('\n')) < 110, tx); await pg.screenshot(path=f'{FOTOS}/res-{nome}-sal.png')
    # totais
    await ir('financas/#totais')
    if cel: cf('totais começa fechado', await pg.locator('.dob').count() == 3 and await pg.locator('.calc').count() == 0); await pg.locator('.dob').nth(1).click(); await W(250); cf('abre ao tocar', 'saídas' in await pg.inner_text('.dob-c'))
    else: cf('no PC, tudo à vista', await pg.locator('.dob').count() == 0 and await pg.locator('.calc').count() == 4)
    # altura das linhas
    alt = lambda: J("()=>document.querySelector('.lista .item').offsetHeight"); await ir('notas/#hoje'); n = await alt(); await ir('config/'); await pg.click('[data-a=dens][data-v=compacto]'); await W(200); cf('marca a escolha', await pg.get_attribute('[data-a=dens][data-v=compacto]', 'aria-pressed') == 'true'); await ir('notas/#hoje'); x = await alt(); await J("()=>Ajustes.dens('confortavel')"); await W(200); y = await alt(); cf('compacta < normal < confortável', x < n < y and (not cel or x >= 40), [x, n, y]); await J("()=>Ajustes.dens('')")
    # clássico
    await J("()=>Ajustes.mudar({estilo:'classico'})"); await ir(''); cf('clássico: módulos em cartões', await pg.locator('.dia-r').count() == 0 and await pg.locator('.perfil .mods').count() == 0 and await pg.locator('.mods').count() == 1); await ir('financas/#economias'); cf('clássico: texto por extenso', await pg.locator('.nr').count() == 0 and 'Dá para guardar' in await pg.inner_text('#raiz')); await ir('financas/#totais'); cf('clássico: totais aberto', await pg.locator('.calc').count() == 4)
roda(uma)
