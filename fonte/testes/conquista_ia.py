"""A IA (e o bloco colado) cria conquistas no currículo, pela revisão de sempre: por id e por nome, com erro claro quando não dá para saber a experiência."""
from base import *
P = "(xs)=>{const r=MODULO_IA.propor({alteracoes:xs});return {e:r.erros,i:r.itens.map(x=>({t:x.titulo,o:x.onde,c:Object.fromEntries(x.campos.map(k=>[k[0],k[2]]))}))}}"
def nova(i, exp, texto, **k): return {'acao': 'criar', 'tipo': 'conquista', 'id': f'novo{i}', 'campos': {'experiencia': exp, 'texto': texto, **k}, 'porque': 'Medida em 2026'}
async def uma(p, b, c, pg, nome, cf):
    J = pg.evaluate; W = pg.wait_for_timeout; await demo(pg, 'notas/#quadros')
    q = await J("()=>{const q=A.E.quadros.find(x=>x.m==='cv').id;alterar(E=>{E.curriculo.push({id:'E3',q,s:'exp',c:'exp',ord:9,cargo:'Assistente administrativa',empresa:'Escritório Modelo',local:'',ini:'2019-01',fim:'2020-01'})},'x');location.hash='q-'+q;return q}"); await W(500)
    N = "()=>A.E.curriculo.filter(x=>x.s==='conq').length"; n0 = await J(N)
    # por id, por cargo, por empresa e pelos dois
    for rot, e, certo in (('id', 'E1', 'E1'), ('cargo', 'analista de operacoes', 'E1'), ('empresa', 'LOJA MODELO', 'E2'), ('cargo e empresa', 'Assistente administrativa, Escritório Modelo', 'E3'), ('cargo na empresa', 'Assistente administrativa na Loja Modelo', 'E2')):
        r = await J(P, [nova(1, e, 'Reduzi o retrabalho')]); x = await J("()=>nomeExp(A.E.curriculo.find(x=>x.id==='" + certo + "'))"); cf(f'cria por {rot}', not r['e'] and r['i'][0]['c']['Experiência'] == x, r)
    r = await J(P, [nova(1, 'Empresa que não existe', 'X')]); cf('inexistente: diz as opções', not r['i'] and 'não achei' in r['e'][0] and 'Empresa Exemplo' in r['e'][0] and '(id E2)' in r['e'][0], r)
    r = await J(P, [nova(1, 'Assistente administrativa', 'X')]); cf('ambígua: não escolhe', not r['i'] and 'mais de uma' in r['e'][0] and '(id E2)' in r['e'][0] and '(id E3)' in r['e'][0] and 'E1' not in r['e'][0], r)
    r = await J(P, [nova(1, 'Loja', 'X')]); cf('nome pela metade não vira palpite', not r['i'] and 'não achei' in r['e'][0], r)
    r = await J(P, [nova(1, 'E1', '   '), {'acao': 'criar', 'tipo': 'conquista', 'id': 'n2', 'campos': {'texto': 'Sem experiência'}}]); cf('texto e experiência obrigatórios', not r['i'] and 'falta o texto' in r['e'][0] and 'falta "experiencia"' in r['e'][1], r)
    r = await J(P, [nova(1, 'E1', 'automatizei o relatório MENSAL.'), nova(2, 'E2', 'Automatizei o relatório mensal'), nova(3, 'E1', 'Nova'), nova(4, 'E1', 'nova')]); cf('repetida avisa, na mesma experiência e no mesmo bloco', len(r['i']) == 2 and len(r['e']) == 2 and all('já existe' in e for e in r['e']), r)
    r = await J(P, [{'acao': 'criar', 'tipo': 'versao', 'id': 'n', 'campos': {'titulo': 'x'}}, {'acao': 'alterar', 'tipo': 'conquista', 'id': 'Q1', 'campos': {'experiencia': 'E2'}}]); cf('não cria versão nem troca de experiência', len(r['e']) == 2 and not r['i'], r)
    r = await J(P, [{'acao': 'alterar', 'tipo': 'conquista', 'id': 'Q1', 'campos': {'depois': '2 horas'}}]); cf('alterar continua igual', not r['e'] and r['i'][0]['c'] == {'Depois': '2 horas'}, r)
    d = await J("(q)=>[JSON.stringify(quadroIa(q)),MODULO_IA.instrucoes(true)]", q); cf('a IA recebe o id da experiência e sabe criar', '"id":"E1","cargo"' in d[0] and 'conquista pode ser criada' in d[1])
    cf('conferir não grava', await J(N) == n0)
    # bloco colado, várias de uma vez, com uma recusada: revisar, aplicar, ver na tela e no PDF, desfazer
    import json
    bl = {'resumo': 'Inclui 2 conquistas no currículo', 'alteracoes': [nova(1, 'E1', 'Padronizei as instruções da área', antes='12 modelos', depois='1 modelo', ganho=''), nova(2, 'Loja Modelo', 'Organizei o arquivo de notas', antes='', depois='', ganho='30% menos tempo de busca')]}
    COLA = 'Segue:\n```json\n%s\n```'
    async def cola(b): await J("()=>{while(pilha.length)fecharCamada()}"); await W(300); await J("()=>IaChat.abrir()"); await W(400); await J("()=>IaChat.paraFora('')"); await W(400); await pg.click('.ia-ab [data-t=cola]'); await pg.fill('.ia-rx', COLA % json.dumps(b, ensure_ascii=False)); await pg.click('[data-x=cola]'); await W(900); await pg.screenshot(path=f'{FOTOS}/cqd{nome}.png')
    await cola({**bl, 'alteracoes': bl['alteracoes'] + [nova(3, 'Assistente administrativa', 'Sem saber qual')]}); tx = await pg.locator('.ia-er').last.inner_text(); cf('no colado, diz o erro e deixa revisar as que deram certo', 'mais de uma experiência' in tx and 'as 2 que deram certo' in tx, tx); await pg.screenshot(path=f'{FOTOS}/cq0{nome}.png'); await pg.locator('[data-ia=assim]').last.click(); await W(600)
    if not await pg.locator('.ia-rv').count(): await pg.locator('.ia-pr').last.click(); await W(500)
    tx = await pg.inner_text('.ia-rv'); cf('revisão mostra tudo', all(k in tx for k in ('Analista de operações · Empresa Exemplo', 'Padronizei as instruções da área', '12 modelos', '1 modelo', '30% menos tempo de busca', 'Padronizei as instruções da área, de 12 modelos para 1 modelo.', 'Organizei o arquivo de notas: 30% menos tempo de busca.')), tx); cf('ainda nada gravado', await J(N) == n0); await pg.screenshot(path=f'{FOTOS}/cq1{nome}.png')
    await pg.locator('.ia-rv [data-rv]').first.click(); await W(900); cf('prévia no currículo', await pg.locator('.ia-pv').count() == 1 and 'Padronizei as instruções' in await pg.inner_text('#raiz')); await pg.screenshot(path=f'{FOTOS}/cq2{nome}.png'); await pg.click('.ia-pv [data-a2]'); await W(900)
    r = await J("()=>{const x=A.E.curriculo.find(y=>y.txt==='Padronizei as instruções da área');const m=cvConq(A.E,x.q,'E1');return [(({id,upd,ord,criado,...y})=>y)(x),m.at(-1).id===x.id,m.length,cvVersoes(A.E,x.q).every(v=>!(v.fora||[]).includes(x.id))]}");
    cf('gravou como o cadastro manual, no fim', r[0] == {'q': q, 's': 'conq', 'c': 'E1', 'exp': 'E1', 'txt': 'Padronizei as instruções da área', 'antes': '12 modelos', 'depois': '1 modelo', 'ganho': ''} and r[1] and r[3], r)
    await J("()=>{while(pilha.length)fecharCamada()}"); await W(300); cf('aparece na tela', 'Padronizei as instruções da área, de 12 modelos para 1 modelo.' in await pg.inner_text('#raiz')); await pg.screenshot(path=f'{FOTOS}/cq3{nome}.png')
    r = await J("(q)=>cvVersoes(A.E,q).map(v=>montarCurriculo(A.E,q,v).F.paginas.flat().map(x=>x.t||'').join(' '))", q); cf('aparece no PDF de todas as versões', r and all('Padronizei as instruções' in t for t in r), [t[:200] for t in r])
    r = await J(P, bl['alteracoes']); cf('colar de novo não duplica', not r['i'] and len(r['e']) == 2, r)
    await J("()=>Passos.ir(false)"); await W(500); cf('um desfazer volta tudo', await J(N) == n0 and not await J("()=>A.E.curriculo.some(x=>/^(Padronizei|Organizei)/.test(x.txt||''))"), await J(N))
roda(uma)
