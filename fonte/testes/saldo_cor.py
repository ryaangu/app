from base import *
async def uma(p,b,c,pg,nome,cf):
    J=pg.evaluate; W=pg.wait_for_timeout; await demo(pg,'financas/#horizonte')
    async def poe(alvo,lim):
        await J("""([alvo,lim])=>alterar(E=>{for(const c of E.contas)c.limite=0;const c=E.contas.find(x=>x.id===A.C.principal);c.limite=lim;E.lancamentos=E.lancamentos.filter(l=>l.id!=='TL');recalcular();const d=saldoDiario(A.C,A.hoje,addMeses(A.hoje,12)).filter(x=>x.data>=addDias(A.hoje,3)).reduce((m,x)=>x.saldo<m.saldo?x:m);const l={id:'TL',tipo:'saida',valor:arred(d.saldo+alvo),descricao:'Teste',data:addDias(A.hoje,3),pago:false,conta_id:c.id,tags:[]};E.lancamentos.push(l);return [l,c]},'x')""",[alvo,lim]); await W(500)
    await poe(127.07,130); r=await J("()=>[document.querySelector('.pv-r').innerText,document.querySelector('.pv-r').className,document.querySelectorAll('.hz .neg').length,document.querySelectorAll('.hz .lim').length,document.querySelectorAll('.pv-c.neg').length]"); cf('dentro do limite: amarelo','Usa o limite da conta' in r[0] and 'dentro do limite de R$ 130,00' in r[0] and 'lim' in r[1] and r[2]==0 and r[3]>0 and r[4]==0,r); await pg.screenshot(path=f'/tmp/hub-fotos/lm-{nome}.png')
    await poe(200,130); r=await J("()=>[document.querySelector('.pv-r').innerText,document.querySelectorAll('.hz .neg').length]"); cf('além: vermelho','Falta dinheiro' in r[0] and r[1]>0,r)
    await poe(50,0); r=await J("()=>[document.querySelector('.pv-r').innerText,document.querySelectorAll('.hz .lim').length,document.querySelectorAll('.hz .neg').length]"); cf('sem limite: vermelho','Falta dinheiro' in r[0] and r[1]==0 and r[2]>0 and 'limite' not in r[0],r)
roda(uma)
