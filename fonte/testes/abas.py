from base import *
async def uma(p,b,c,pg,nome,cf):
    J=pg.evaluate; W=pg.wait_for_timeout; L=lambda: J("()=>Casca.lista")
    await pg.goto(O); await W(900); await pg.frames[1].click('.ver-demo'); await W(3000); A=lambda i: pg.locator('.aba-b').nth(i)
    # lado em uso
    await pg.click('#abas-f [data-k="div"]'); await W(200); await pg.locator('.mhub button').first.click(); await W(500); s=await L(); at=s['at']; d=s['div']; outro=d['a'] if at==d['b'] else d['b']; fora=[x for x in s['xs'] if x['id'] not in (d['a'],d['b'])][0]
    await J("(i)=>document.querySelector(`[data-aba='${i}'] .aba-b`).click()",fora['id']); await W(400); s=await L(); cf('aba entra no lado em uso',s['div'] and s['at']==fora['id'] and outro in (s['div']['a'],s['div']['b']) and fora['id'] in (s['div']['a'],s['div']['b']),s)
    await J("()=>{const x=Casca.lista.xs.find(a=>a.u.startsWith('notas/'));if(Casca.lista.at!==x.id)document.querySelector(`[data-aba='${x.id}'] .aba-b`).click()}"); await W(400); s=await L(); par0=dict(s['div']); at0=s['at']; N=[f for f in pg.frames if '/notas/' in f.url and f!=pg.main_frame][0]; await N.evaluate("()=>irFinancas('totais')"); await W(900); s=await L(); o0=par0['a'] if at0==par0['b'] else par0['b']; cf('ligação abre no lado em uso',s['div'] and o0 in (s['div']['a'],s['div']['b']) and s['at']!=o0 and [x for x in s['xs'] if x['id']==s['at']][0]['u']=='financas/#totais',(par0,at0,s)); await pg.screenshot(path=f'/tmp/hub-fotos/v0{nome}.png')
    await J("()=>Casca.opcoes(Casca.base+'notas/#ano')[0][2]()"); await W(700); cf('nova aba só se pedir',await J("()=>document.querySelectorAll('.mod-t.on').length")==1)
    if nome=='cel': return
    await pg.click('.aba-n'); await W(200); await pg.locator('.mhub button',has_text='Abas na lateral').click(); await W(500); await pg.mouse.move(700,500); await W(400); await pg.screenshot(path='/tmp/hub-fotos/v1pc.png'); cf('lateral',await J("()=>document.querySelector('.abas').offsetWidth")==52)
    await pg.mouse.move(25,120); await W(500); await pg.screenshot(path='/tmp/hub-fotos/v2pc.png'); bb=await A(0).bounding_box(); await pg.mouse.move(60,bb['y']+15); await pg.mouse.down(); await pg.mouse.move(62,bb['y']+30,steps=3); await pg.mouse.move(62,bb['y']+100,steps=6); await pg.mouse.up(); await W(300); s=await L(); cf('ordem na lateral',s['xs'][0]['u']!='',[x['u'] for x in s['xs']])
    await pg.mouse.move(25,120); await W(400); await pg.click('#abas-f [data-k="fixa"]'); await W(400); await pg.mouse.move(700,500); await W(300); await pg.screenshot(path='/tmp/hub-fotos/v3pc.png'); cf('alfinete',await J("()=>document.querySelector('.abas').offsetWidth")==226)
    await pg.reload(); await W(1500); cf('continua na lateral',await J("()=>document.documentElement.classList.contains('vert')"))
roda(uma, moldura=True)
