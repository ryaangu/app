"""O campo do alto do Início: abre a busca, e cria tarefa, nota ou gasto só com o Início aberto."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await pg.goto(O); await W(900); await pg.frames[1].click('.ver-demo'); await W(2500)
    H = lambda: [f for f in pg.frames if f != pg.main_frame and f.url.split('#')[0].endswith('/app/')][0]
    await J("()=>{for(const x of [...Casca.lista.xs])if(x.u!=='')Casca.fechar(x.id)}"); await W(500); cf('só o Início aberto', len(pg.frames) == 2, [f.url for f in pg.frames])
    cf('campo no lugar dos botões', await H().locator('.frase').count() == 1 and await H().locator('.rapidas').count() == 0); r = await H().evaluate("()=>{const s=document.querySelector('.frase span');return s.scrollWidth<=s.clientWidth}"); cf('texto inteiro', r); await pg.screenshot(path=f'{FOTOS}/campo1{nome}.png')
    async def escreve(t):
        await H().click('.frase'); await pg.wait_for_selector('.bu input'); cf(f'{t}: cursor no campo', await J("()=>document.activeElement===document.querySelector('.bu input')")); await W(400); await pg.keyboard.type(t); await W(200); return await J("()=>[...document.querySelectorAll('.bu-i.cria')].map(b=>[b.querySelector('em').innerText,b.querySelector('b').innerText,b.querySelector('small')?.innerText||''])")
    async def volta(): await J("()=>{const x=Casca.lista.xs.find(a=>a.u==='');document.querySelector(`[data-aba='${x.id}'] .aba-b`).click()}"); await W(400)
    N = lambda: [f for f in pg.frames if '/notas/' in f.url][-1]; F = lambda: [f for f in pg.frames if '/financas/' in f.url][-1]
    r = await escreve('ligar pro dentista amanhã'); cf('lê a data sem o Notas aberto', r == [['Criar tarefa', 'Ligar pro dentista', 'amanhã']], r); await pg.keyboard.press('Escape'); await W(300)
    r = await escreve('ideia de presente xyz'); cf('sem data: nota ou tarefa de hoje', r == [['Criar nota', 'Ideia de presente xyz', 'Sem data'], ['Criar tarefa', 'Ideia de presente xyz', 'hoje']], r); await pg.screenshot(path=f'{FOTOS}/campo2{nome}.png'); await pg.locator('.bu-i.cria').nth(1).click(); await W(2500)
    cf('cria para hoje', await N().evaluate("()=>A.E.itens.some(t=>t.nome==='Ideia de presente xyz'&&t.d===hojeISO())"), [f.url for f in pg.frames]); await volta()
    r = await escreve('mercado 45,90'); cf('gasto primeiro', r[0][0] == 'Lançar', r); await pg.keyboard.press('Enter'); await W(2500); cf('abre o formulário', await F().locator('.veu, .tela').count() == 1, [f.url for f in pg.frames])
roda(uma, moldura=True)
