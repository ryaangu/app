"""Pedido para outra IA: no Notas, o Finanças vai junto só quando marcado."""
from base import *
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'notas/#quadros')
    await J("()=>{window.T=null;const o=URL.createObjectURL;URL.createObjectURL=(x)=>{x.text().then(t=>{window.T=t});return o.call(URL,x)};HTMLAnchorElement.prototype.click=function(){}}"); await J("()=>IaChat.paraFora('Analise')"); await W(500)
    async def baixa(): await J("()=>{T=null}"); await pg.locator('[data-x=baixa]').click(); await pg.wait_for_function('()=>window.T', timeout=9000); return await J("()=>[T,JSON.parse(T.split('## Dados')[1].split('```json')[1].split('```')[0])]")
    t, d = await baixa(); cf('por padrão não vai', 'financas' not in d and d['quadros'] and 'valores do Finanças não vão' in await pg.inner_text('.ia-tm'))
    await pg.locator('[data-g=fin][data-k=t]').click(); t, d = await baixa(); cf('só totais', len(d['financas']['meses']) == 4 and 'lancamentos' not in d['financas'] and 'Finanças vão junto' in await pg.inner_text('.ia-tm'), list(d['financas']))
    await pg.locator('[data-g=fin][data-k=l]').click(); await pg.locator('[data-g=fin][data-k=l]').scroll_into_view_if_needed(); await pg.screenshot(path=f'{FOTOS}/ped{nome}.png'); t, d = await baixa(); f = d['financas']; cf('com lançamentos, os dois juntos', len(f['lancamentos']) > 10 and any(x['data'] > f['hoje'] for x in f['lancamentos']) and d['quadros'], len(f.get('lancamentos', [])))
    await J("()=>{Fin.C=null;Fin.estado='vazio';Fin.carregar=()=>{}}"); await J("()=>{T=null}"); await pg.locator('[data-x=baixa]').click(); await W(600); cf('sem o Finanças, avisa e não manda pela metade', await J("()=>window.T") is None and 'Não achei o Finanças' in await pg.inner_text('body'))
roda(uma)
