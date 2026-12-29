// Conversas com a IA, salvas no aparelho (IndexedDB "financas", chave "ia-conversas") e no OneDrive (hub-conversas.json, na pasta dos dados), as do Notas e as do Finanças no mesmo lugar.
// Guarda o que se vê na conversa, não os dados que a IA consultou: ao retomar, ela consulta de novo e responde com o que vale na hora. Vence a versão mais nova de cada conversa; a excluída vira marca em "fora".
window.Conversas = (() => {
  const VAZIO = () => ({ xs: [], fora: {} }); let D = VAZIO(); let pronto = null; const MAX = 200; const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const banco = (k, v) => new Promise((ok, erro) => { const r = indexedDB.open('financas', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => erro(r.error); r.onsuccess = () => { const s = r.result.transaction('kv', v === undefined ? 'readonly' : 'readwrite').objectStore('kv'); const q = v === undefined ? s.get(k) : s.put(v, k); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => erro(q.error); }; });
  const limpo = (d) => ({ xs: (Array.isArray(d?.xs) ? d.xs : []).filter((c) => c && typeof c.id === 'string' && ['notas', 'financas'].includes(c.mod) && Array.isArray(c.msgs) && typeof c.upd === 'string').map((c) => ({ ...c, nome: String(c.nome || 'Conversa').slice(0, 80), ...(c.pasta ? { pasta: String(c.pasta).slice(0, 40) } : {}) })), fora: d?.fora && typeof d.fora === 'object' ? d.fora : {} });
  function juntar(a, b) {
    const fora = { ...a.fora }; for (const [k, v] of Object.entries(b.fora)) if (!fora[k] || v > fora[k]) fora[k] = v; const velho = new Date(Date.now() - 180 * 864e5).toISOString(); for (const k of Object.keys(fora)) if (fora[k] < velho) delete fora[k];
    const m = new Map(); for (const c of [...a.xs, ...b.xs]) { const x = m.get(c.id); if (!x || c.upd > x.upd) m.set(c.id, c); } return { xs: [...m.values()].filter((c) => !(fora[c.id] >= c.upd)).sort((x, y) => (x.upd < y.upd ? 1 : -1)).slice(0, MAX), fora: Object.fromEntries(Object.entries(fora).sort()) };
  }
  const ler = async () => { try { D = limpo(await banco('ia-conversas')); } catch { /* sem banco: só nesta página */ } return D; }; const carregar = () => (pronto ||= ler());
  const avisar = () => window.dispatchEvent(new Event('hub:conversas'));
  /** Outra aba pode ter gravado: junta com o que está no banco antes de escrever. */
  async function por(fn) { await carregar(); let base = D; try { base = juntar(limpo(await banco('ia-conversas')), D); } catch { /* */ } D = juntar(fn(base), VAZIO()); try { await banco('ia-conversas', D); } catch { /* */ } window.Janelas?.avisar('conversas'); clearTimeout(tm); tm = setTimeout(() => sincronizar(true), 1500); }
  let tm = 0; const agora = () => new Date().toISOString(); /** Agora, mas sempre depois da versão que está sendo mudada: relógio adiantado em outro aparelho não pode ganhar. */
  const depois = (v) => { const t = agora(); return !v || t > v ? t : new Date(+new Date(v) + 1).toISOString(); };
  /** Só muda a hora quando algo mudou. Devolve a hora que vale. */
  function gravar({ id, mod, nome, msgs, modelo }) { const x = D.xs.find((c) => c.id === id); const n = { ...(x || { id, mod, nome, criado: agora() }), msgs: JSON.parse(JSON.stringify(msgs)), ...(modelo ? { modelo } : {}) }; if (x) { if (igual(x, n)) return x.upd; if (msgs.length > x.msgs.length) delete n.arq; } // conversa arquivada que continua volta para a lista
    n.upd = depois(x?.upd); delete n.falou; D = juntar({ xs: [n, ...D.xs.filter((c) => c.id !== id)], fora: D.fora }, VAZIO()); por((d) => ({ ...d, xs: [n, ...d.xs.filter((c) => c.id !== id)] })); return n.upd; }
  /** Muda nome, pasta ou arq (arquivada) de uma ou mais conversas. Valor vazio tira o campo. mexido: a data da lista continua a da última mensagem. */
  const mudar = (ids, m) => { return por((d) => ({ ...d, xs: d.xs.map((c) => { if (!ids.includes(c.id)) return c; const n = { ...c, ...m, falou: c.falou || c.upd, upd: depois(c.upd) }; for (const k of Object.keys(m)) if (!m[k]) delete n[k]; return n; }) })).then(avisar); };
  const excluir = (ids) => { return por((d) => ({ xs: d.xs.filter((c) => !ids.includes(c.id)), fora: { ...d.fora, ...Object.fromEntries(ids.map((i) => [i, depois(d.xs.find((c) => c.id === i)?.upd)])) } })).then(avisar); };
  let ocupado = false; let denovo = false; let visto = 0;
  /** Mesmo jeito do hub-config.json: usa o login que já estiver válido e nunca grava sem juntar. */
  async function sincronizar(ja) {
    if (window.HUB_DEMO || !/^https?:$/.test(location.protocol) || !navigator.onLine || (!ja && Date.now() - visto < 60000)) return; if (ocupado) { denovo = true; return; } ocupado = true;
    try {
      await carregar(); const c = await banco('onedrive'); if (!c?.access || Date.now() > c.expira || !c.caminho) return; visto = Date.now();
      const url = 'https://graph.microsoft.com/v1.0/me/drive/root:/' + [...c.caminho.split('/').slice(0, -1), 'hub-conversas.json'].map(encodeURIComponent).join('/'); const h = { Authorization: 'Bearer ' + c.access };
      const r = await fetch(url, { headers: h }); let la = null; let tag = null; if (!r.ok && r.status !== 404) return;
      if (r.ok) { const m = await r.json(); tag = m.eTag; const d = m['@microsoft.graph.downloadUrl']; const t = d ? await fetch(d, { cache: 'no-store' }) : await fetch(url + ':/content', { headers: h }); if (!t.ok) return; const j = await t.json(); if (j?.app !== 'hub-conversas') return; la = limpo(j); }
      const meu = juntar(limpo(await banco('ia-conversas')), D); const junto = la ? juntar(meu, la) : meu; if (!igual(junto, D)) { D = junto; await banco('ia-conversas', D); window.Janelas?.avisar('conversas'); avisar(); }
      if (la ? !igual(junto, juntar(la, VAZIO())) : junto.xs.length) { const p = await fetch(url + ':/content' + (tag ? '' : '?@microsoft.graph.conflictBehavior=fail'), { method: 'PUT', body: JSON.stringify({ app: 'hub-conversas', ...junto }), headers: { ...h, 'Content-Type': 'application/json', ...(tag ? { 'If-Match': tag } : {}) } }); if (p.status === 412 || p.status === 409) denovo = true; }
    } catch { /* tenta de novo depois */ } finally { ocupado = false; if (denovo) { denovo = false; setTimeout(() => sincronizar(true), 1000); } }
  }
  window.addEventListener('hub:janela', (e) => { if (e.detail === 'conversas') { pronto = ler(); pronto.then(avisar); } });
  return { carregar, gravar, mudar, excluir, sincronizar, pegar: (id) => D.xs.find((c) => c.id === id) || null, get lista() { return D.xs; } };
})();
