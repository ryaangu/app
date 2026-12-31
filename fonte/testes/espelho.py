"""Guardar com a volta marcada: criar pela tela, acompanhar mudanças, desfazer, excluir, visão e socorro."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'financas/#saldos')
    await J("""async()=>{const E=A.E;const cc=A.C.principal;E.series=[];E.contas=E.contas.filter(x=>x.id===cc);Object.assign(E.contas[0],{saldo_inicial:2000,data_inicial:'2026-12-01',limite:0});E.cartoes=[];E.orcamento=[];E.config.respiro={...E.config.respiro,colchao:0};E.config.socorro={ativo:true,auto:true,folga:0,excluir:[],dividir:'proporcional'};window.PQ=E.porquinhos[0].id;E.porquinhos=E.porquinhos.slice(0,1);
      const l=(id,tipo,valor,data,pago,x={})=>({id,tipo,valor,data,pago,descricao:id,conta_id:cc,tags:[],...x});E.lancamentos=[l('ALUGUEL','saida',1500,'2027-01-12',false),l('SAL','entrada',900,'2027-01-30',false)];A.ui.soReal=true;recalcular();render()}""")
    S = "(d)=>A.C.saldoConta(A.C.principal,d,false)"; E = "()=>A.E.lancamentos.filter(l=>l.espelho||l.espelho_de).map(l=>[l.tipo,l.valor,l.data,!!l.pago,l.espelho||null])"
    await J("()=>abrirForm({tipo:'economia',valor:1000,descricao:'Completar a virada',data:A.hoje,porquinho_id:PQ,pago:true})"); await W(500)
    async def mais():
        await pg.locator('[data-a=f-mais]').click(); await W(500); await pg.get_by_text('devolver ao saldo depois').last.click(); await W(500)
    await mais(); tx = await pg.locator('.veu').last.inner_text(); cf('sugere pelo saldo e deixa escolher', '12/01' in tx and '01/01' in tx and 'escolher a data' in tx, tx); await pg.screenshot(path=f'{FOTOS}/esp1{nome}.png'); await pg.get_by_text('12/01').last.click(); await W(400); await pg.screenshot(path=f'{FOTOS}/esp2{nome}.png'); await pg.click('[data-a=f-salvar]'); await W(700)
    r = await J(E); cf('criou os dois', r == [['economia', 1000, '2026-12-29', True, '2027-01-12'], ['resgate', 1000, '2027-01-12', False, None]], r); cf('saldo vai e volta', [await J(S, d) for d in ('2027-01-05', '2027-01-20')] == [1000, 500], [await J(S, d) for d in ('2027-01-05', '2027-01-20')])
    await J("()=>irPara('#lancamentos')"); await W(500); cf('a lista mostra a volta', 'volta em 12/01' in (await pg.inner_text('#raiz')).lower()); await pg.screenshot(path=f'{FOTOS}/esp3{nome}.png')
    muda = lambda alvo, x: J("([a,x])=>alterar(E=>{const l=E.lancamentos.find(y=>a==='o'?y.espelho:y.espelho_de);Object.assign(l,x);return [l]},'x')", [alvo, x])
    await muda('o', {'valor': 1200}); r = await J(E); cf('valor acompanha', r[1][1] == 1200, r); await muda('m', {'data': '2027-01-08'}); r = await J(E); cf('data mudada na volta', r[0][4] == '2027-01-08', r)
    await muda('m', {'valor': 700}); await muda('o', {'valor': 1300}); r = await J(E); cf('volta parcial fica como o dono pôs', r[1][1] == 700, r); await muda('m', {'valor': 1300}); await muda('o', {'valor': 1000}); r = await J(E); cf('igualou, volta a seguir', r[1][1] == 1000, r)
    await muda('o', {'congelado': True}); cf('congela junto', await J("()=>A.E.lancamentos.find(l=>l.espelho_de).congelado===true")); await muda('o', {'congelado': None}); cf('descongela junto', await J("()=>!A.E.lancamentos.find(l=>l.espelho_de).congelado"))
    cf('socorro não conta com ele', await J("()=>disponivelPorquinho(A.C,PQ)") <= 0.004 and not await J("()=>A.socorroAuto.length"), await J("()=>A.socorroAuto"))
    # original ainda a guardar: sem os valores a guardar, nenhum dos dois pesa
    await muda('o', {'pago': False}); r = await J("(d)=>calcular(comVisao(A.E,{soReal:true,semGuardar:true}),A.hoje).saldoConta(A.C.principal,d,false)", '2027-01-20'); cf('visão sem guardar', r == 500, r); await muda('o', {'pago': True})
    # excluir a volta não a recria; desfazer traz as duas
    await J("()=>alterar((E,t)=>{const m=E.lancamentos.find(l=>l.espelho_de);excluirRegistro(E,'lancamentos',m.id,t);return []},'x')"); await J("()=>alterar(()=>[],'y')"); cf('volta excluída não renasce', await J(E) == []); await J("()=>Historico.aplicar()"); await W(400)
    n = len(await J(E)); 
    if n != 2: await J("()=>Historico.aplicar()"); await W(400)
    r = await J(E); cf('desfazer traz a ligação', len(r) == 2, r)
    await J("()=>alterar((E,t)=>{const o=E.lancamentos.find(l=>l.espelho);excluirRegistro(E,'lancamentos',o.id,t);return []},'x')"); cf('excluir o original leva a volta', await J("()=>A.E.lancamentos.length") == 2)
    # um que já foi lançado, pela edição
    await J("()=>alterar(E=>{const l={id:'JA',tipo:'economia',valor:800,data:A.hoje,pago:true,descricao:'Já guardado',conta_id:A.C.principal,porquinho_id:PQ,tags:[]};E.lancamentos.push(l);return [l]},'x')"); await J("()=>abrirForm(A.E.lancamentos.find(l=>l.id==='JA'),{editar:true})"); await W(600); await mais(); await pg.get_by_text('01/01').last.click(); await W(400); await pg.click('[data-a=f-salvar]'); await W(700)
    r = await J(E); cf('em um que já existe', [x[:3] for x in r] == [['economia', 800, '2026-12-29'], ['resgate', 800, '2027-01-01']], r); await J("()=>{abrirForm(A.E.lancamentos.find(l=>l.espelho_de),{editar:true})}"); await W(900); cf('a volta diz de onde veio', 'volta do dia 29/12' in await pg.locator('.pils').last.inner_text()); await pg.screenshot(path=f'{FOTOS}/esp4{nome}.png'); await pg.click('[data-a=f-par]'); await W(900); cf('tocar abre o outro lado', 'Já guardado' == await pg.locator('[data-f=descricao]').last.input_value()); await pg.click('[data-a=f-cancelar]'); await W(500)
    await J("()=>alterar((E,t)=>{excluirRegistro(E,'lancamentos','JA',t);return []},'x')")
    # pago fica; tirar a data desfaz
    await J("()=>alterar(E=>{const l={id:'O2',tipo:'resgate',valor:300,data:A.hoje,pago:true,descricao:'Emprestei de mim',conta_id:A.C.principal,porquinho_id:PQ,tags:[],espelho:'2027-02-05'};E.lancamentos.push(l);return [l]},'x')"); r = await J(E); cf('resgate com devolução', r[1][:3] == ['economia', 300, '2027-02-05'], r); cf('devolução não é valor a guardar', not await J("()=>temAGuardar(A.E,A.hoje)"))
    await muda('m', {'pago': True}); await muda('o', {'valor': 999}); cf('volta feita não muda', (await J(E))[1][1] == 300); await muda('o', {'espelho': None}); cf('tirar a data mantém o que já foi feito', await J("()=>A.E.lancamentos.filter(l=>l.tipo==='economia'&&l.valor===300&&!l.espelho_de).length") == 1)
    r = await J("()=>[quandoVolta(A.C,{tipo:'resgate',valor:300,data:A.hoje},true),quandoVolta(A.C,{tipo:'resgate',valor:1e6,data:A.hoje},true)]"); cf('estima a devolução', r[0] and r[1] is None, r)
roda(uma)
