"""Datas que respeitam a ordem, adiar em cadeia, por onde começar e o caminho até uma meta. Dados inventados."""
from base import *
N = "(E,id,o={})=>E.itens.push({id,nome:'Passo '+id,txt:'',lista:[],tags:[],d:null,q:null,c:null,ok:false,ord:9,dep:[],...o})"
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'notas/#hoje'); await W(500)
    cria = "(xs)=>alterar(E=>{const n=" + N + ";for(const [id,o] of xs)n(E,id,o)},null)"; dia = lambda id: J("id=>A.E.itens.find(t=>t.id===id).d", id)
    await J("()=>alterar(E=>{for(const t of E.itens)t.dep=[]},null)"); cf('sem dependência não há aviso', await J("()=>foraDeOrdem(A.E).length") == 0)
    await J(cria, [['ZA1', {}], ['ZA2', {}], ['ZA3', {'d': '2027-01-20'}], ['ZB1', {'d': '2027-02-10'}], ['ZB2', {'d': '2027-02-01', 'dep': ['ZB1']}], ['ZB3', {'d': '2027-02-03', 'dep': ['ZB2']}]]); await J("()=>alterar(E=>{E.itens.find(t=>t.id==='ZA3').dep=['ZA1','ZA2']},null)"); await W(300)
    r = await J("()=>Object.fromEntries(sugerirDatas(A.E).map(x=>[x.id,x.para]))"); cf('datas propostas', set(r) == {'ZA1', 'ZA2', 'ZB2', 'ZB3'} and '2026-12-29' <= r['ZA1'] < r['ZA2'] <= '2027-01-20' and r['ZB2'] == '2027-02-11' and r['ZB3'] == '2027-02-12', r)
    await pg.click('[data-a=ordem]'); await W(400); await pg.screenshot(path=f'{FOTOS}/or1{nome}.png'); cf('janela', 'Aplicar 4 datas' in await pg.inner_text('.veu') and 'espera 2 cartões sem data' in await pg.inner_text('.veu'), await pg.inner_text('.veu'))
    await pg.locator('.veu [data-o=liga]').last.click(); cf('desmarcar', 'Aplicar 3 datas' in await pg.inner_text('.veu')); await pg.locator('.veu [data-o=liga]').last.click()
    await pg.locator('.veu [data-o=dia]').first.click(); await W(300); cf('trocar o dia abre o calendário do app', await pg.locator('.pop').count() == 1); await J("()=>fecharPop()"); await pg.click('.veu [data-o=ok]'); await W(500)
    cf('aplicou', await dia('ZB2') == '2027-02-11' and await dia('ZA1') == r['ZA1'] and await J("()=>foraDeOrdem(A.E).length") == 0); await J("()=>Passos.ir()"); await W(300); cf('um passo só de desfazer', await dia('ZB2') == '2027-02-01' and await dia('ZA1') is None)
    await J("()=>verOrdem()"); await W(300); await pg.click('.veu [data-o=deixar]'); await W(400); cf('deixar como está cala o aviso', await pg.locator('[data-a=ordem]').count() == 0); await J("()=>alterar(E=>{E.itens.find(t=>t.id==='ZB2').d='2027-02-02'},null)"); cf('mudou a data, volta a avisar', await J("()=>foraDeOrdem(A.E).some(x=>x.t.id==='ZB2')"))
    r = await J("()=>{const E=clone(A.E);E.itens=[];for(let i=1;i<=9;i++)E.itens.push({id:'F'+i,nome:'F'+i,ok:false,ord:i,d:i===9?'2027-03-29':null,dep:i>1?['F'+(i-1)]:[]});const m=Object.fromEntries(sugerirDatas(E,'2026-12-29').map(x=>[x.id,x.para]));const ds=[1,2,3,4,5,6,7,8].map(i=>m['F'+i]);ds.push('2027-03-29');return ds.slice(1).map((d,i)=>diasEntre(ds[i],d))}"); cf('fila comprida reparte por igual', len(r) == 8 and min(r) >= 8 and max(r) <= 12, r)
    # círculo não trava
    cf('círculo não trava', await J("()=>{const E=clone(A.E);E.itens.find(t=>t.id==='ZB1').dep=['ZB3'];sugerirDatas(E);cadeia(E,new Map([['ZB1',{de:'2027-02-10',para:'2027-03-10'}]]));return true}"))
    # adiar em cadeia
    await J(cria, [['ZC1', {'d': '2027-03-01'}], ['ZC2', {'d': '2027-03-05', 'dep': ['ZC1']}], ['ZC3', {'d': '2027-03-06', 'dep': ['ZC2']}], ['ZC4', {'d': '2027-06-01', 'dep': ['ZC3']}]])
    await J("()=>alterar(E=>{E.itens.find(t=>t.id==='ZC1').d='2027-03-03'},'Data mudada')"); await W(200); cf('com folga não pergunta', 'Atrasa' not in await pg.inner_text('.toast')); await J("()=>Passos.ir()")
    await J("()=>alterar(E=>{E.itens.find(t=>t.id==='ZC1').d='2027-03-11'},'Data mudada')"); await W(200); cf('avisa quem atrasa', 'Atrasa 2 cartões' in await pg.inner_text('.toast'), await pg.inner_text('.toast')); cf('nada muda sozinho', await dia('ZC2') == '2027-03-05')
    await pg.click('.toast [data-ver]'); await W(400); await pg.screenshot(path=f'{FOTOS}/or2{nome}.png'); await pg.click('.veu [data-o=ok]'); await W(400); cf('adiou junto, os mesmos dias', [await dia(k) for k in ('ZC2', 'ZC3', 'ZC4')] == ['2027-03-15', '2027-03-16', '2027-06-01'])
    await J("()=>{const t=A.E.itens.find(t=>t.id==='ZC1');abrirCartao(t)}"); await W(400); await J("()=>alterar(E=>{E.itens.find(t=>t.id==='ZC1').d='2027-03-11'},null)"); await J("()=>fecharCamada()"); await W(400); cf('fechar sem mudar não avisa', await pg.locator('.toast [data-ver]').count() == 0 or 'Atrasa' not in await pg.inner_text('.toast'))
    # por onde começar
    r = await J("()=>comecar(A.E,20).map(x=>[x[0].id,x[1]])"); cf('os que mais destravam', ['ZC1', 3] in r and not any(x[0] in ('ZC2', 'ZB2', 'ZA1') for x in r), r); await J("()=>{location.hash='hoje'}"); await W(400); tx = await pg.inner_text('#raiz'); cf('em Hoje', 'Por onde começar' in tx and 'destrava 3 cartões' in tx)
    # caminho
    await J("()=>alterar(E=>{const q=E.quadros.find(q=>q.m==='visao')||E.quadros[0];E.blocos.push({id:'MT',q:q.id,t:'meta',nome:'Meta inventada',alvo:10,v:4,prazo:'2027-05-01',tam:'1x1',ord:99});const t=E.itens.find(t=>t.id==='ZC4');t.liga=['b:MT'];E.itens.find(t=>t.id==='ZC1').ok=true},null)"); await W(300)
    r = await J("()=>{const C=caminhoDe(A.E,'b:MT');return [C.xs.length,C.feitos.length,C.fazer.map(t=>t.id),C.espera.map(t=>t.id),C.fim]}"); cf('caminho até a meta', r == [4, 1, ['ZC2'], ['ZC3', 'ZC4'], '2027-06-01'], r)
    await J("()=>abrirRef('b:MT')"); await W(500); await pg.screenshot(path=f'{FOTOS}/or3{nome}.png'); tx = await pg.inner_text('.veu'); cf('janela do caminho', '1 de 4 passos feitos' in tx and 'dias depois do prazo' in tx and 'Meta inventada' in tx, tx)
    await pg.locator('.veu .cm-w .item .cx, .veu .cm-w [data-a=feito]').first.click(); await W(1500); cf('concluir dali', '2 de 4' in await pg.inner_text('.veu'), await pg.inner_text('.veu')); await pg.click('.veu [data-cm=mapa]'); await W(1500); cf('ver a meta no mapa', await J("()=>Mapa.sel") == 'b:MT' and await J("()=>Mapa.g.ls.some(l=>l.a==='i:ZC4'&&l.b==='b:MT')"))
    cf('cabe na largura', await J("()=>document.documentElement.scrollWidth<=innerWidth"))
roda(uma)
