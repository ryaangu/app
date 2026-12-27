// Configurações globais do hub: valem em todos os módulos. Fica no <head> para o tema entrar antes de a tela aparecer.
// Guardadas em localStorage (hub:ajustes) e no OneDrive (hub-config.json, na pasta dos dados); vence a mudança mais nova.
(() => {
  const CHAVE = 'hub:ajustes'; const PADRAO = { tema: 'auto', cor: 'azul', abrir: '', iaModelo: '', upd: '' };
  const VALE = { tema: ['auto', 'claro', 'escuro'], cor: __CORES__, abrir: ['', __MODULOS__] };
  const limpo = (x) => { const o = { ...PADRAO }; for (const k in VALE) if (VALE[k].includes(x?.[k])) o[k] = x[k]; if (/^gemini-[\w.-]{1,60}$/.test(x?.iaModelo)) o.iaModelo = x.iaModelo; if (typeof x?.upd === 'string') o.upd = x.upd; return o; };
  let atual = null; const cru = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; } };
  const ler = () => atual || (atual = limpo(cru()));
  const guardar = (x) => { atual = limpo(x); try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem armazenamento */ } aplicar(); };
  function aplicar() {
    const a = ler(); const d = document.documentElement.dataset; if (a.tema === 'auto') delete d.tema; else d.tema = a.tema; if (a.cor === 'azul') delete d.cor; else d.cor = a.cor;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = (a.tema === 'auto' ? m.media.includes('dark') : a.tema === 'escuro') ? '#161D26' : '#FFFFFF'; }); // barra do celular
  }
  const banco = (k) => new Promise((ok, erro) => { const r = indexedDB.open('financas', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => erro(r.error); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => erro(q.error); }; });
  let ocupado = false; let visto = 0; let denovo = false;
  /** Usa o login que já estiver válido; não pede login nem renova (os módulos cuidam disso). */
  async function sincronizar(ja) {
    if (!/^https?:$/.test(location.protocol) || !navigator.onLine || (!ja && Date.now() - visto < 300000)) return; if (ocupado) { denovo = true; return; } ocupado = true;
    try {
      const c = await banco('onedrive'); if (!c?.access || Date.now() > c.expira || !c.caminho) return; visto = Date.now();
      const url = 'https://graph.microsoft.com/v1.0/me/drive/root:/' + [...c.caminho.split('/').slice(0, -1), 'hub-config.json'].map(encodeURIComponent).join('/'); const h = { Authorization: 'Bearer ' + c.access };
      const r = await fetch(url, { headers: h }); let fora = null; let tag = null; if (!r.ok && r.status !== 404) return;
      if (r.ok) { const m = await r.json(); tag = m.eTag; const d = m['@microsoft.graph.downloadUrl']; const t = d ? await fetch(d, { cache: 'no-store' }) : await fetch(url + ':/content', { headers: h }); if (!t.ok) return; fora = await t.json(); if (fora?.app !== 'hub-config') return; }
      const meu = ler(); const upd = typeof fora?.upd === 'string' ? fora.upd : '';
      if (fora && upd > meu.upd) { guardar(fora); window.dispatchEvent(new Event('hub:ajustes')); } else if (meu.upd > upd) {
        const p = await fetch(url + ':/content' + (tag ? '' : '?@microsoft.graph.conflictBehavior=fail'), { method: 'PUT', body: JSON.stringify({ ...fora, app: 'hub-config', ...meu }), headers: { ...h, 'Content-Type': 'application/json', ...(tag ? { 'If-Match': tag } : {}) } });
        if (p.status === 412 || p.status === 409) denovo = true;
      }
    } catch { /* tenta de novo depois */ } finally { ocupado = false; if (denovo) { denovo = false; setTimeout(() => sincronizar(true), 1000); } }
  }
  let tm; const mudar = (p) => { guardar({ ...ler(), ...p, upd: new Date().toISOString() }); clearTimeout(tm); tm = setTimeout(() => sincronizar(true), 700); };
  window.Ajustes = { ler, mudar, aplicar, sincronizar };
  aplicar();
  // primeira vez neste aparelho: aproveita o tema que estava no Finanças
  if (!cru()) banco('estado').then((e) => { const t = e?.config?.tema; if (!cru() && (t === 'claro' || t === 'escuro')) guardar({ tema: t }); }).catch(() => {});
  window.addEventListener('storage', (e) => { if (e.key === CHAVE) { atual = null; aplicar(); window.dispatchEvent(new Event('hub:ajustes')); } });
  window.addEventListener('pageshow', (e) => { if (e.persisted) { atual = null; aplicar(); } });
  setTimeout(sincronizar, 3000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(sincronizar, 1500); });
})();
