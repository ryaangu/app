// Configurações globais do hub: valem em todos os módulos. Fica no <head> para o tema entrar antes de a tela aparecer.
// Guardadas em localStorage (hub:ajustes) e no OneDrive (hub-config.json, na pasta dos dados); cada configuração tem a sua hora (em), e vence a mais nova de cada uma.
// iaChave: a chave do Gemini, que o dono pediu para levar a todos os aparelhos. Fica no OneDrive dele; nunca no repositório, no endereço nem inteira na tela. No usuário de exemplo nada disso vale: ajustes próprios, sem chave e sem OneDrive
(() => {
  const CHAVE = window.HUB_DEMO ? 'hub:ajustes-demo' : 'hub:ajustes'; const PADRAO = { estilo: 'sobrio', tema: 'auto', cor: 'azul', abrir: '', abas: 'alto', iaModelo: '', iaChave: '', cats: {}, inicio: {}, menu: {}, prazos: {}, papeis: {}, conj: {}, iaConj: {}, em: {}, upd: '' }; const CAMPOS = Object.keys(PADRAO).filter((k) => !['em', 'upd'].includes(k));
  const VALE = { estilo: ['sobrio', 'classico'], tema: ['auto', 'claro', 'escuro'], cor: __CORES__, abrir: ['', __MODULOS__], abas: ['alto', 'lado'] };
  // cor livre: o dono escolhe a cor e o app acerta o tom, até o texto passar de 4,5:1 (medida de legibilidade) no claro e no escuro
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const deRgb = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`; const lumi = (h) => { const [r, g, b] = rgb(h).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [lumi(a), lumi(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }; const mistura = (a, b, p) => { const x = rgb(a); const y = rgb(b); return deRgb(x.map((v, i) => v * p + y[i] * (1 - p))); };
  const hsl = (h) => { const [r, g, b] = rgb(h).map((v) => v / 255); const M = Math.max(r, g, b); const m = Math.min(r, g, b); const l = (M + m) / 2; const d = M - m; if (!d) return [0, 0, l]; const t = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [t * 60, d / (1 - Math.abs(2 * l - 1)), l]; };
  const hex = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s; const k = ((h % 360) + 360) % 360 / 60; const x = c * (1 - Math.abs(k % 2 - 1)); const m = l - c / 2; const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(k) % 6]; return deRgb([r, g, b].map((v) => (v + m) * 255)); };
  const ate = (cor, passo, ok) => { let [h, s, l] = hsl(cor); let c = cor; for (let i = 0; i < 100 && !ok(c); i++) { l = Math.max(0, Math.min(1, l + passo)); c = hex(h, s, l); } return c; };
  /** Destaque: [no claro, no escuro]. */
  const tons = (cor) => [ate(cor, -0.01, (c) => contraste(c, '#EEF1F6') >= 4.5 && contraste(c, mistura(c, '#FFFFFF', 0.12)) >= 4.5), ate(cor, 0.01, (c) => contraste(c, mistura(c, '#161D26', 0.18)) >= 4.7 && contraste(c, '#1C2430') >= 4.7)];
  /** Cartão: a cor vira fundo misturado ao da tela; o tom deixa o texto legível nos dois temas. */
  const tomCartao = (cor) => ate(ate(cor, -0.01, (c) => contraste('#E5EAF1', mistura(c, '#161D26', 0.42)) >= 4.6 && contraste('#FFFFFF', mistura(c, '#FFFFFF', 0.26)) >= 1.2), 0.01, (c) => contraste('#18202C', mistura(c, '#FFFFFF', 0.42)) >= 4.6 && contraste('#161D26', mistura(c, '#161D26', 0.26)) >= 1.2 && lumi(c) > lumi('#161D26')); // e sem sumir no fundo da tela
  const limpo = (x) => { const o = { ...PADRAO }; for (const k in VALE) if (VALE[k].includes(x?.[k])) o[k] = x[k]; if (/^#[0-9a-f]{6}$/i.test(x?.cor)) o.cor = x.cor; if (/^gemini-[\w.-]{1,60}$/.test(x?.iaModelo)) o.iaModelo = x.iaModelo; if (/^[\w.-]{20,200}$/.test(x?.iaChave) && !window.HUB_DEMO) o.iaChave = x.iaChave; for (const k in limpoObj) o[k] = x?.[k] && typeof x[k] === 'object' && !Array.isArray(x[k]) ? limpoObj[k](x[k]) : {}; o.em = {}; for (const k of CAMPOS) if (typeof x?.em?.[k] === 'string') o.em[k] = x.em[k]; if (typeof x?.upd === 'string') o.upd = x.upd; return o; };
  const hora = (x, k) => x.em[k] || (['iaChave', 'cats', 'inicio', 'menu', 'prazos', 'papeis', 'conj', 'iaConj', 'estilo'].includes(k) ? '' : x.upd); const juntar = (a, b) => { const o = { ...a, em: { ...a.em }, upd: a.upd > b.upd ? a.upd : b.upd }; for (const k of CAMPOS) if (hora(b, k) > hora(a, k)) { o[k] = b[k]; o.em[k] = hora(b, k); } return o; };
  const igual = (a, b) => CAMPOS.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k])) && JSON.stringify(a.em) === JSON.stringify(b.em);
  // o que o dono personalizou; vazio = automático. cats: {categoria: {ic, cor}}; inicio: {atalhos, ordem, fora}; menu: {modulo: {barra, ordem, ver: {tela: true ou false}}}; prazos: {chave: dias}; papeis: {riscos: [quadros], revisao: quadro}
  const PRAZOS = { fecha: [10, 1, 15], abre: [28, 20, 28], conferir: [7, 1, 90], contas: [3, 0, 30], devem: [15, 1, 120], reajuste: [45, 5, 180] }; // [automático, mínimo, máximo]
  const txt = (v) => typeof v === 'string' && v.length < 80; const lista = (v) => (Array.isArray(v) ? [...new Set(v.filter(txt))].slice(0, 40) : undefined); const semVazio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const limpoObj = { cats: (x) => Object.fromEntries(Object.entries(x).filter(([k, v]) => txt(k) && /^\w{1,20}$/.test(v?.ic) && /^#[0-9a-f]{6}$/i.test(v?.cor)).slice(0, 200).map(([k, v]) => [k, { ic: v.ic, cor: v.cor }])), inicio: (x) => semVazio({ atalhos: lista(x.atalhos), ordem: lista(x.ordem), fora: lista(x.fora) }),
    menu: (x) => Object.fromEntries(Object.entries(x).filter(([k, v]) => ['financas', 'notas'].includes(k) && v).map(([k, v]) => [k, semVazio({ barra: lista(v.barra), ordem: lista(v.ordem), ver: v.ver && typeof v.ver === 'object' ? Object.fromEntries(Object.entries(v.ver).filter(([t, b]) => txt(t) && typeof b === 'boolean')) : undefined })])),
    prazos: (x) => Object.fromEntries(Object.entries(x).filter(([k, v]) => PRAZOS[k] && Number.isInteger(v)).map(([k, v]) => [k, Math.max(PRAZOS[k][1], Math.min(PRAZOS[k][2], v))])), papeis: (x) => semVazio({ riscos: lista(x.riscos), revisao: txt(x.revisao) ? x.revisao : undefined }),
    // escolhas salvas da janela "Usar outra IA": {id: {n: nome, m: módulo, e: {escolha: [ids]}, o: ordem}}
    iaConj: (x) => Object.fromEntries(Object.entries(x).filter(([k, v]) => txt(k) && txt(v?.n) && v.n && ['financas', 'notas'].includes(v.m) && v.e && typeof v.e === 'object').slice(0, 30).map(([k, v]) => [k, { n: v.n, m: v.m, e: Object.fromEntries(Object.entries(v.e).filter(([g, l]) => txt(g) && Array.isArray(l)).slice(0, 6).map(([g, l]) => [g, [...new Set(l.filter(txt))].slice(0, 200)])), o: +v.o || 0 }])),
    // conjuntos de abas: {id: {n: nome, xs: [{u: endereço, t: título}], div: [posição, posição, proporção] ou null, at: posição, o: ordem}}
    conj: (x) => Object.fromEntries(Object.entries(x).filter(([k, v]) => txt(k) && txt(v?.n) && v.n && Array.isArray(v.xs) && v.xs.length && v.xs.every((a) => typeof a?.u === 'string' && /^((financas|notas|config)\/)?(#[^\s<>"]{0,200})?$/.test(a.u))).slice(0, 20).map(([k, v]) => { const xs = v.xs.slice(0, 14).map((a) => ({ u: a.u, t: String(a.t || '').slice(0, 80) })); const i = (n) => Number.isInteger(n) && n >= 0 && n < xs.length; return [k, { n: v.n, xs, div: Array.isArray(v.div) && i(v.div[0]) && i(v.div[1]) && v.div[0] !== v.div[1] ? [v.div[0], v.div[1], Math.max(0.1, Math.min(0.9, +v.div[2] || 0.5))] : null, at: i(v.at) ? v.at : 0, o: +v.o || 0 }]; })) };
  const DENS = ['compacto', 'confortavel']; const dens = (v) => { try { if (v !== undefined) { if (DENS.includes(v)) localStorage.setItem('hub:dens', v); else localStorage.removeItem('hub:dens'); aplicar(); window.dispatchEvent(new Event('hub:ajustes')); } const x = localStorage.getItem('hub:dens'); return DENS.includes(x) ? x : ''; } catch { return ''; } }; // altura das linhas (sóbrio), só deste aparelho
  let atual = null; const cru = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; } };
  const ler = () => atual || (atual = limpo(cru()));
  const guardar = (x) => { atual = limpo(x); try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem armazenamento */ } aplicar(); };
  function aplicar() {
    const a = ler(); const d = document.documentElement.dataset; if (a.tema === 'auto') delete d.tema; else d.tema = a.tema; if (a.cor === 'azul') delete d.cor; else d.cor = a.cor[0] === '#' ? 'livre' : a.cor; if (a.estilo === 'classico') d.estilo = 'classico'; else delete d.estilo; const dn = dens(); if (dn) d.dens = dn; else delete d.dens; const st = document.documentElement.style; if (a.cor[0] === '#') { const [c, e] = tons(a.cor); st.setProperty('--livre-c', c); st.setProperty('--livre-e', e); }
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = (a.tema === 'auto' ? m.media.includes('dark') : a.tema === 'escuro') ? (d.estilo ? '#161D26' : '#121315') : d.estilo ? '#FFFFFF' : '#FAFAFA'; }); // barra do celular
  }
  const banco = (k) => new Promise((ok, erro) => { const r = indexedDB.open('financas', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => erro(r.error); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => erro(q.error); }; });
  let ocupado = false; let visto = 0; let denovo = false;
  /** Usa o login que já estiver válido; não pede login nem renova (os módulos cuidam disso). */
  async function sincronizar(ja) {
    if (window.HUB_DEMO || !/^https?:$/.test(location.protocol) || !navigator.onLine || (!ja && Date.now() - visto < 300000)) return; if (ocupado) { denovo = true; return; } ocupado = true;
    try {
      const c = await banco('onedrive'); if (!c?.access || Date.now() > c.expira || !c.caminho) return; visto = Date.now();
      const url = 'https://graph.microsoft.com/v1.0/me/drive/root:/' + [...c.caminho.split('/').slice(0, -1), 'hub-config.json'].map(encodeURIComponent).join('/'); const h = { Authorization: 'Bearer ' + c.access };
      const r = await fetch(url, { headers: h }); let fora = null; let tag = null; if (!r.ok && r.status !== 404) return;
      if (r.ok) { const m = await r.json(); tag = m.eTag; const d = m['@microsoft.graph.downloadUrl']; const t = d ? await fetch(d, { cache: 'no-store' }) : await fetch(url + ':/content', { headers: h }); if (!t.ok) return; fora = await t.json(); if (fora?.app !== 'hub-config') return; }
      const meu = ler(); const deLa = limpo(fora); const junto = fora ? juntar(meu, deLa) : meu;
      if (!igual(junto, meu)) { guardar(junto); window.dispatchEvent(new Event('hub:ajustes')); }
      if (fora ? !igual(junto, deLa) : meu.upd) {
        const p = await fetch(url + ':/content' + (tag ? '' : '?@microsoft.graph.conflictBehavior=fail'), { method: 'PUT', body: JSON.stringify({ ...fora, app: 'hub-config', ...junto }), headers: { ...h, 'Content-Type': 'application/json', ...(tag ? { 'If-Match': tag } : {}) } });
        if (p.status === 412 || p.status === 409) denovo = true;
      }
    } catch { /* tenta de novo depois */ } finally { ocupado = false; if (denovo) { denovo = false; setTimeout(() => sincronizar(true), 1000); } }
  }
  let tm; const mudar = (p) => { const n = new Date().toISOString(); guardar({ ...ler(), ...p, em: { ...ler().em, ...Object.fromEntries(Object.keys(p).map((k) => [k, n])) }, upd: n }); clearTimeout(tm); tm = setTimeout(() => sincronizar(true), 700); };
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  /** Lista na ordem do dono; o que ele ainda não ordenou fica depois do vizinho de sempre. */
  const ordenar = (xs, ordem, id = (x) => x) => { if (!ordem?.length) return xs; const r = xs.filter((x) => ordem.includes(id(x))).sort((a, b) => ordem.indexOf(id(a)) - ordem.indexOf(id(b))); xs.forEach((x, i) => { if (r.includes(x)) return; const antes = i ? r.indexOf(xs[i - 1]) : -1; r.splice(antes + 1, 0, x); }); return r; };
  window.Ajustes = { dens, hsl, hex, tons, tomCartao, contraste, mistura, ler, mudar, aplicar, sincronizar, PRAZOS, ordenar, prazo: (k) => ler().prazos[k] ?? PRAZOS[k][0], cat: (n) => ler().cats[semAcento(n)] || null,
    /** Grava só uma parte (cats, prazos…); valor nulo volta ao automático. */
    parte(k, p) { const o = { ...ler()[k] }; for (const [a, v] of Object.entries(p)) { const c = k === 'cats' ? semAcento(a) : a; if (v === null || v === undefined) delete o[c]; else o[c] = v; } mudar({ [k]: o }); window.dispatchEvent(new Event('hub:ajustes')); } };
  aplicar();
  // primeira vez neste aparelho: aproveita o tema que estava no Finanças
  if (window.HUB_DEMO && !cru()) try { const r = JSON.parse(localStorage.getItem('hub:ajustes')); guardar({ tema: r?.tema, cor: r?.cor }); } catch { /* */ } else if (!cru()) banco('estado').then((e) => { const t = e?.config?.tema; if (!cru() && (t === 'claro' || t === 'escuro')) guardar({ tema: t }); }).catch(() => {});
  window.addEventListener('storage', (e) => { if (e.key === CHAVE || e.key === 'hub:dens') { atual = null; aplicar(); window.dispatchEvent(new Event('hub:ajustes')); } });
  window.addEventListener('pageshow', (e) => { if (e.persisted) { atual = null; aplicar(); } });
  setTimeout(sincronizar, 3000); setTimeout(sincronizar, 9000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(sincronizar, 1500); });
})();
