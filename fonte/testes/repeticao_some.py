"""Repetição ativa nunca fica sem os próximos: mudar, desfazer e mudar de novo não pode apagar o futuro; as que já sumiram voltam sozinhas."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'financas/#saldos')
    await J("()=>{const cc=A.C.principal;const s={id:'SZ',v:0,tipo:'saida',valor:130,descricao:'Internet',categoria:'Moradia',conta_id:cc,freq:'mensal',meses:1,dia:30,dia_util:false,inicio:'2026-10-30',fim:null,gerado_ate:null,tags:[]};A.E.series=[s];A.E.lancamentos=[];return alterar(E=>{for(const l of E.lancamentos)if(l.serie_id==='SZ'&&l.data<A.hoje)l.pago=true;return [s]},'cria')}")
    F = "()=>A.E.lancamentos.filter(l=>l.serie_id==='SZ'&&l.data>A.hoje).map(l=>[l.data,l.valor])"; n = len(await J(F)); cf('começa com os próximos', n >= 12, n)
    M = "(v)=>alterar((E,t)=>mudarSerie(E,'SZ',{valor:v},false,t),'muda')"
    await J("()=>alterar(E=>{const l=E.lancamentos.find(x=>x.serie_id==='SZ'&&x.data==='2026-12-30');l.pago=true;l.data='2026-12-26';return [l]},'pagou antes')")
    await J(M, 136); await J("()=>Historico.aplicar()"); await W(300); await J(M, 137); r = await J(F); cf('mudar, desfazer e mudar', len(r) >= 12 and all(x[1] == 137 for x in r) and r[0][0] == '2027-01-30', r[:3]); cf('sem repetir o mês pago', len({x[0][:7] for x in r}) == len(r) and not any(x[0][:7] == '2026-12' for x in r), r[:3])
    # como ficou no aparelho de quem já perdeu: faltam de janeiro a outubro, novembro em diante existe
    await J("()=>{const s=A.E.series[0];delete s.refeita;const q=agoraISO();for(const l of A.E.lancamentos.filter(x=>x.serie_id==='SZ'&&x.data>A.hoje&&x.data<'2027-11-01'))excluirRegistro(A.E,'lancamentos',l.id,q)}"); cf('buraco montado', (await J(F))[0][0] == '2027-11-30'); r = await J("()=>materializar(A.E,A.hoje)"); n2 = await J(F); cf('devolve só o que falta', r and [x[0][:7] for x in n2 if x[0] < '2028'] and sorted(x[0][:7] for x in n2)[:12] == [f'2027-{m:02d}' for m in range(1, 13)] and len({x[0][:7] for x in n2}) == len(n2), [r, n2]); cf('uma vez só', not await J("()=>materializar(A.E,A.hoje)"))
    await J(M, 140); r = await J(F); cf('mudar depois refaz todas sem repetir', len(r) == len(n2) and all(x[1] == 140 for x in r), r[:3])
    # escolhas do dono continuam valendo
    await J("()=>{delete A.E.series[0].refeita}")
    await J("()=>excluirRegistro(A.E,'lancamentos',A.E.lancamentos.find(l=>l.serie_id==='SZ'&&l.data==='2027-02-28').id,agoraISO())"); await J("()=>materializar(A.E,A.hoje)"); r = await J(F); cf('excluir só um mês continua excluído', not any(x[0] == '2027-02-28' for x in r) and len(r) >= 11, r[:3]); await J("()=>{delete A.E.excluidos.nada;const l=A.E.lancamentos.find(l=>l.serie_id==='SZ'&&l.data==='2027-01-30');excluirRegistro(A.E,'lancamentos',l.id,'2026-12-29T15:00:00.000Z');materializar(A.E,A.hoje)}"); cf('dois meses excluídos um a um continuam', (await J(F))[0][0] == '2027-03-30')
    await J("()=>{const s=A.E.series[0];s.congelada=true;for(const l of A.E.lancamentos.filter(x=>x.serie_id==='SZ'&&x.data>A.hoje))excluirRegistro(A.E,'lancamentos',l.id,agoraISO());materializar(A.E,A.hoje)}"); cf('congelada não volta', await J(F) == []); await J("()=>{const s=A.E.series[0];delete s.congelada;s.fim='2026-12-31';materializar(A.E,A.hoje)}"); cf('encerrada não volta', await J(F) == [])
roda(uma)
