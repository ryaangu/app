from base import *
import json, datetime
K='chave-de-teste-'+'x'*25
async def uma(p,b,c,pg,nome,cf):
    J=pg.evaluate; nuvem={'v':None,'n':0}
    async def graph(r):
        u=r.request.url
        if 'hub-config.json' in u:
            if r.request.method=='PUT': nuvem['v']=json.loads(r.request.post_data); nuvem['n']+=1; await r.fulfill(json={}); return
            if u.endswith('/content'): await r.fulfill(json=nuvem['v']); return
            await (r.fulfill(json={'eTag':'x'}) if nuvem['v'] else r.fulfill(status=404)); return
        await r.fulfill(status=404)
    PO="(k,v)=>new Promise(ok=>{const r=indexedDB.open('financas',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{const t=r.result.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>{r.result.close();ok()}}})"
    login="{access:'t',refresh:'r',expira:Date.now()+3e6,caminho:'p/financas.json',usuario:'x'}"
    await c.route('https://graph.microsoft.com/**',graph)
    async def prepara(q,ia):
        await q.goto(O+'hub.svg'); await q.evaluate(f"async()=>{{const p={PO}; await p('onedrive',{login}); if({json.dumps(ia)}) await p('ia',{json.dumps(ia)});}}")
    await prepara(pg,{'chave':K,'modelo':'','notas':True,'financas':True}); await pg.goto(O+'config/'); await pg.wait_for_timeout(2600)
    cf('sobe',nuvem['v'] and nuvem['v'].get('iaChave')==K,nuvem); cf('sai do lugar antigo',await J("()=>IA.cfg.chave.length==40&&IA.cfg.financas"))
    # outro aparelho, que mudou o tema depois
    c2=await b.new_context(service_workers='block'); await c2.clock.install(time=datetime.datetime(2026,12,29,13,5,tzinfo=datetime.timezone.utc)); await c2.route('https://graph.microsoft.com/**',graph); await c2.route('https://fonts.*/**',lambda r:r.abort()); await c2.route('https://login.microsoftonline.com/**',lambda r:r.fulfill(status=204)); q=await c2.new_page(); await prepara(q,None); await q.goto(O+'config/'); await q.wait_for_timeout(300); await q.evaluate("()=>{localStorage.setItem('hub:ajustes',JSON.stringify({tema:'escuro',cor:'verde',upd:new Date().toISOString()}))}"); await q.reload(); await q.wait_for_timeout(2500)
    cf('chega no outro',await q.evaluate("()=>IA.cfg.chave.length==40 && Ajustes.ler().cor=='verde'"),await q.evaluate("()=>JSON.stringify(Ajustes.ler())")); cf('nuvem com os dois',nuvem['v']['iaChave']==K and nuvem['v']['cor']=='verde',nuvem)
    await q.evaluate("()=>IA.guardar({chave:''})"); await q.wait_for_timeout(1500); cf('tirar',nuvem['v']['iaChave']=='' ); await pg.reload(); await pg.wait_for_timeout(2500); cf('tira do primeiro',await J("()=>!IA.cfg.chave"))
    n=nuvem['n']; await pg.reload(); await pg.wait_for_timeout(2500); cf('não fica gravando à toa',nuvem['n']==n,(n,nuvem['n']))
roda(uma)
