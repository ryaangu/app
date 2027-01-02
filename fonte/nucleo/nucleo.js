// =====================================================================================
//  Núcleo comum dos módulos novos do hub: datas, ícones, armazenamento, janelas, calendário e OneDrive.
//  O Finanças tem a própria cópia disso e não usa este arquivo.
// =====================================================================================
const pad2 = (n) => String(n).padStart(2, '0');
const isoDe = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hojeISO = () => isoDe(new Date());
const agoraISO = () => new Date().toISOString();
const dataDe = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const addDias = (iso, n) => { const d = dataDe(iso); d.setDate(d.getDate() + n); return isoDe(d); };
const diaSemana = (iso) => dataDe(iso).getDay();
const inicioSemana = (iso) => addDias(iso, -((diaSemana(iso) + 6) % 7)); // segunda-feira
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const diaCurto = (iso) => { const h = hojeISO(); return iso === h ? 'hoje' : iso === addDias(h, 1) ? 'amanhã' : iso === addDias(h, -1) ? 'ontem' : ddmm(iso) + (iso.slice(0, 4) !== h.slice(0, 4) ? '/' + iso.slice(2, 4) : ''); };
const num = (v) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(Number(v) || 0);
/** "1.234,5" ou "42.5" → número (vazio → null) */
function lerNum(t) { t = String(t ?? '').trim(); if (!t) return null; if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const v = Number(t); return Number.isFinite(v) && v >= 0 ? v : null; }
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pc = () => window.matchMedia('(min-width: 1000px) and (pointer: fine)').matches; // toque usa sempre o desenho do celular, na tela toda
/** Quantas colunas cabem: 1 no celular, 2 no tablet em pé e no PC, 3 no tablet deitado e em monitor largo. */
const colunas = () => (pc() ? (innerWidth >= 1840 ? 3 : 2) : innerWidth >= 1100 ? 3 : innerWidth >= 700 ? 2 : 1);
/** Junta os blocos em colunas; vazio não ocupa coluna, e no celular fica um embaixo do outro. */
function emColunas(...cs) { const xs = cs.filter((c) => c && c.trim()); return colunas() === 1 || xs.length < 2 ? xs.join('') : `<div class="cols${xs.length > 2 ? ' tres' : ''}">${xs.map((c) => `<div>${c}</div>`).join('')}</div>`; }
/** Girou o tablet ou mudou a janela: redesenha só quando muda o número de colunas ou o tipo de tela. */
function aoMudarFormato(fn) { const f = () => `${pc()}${colunas()}`; let era = f(); window.addEventListener('resize', () => { const x = f(); if (x !== era) { era = x; fn(); } }); }

const IC = {
  ampliar: '<path d="M14 4.500h5.500V10M10 19.500H4.500V14M19.500 4.500L13.500 10.500M4.500 19.500l6-6"/>', encolher: '<path d="M19.500 10H14V4.500M4.500 14H10v5.500M14 10l6-6M10 14l-6 6"/>', menos: '<path d="M5 12h14"/>', mais: '<path d="M12 5v14M5 12h14"/>', fechar: '<path d="M6 6l12 12M18 6L6 18"/>', voltar: '<path d="M15 5l-7 7 7 7"/>', esq: '<path d="M15 6l-6 6 6 6"/>', dir: '<path d="M9 6l6 6-6 6"/>', ok: '<path d="M5 12l5 5 9-10"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', nota: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h3"/>', busca: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  quadros: '<rect x="3.5" y="4" width="4.5" height="16" rx="1.2"/><rect x="10" y="4" width="4.5" height="11" rx="1.2"/><rect x="16.5" y="4" width="4.5" height="7" rx="1.2"/>', ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', curriculo: '<path d="M6 3h9l4 4v14H6z"/><circle cx="12.5" cy="10" r="2"/><path d="M9 17c.5-2.300 2-3.300 3.500-3.300s3 1 3.500 3.300"/>', pasta: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>', lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', cima: '<path d="M6 15l6-6 6 6"/>', baixo: '<path d="M6 9l6 6 6-6"/>',
  halter: '<path d="M7 6v12M17 6v12M4 9v6M20 9v6M7 12h10"/>', corrida: '<circle cx="15" cy="4.5" r="1.8"/><path d="M6.5 10l4-3 4 2-2.5 5 3.5 2.5V21M12 14l-2 3.5H5.5M14.5 9l2 2.5h3"/>', gota: '<path d="M12 3.5c3.5 4 6 7 6 10.2a6 6 0 0 1-12 0C6 10.5 8.5 7.5 12 3.5z"/>',
  livro: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/>', estudo: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c3 2.5 8 2.5 11 0v-4.5M21.5 9.5V15"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7H6M14 6h2.5"/>', lua: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  coracao: '<path d="M12 20C6 15.5 3.5 12.5 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 3.5-2.5 6.5-8.5 11z"/>', remedio: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>', musica: '<circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/><path d="M9.5 17.5V6l10-2v11.5"/>',
  pessoa: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-4 3.500-6 7-6s6.200 2 7 6"/>', etiqueta: '<path d="M4 4h7.500l8.500 8.500-7.500 7.500L4 11.500z"/><circle cx="8.500" cy="8.500" r="1.300"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.500-4.500L3.500 8.500M3.500 4v4.500H8M4 13a8 8 0 0 0 14.500 4.500l2-2M20.500 20v-4.500H16"/>', tela: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M12 17v4"/>',
  apagar: '<path d="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4"/>',
  casa: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>', cafe: '<path d="M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M9 3v3M13 3v3"/>', alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', lapis: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>', idioma: '<path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

// ------------------------------------------------------------------ armazenamento no aparelho (um banco por módulo)
function criarBanco(nome, prefixo) {
  let dbp = null;
  const abrir = () => dbp || (dbp = new Promise((ok, erro) => {
    try { const r = indexedDB.open(nome, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); } catch (e) { erro(e); }
  }));
  const op = async (modo, fn) => { const db = await abrir(); return new Promise((ok, erro) => { const tx = db.transaction('kv', modo); const r = fn(tx.objectStore('kv')); tx.oncomplete = () => ok(r?.result); tx.onerror = () => erro(tx.error); tx.onabort = () => erro(tx.error); }); };
  return {
    async ler(k) { try { return await op('readonly', (s) => s.get(k)); } catch { try { const v = localStorage.getItem(prefixo + k); return v ? JSON.parse(v) : undefined; } catch { return undefined; } } },
    async gravar(k, v) { try { await op('readwrite', (s) => s.put(v, k)); } catch { try { localStorage.setItem(prefixo + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } },
  };
}

// ------------------------------------------------------------------ janelas, avisos e calendário
let acaoDesfazer = null;
function toast(msg, desfazer, rotulo = 'Desfazer', ver = null) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  acaoDesfazer = desfazer || null;
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span>${desfazer ? `<button data-a="desfazer">${rotulo}</button>` : ''}${ver ? `<button data-ver>${ver.rot || 'Ver'}</button>` : ''}`; if (ver) t.querySelector('[data-ver]').onclick = () => { t.remove(); ver(); };
  t._em = Date.now(); document.body.appendChild(t); setTimeout(() => t.remove(), ver?.rot ? 10000 : desfazer ? (rotulo === 'Refazer' ? 8000 : 5000) : 2800);
}
const pilha = []; let ignorarPop = 0; // janelas abertas (o botão voltar do celular fecha a de cima)
function abrirCamada(html, { titulo, aoFechar, larga } = {}) {
  document.querySelectorAll('.toast').forEach((t) => { if (Date.now() - t._em > 200) t.remove(); }); // aviso antigo não cobre a janela que abre; o que acabou de sair fala dela
  const el = document.createElement('div'); el.className = 'veu';
  el.innerHTML = `<div class="folha${larga ? ' larga' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="fcab"><h2>${esc(titulo)}</h2><button class="ib" data-a="fechar" aria-label="Fechar">${ic('fechar')}</button></div><div class="fcorpo">${html}</div></div>`;
  let noFundo = false; // só fecha se o clique começou e terminou no fundo
  el.addEventListener('pointerdown', (e) => { noFundo = e.target === el; });
  el.addEventListener('click', (e) => { if (e.target === el && noFundo) fecharCamada(); noFundo = false; });
  el._aoFechar = aoFechar; el.style.zIndex = String(60 + pilha.length * 2);
  document.body.appendChild(el); pilha.push(el);
  if (!history.state || !history.state.camada) history.pushState({ camada: true }, '');
  return el;
}
function fecharCamada(viaHistorico) {
  fecharPop(); const el = pilha.pop(); if (!el) return;
  const f = el._aoFechar; el._aoFechar = null; if (f) f(); el.remove();
  if (!viaHistorico) setTimeout(() => { if (!pilha.length && !ignorarPop && history.state && history.state.camada) { ignorarPop++; history.back(); } }, 0);
}
function confirmar(titulo, msg, sim) {
  return new Promise((ok) => {
    let r = false;
    const el = abrirCamada(`<p class="txt">${esc(msg)}</p><div class="pe"><button class="btn pri largo" data-sim>${esc(sim)}</button></div>`, { titulo, aoFechar: () => ok(r) });
    el.querySelector('[data-sim]').onclick = () => { r = true; fecharCamada(); };
  });
}
let popAberto = null;
function fecharPop() { if (popAberto) { popAberto.remove(); popAberto = null; } }
document.addEventListener('pointerdown', (e) => { if (popAberto && !popAberto.contains(e.target)) fecharPop(); }, true);
window.addEventListener('resize', () => { if (popAberto && pc()) fecharPop(); });
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (popAberto) fecharPop(); else if (pilha.length) fecharCamada(); });
function abrirCalendario(ancora, valor, escolher, max) {
  fecharPop(); const hoje = hojeISO(); let ym = (valor || hoje).slice(0, 7);
  const el = document.createElement('div'); el.className = 'pop cal'; document.body.appendChild(el); popAberto = el;
  const desenhar = () => {
    const [y, m] = ym.split('-').map(Number); const ini = addDias(`${ym}-01`, -diaSemana(`${ym}-01`));
    const n = Math.ceil((diaSemana(`${ym}-01`) + new Date(y, m, 0).getDate()) / 7) * 7;
    el.innerHTML = `<div class="cal-topo"><button class="ib" data-m="-1" aria-label="Mês anterior">${ic('esq')}</button><b>${MESES_LONGOS[m - 1]} de ${y}</b><button class="ib" data-m="1" aria-label="Próximo mês">${ic('dir')}</button></div>
      <div class="cal-grade">${SEMANA.map((d) => `<span class="cal-sem">${d[0].toUpperCase()}</span>`).join('')}${Array.from({ length: n }, (_, i) => { const d = addDias(ini, i); return `<button class="cal-dia${d.slice(0, 7) !== ym ? ' fora' : ''}${d === hoje ? ' hoje' : ''}${d === valor ? ' sel' : ''}" data-d="${d}"${max && d > max ? ' disabled' : ''}>${+d.slice(8)}</button>`; }).join('')}</div>`;
    el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { ym = isoDe(new Date(y, m - 1 + Number(b.dataset.m), 1)).slice(0, 7); desenhar(); }; });
    el.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { fecharPop(); escolher(b.dataset.d); }; });
  };
  desenhar();
  const r = ancora.getBoundingClientRect(); let top = r.bottom + 6; if (top + el.offsetHeight > innerHeight - 8) top = Math.max(8, r.top - el.offsetHeight - 6);
  Object.assign(el.style, { top: `${top}px`, left: `${Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8))}px` });
}

// ------------------------------------------------------------------ OneDrive: usa o mesmo login do Finanças (guardado no banco "financas", chave "onedrive")
const BancoLogin = criarBanco('financas', 'fin:');
const Nuvem = {
  cfg: null, arquivo: 'dados', GRAPH: 'https://graph.microsoft.com/v1.0', ESCOPOS: 'Files.ReadWrite offline_access openid profile User.Read',
  async carregar() { const c = await BancoLogin.ler('onedrive'); const p = typeof ONEDRIVE_PADRAO !== 'undefined' ? ONEDRIVE_PADRAO : null; this.cfg = c && c.clientId ? c : p ? { ...(c || {}), ...p } : c || null; return this.cfg; },
  configurado() { return !!(this.cfg && this.cfg.clientId) && /^https?:$/.test(location.protocol); },
  ativo() { return this.configurado() && !!this.cfg.refresh; },
  pasta() { return (this.cfg.caminho || '').split('/').slice(0, -1).join('/'); },
  enc(p) { return p.split('/').filter(Boolean).map(encodeURIComponent).join('/'); },
  url() { return `/me/drive/root:/${this.enc(this.pasta() + '/' + this.arquivo + '.json')}`; },
  login() { return `https://login.microsoftonline.com/${this.cfg.autoridade || 'consumers'}/oauth2/v2.0`; },
  /** O retorno cadastrado na Microsoft é a raiz do hub: ela troca o código pelos tokens (trocarCodigo) e devolve para o módulo que pediu. */
  async entrar(silencioso) {
    const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const verifier = b64(crypto.getRandomValues(new Uint8Array(48))); const state = b64(crypto.getRandomValues(new Uint8Array(12)));
    const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    sessionStorage.setItem('od:pkce', JSON.stringify({ verifier, state, volta: '#saldos', silencioso: !!silencioso }));
    sessionStorage.setItem('hub:volta', location.pathname + location.hash);
    window.entrarEm(`${this.login()}/authorize?${new URLSearchParams({ client_id: this.cfg.clientId, response_type: 'code', redirect_uri: this.raiz(), scope: this.ESCOPOS,
      code_challenge: challenge, code_challenge_method: 'S256', state, response_mode: 'query', ...(silencioso ? { prompt: 'none' } : {}) })}`);
  },
  raiz() { return new URL(HUB_RAIZ, location.href.split(/[?#]/)[0]).href; },
  async trocarCodigo(code, verifier) {
    const r = await fetch(`${this.login()}/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: this.cfg.clientId, scope: this.ESCOPOS, grant_type: 'authorization_code', code, redirect_uri: this.raiz(), code_verifier: verifier }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error_description || j.error || `erro ${r.status}`);
    this.cfg = { ...this.cfg, access: j.access_token, refresh: j.refresh_token, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000 }; delete this.cfg.saiu; await BancoLogin.gravar('onedrive', this.cfg);
  },
  /** Sai da conta neste aparelho. "saiu" impede a entrada automática até a pessoa entrar de novo. */
  async sair() { const { clientId, caminho, autoridade } = this.cfg; this.cfg = { clientId, caminho, autoridade, saiu: true }; await BancoLogin.gravar('onedrive', this.cfg); },
  async acesso() {
    await this.carregar(); const c = this.cfg; // relê: o Finanças pode ter renovado o login em outra aba
    if (c.access && Date.now() < c.expira) return c.access;
    if (!c.refresh) throw Object.assign(new Error('entrar'), { codigo: 'entrar' });
    const r = await fetch(`${this.login()}/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.clientId, scope: this.ESCOPOS, grant_type: 'refresh_token', refresh_token: c.refresh }) });
    const j = await r.json().catch(() => ({})); const atual = (await BancoLogin.ler('onedrive')) || c;
    if (!r.ok) {
      if (['invalid_grant', 'interaction_required'].includes(j.error)) { if (atual.refresh === c.refresh) { this.cfg = { ...atual, refresh: null, access: null }; await BancoLogin.gravar('onedrive', this.cfg); } throw Object.assign(new Error('entrar'), { codigo: 'entrar' }); }
      throw new Error(j.error_description || `erro ${r.status}`);
    }
    this.cfg = { ...atual, access: j.access_token, refresh: j.refresh_token || c.refresh, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000 };
    await BancoLogin.gravar('onedrive', this.cfg); return this.cfg.access;
  },
  async pedir(caminho, op = {}) { return fetch(this.GRAPH + caminho, { ...op, headers: { Authorization: 'Bearer ' + (await this.acesso()), ...(op.headers || {}) } }); },
  local(p) { const e = this.enc(p); return e ? `/me/drive/root:/${e}` : '/me/drive/root'; },
  /** Texto de um arquivo pelo caminho (null se não existe). */
  async lerTexto(p) {
    const r = await this.pedir(this.local(p)); if (r.status === 404) return null; if (!r.ok) throw new Error(`OneDrive respondeu ${r.status}`);
    const m = await r.json(); const c = m['@microsoft.graph.downloadUrl'] ? await fetch(m['@microsoft.graph.downloadUrl'], { cache: 'no-store' }) : await this.pedir(this.local(p) + ':/content');
    if (!c.ok) throw new Error(`OneDrive respondeu ${c.status}`); return { texto: await c.text(), eTag: m.eTag };
  },
  async ler() { const r = await this.lerTexto(this.pasta() + '/' + this.arquivo + '.json'); return r ? { dados: r.texto.trim() ? JSON.parse(r.texto) : null, eTag: r.eTag } : { dados: null, eTag: null }; },
  // ---- pasta dos dados. A pasta antiga fica com um aviso (hub-pasta.json) e os outros aparelhos mudam sozinhos ao abrir.
  async guardarPasta(p) { const c = (await BancoLogin.ler('onedrive')) || this.cfg; this.cfg = { ...c, caminho: (p ? p + '/' : '') + (c.caminho || 'financas.json').split('/').pop() }; await BancoLogin.gravar('onedrive', this.cfg); },
  async seguirPasta() {
    let mudou = false;
    for (let i = 0; i < 5; i++) {
      const r = await this.lerTexto(this.pasta() + '/hub-pasta.json'); if (!r) break;
      let a; try { a = JSON.parse(r.texto); } catch { break; }
      if (a.app !== 'hub' || typeof a.pasta !== 'string' || a.pasta === this.pasta() || a.pasta.split('/').includes('..')) break;
      await this.guardarPasta(a.pasta); mudou = true;
    }
    return mudou;
  },
  async pastas(p) {
    const base = this.local(p); let u = `${base}${base.endsWith('root') ? '' : ':'}/children?$select=id,name,folder&$top=200`; const out = [];
    while (u) { const r = await this.pedir(u); if (!r.ok) throw new Error(r.status === 404 ? 'essa pasta não existe mais' : `OneDrive respondeu ${r.status}`); const j = await r.json(); out.push(...(j.value || [])); u = j['@odata.nextLink'] ? j['@odata.nextLink'].replace(this.GRAPH, '') : null; }
    return { pastas: out.filter((x) => x.folder).map((x) => x.name).sort((a, b) => a.localeCompare(b, 'pt-BR')), arquivos: out.filter((x) => !x.folder).map((x) => x.name) };
  },
  async criarPasta(p, nome) {
    const base = this.local(p); const r = await this.pedir(`${base}${base.endsWith('root') ? '' : ':'}/children`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nome, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }) });
    if (r.status === 409) throw new Error('já existe uma pasta com esse nome'); if (!r.ok) throw new Error(r.status === 400 ? 'esse nome não é aceito pelo OneDrive' : `OneDrive respondeu ${r.status}`);
  },
  /** O que já existe no destino: [{nome, ok}] (ok = é mesmo um arquivo deste hub). */
  async conferirDestino(p) {
    const out = [];
    for (const [nome, app] of [[(this.cfg.caminho || 'financas.json').split('/').pop(), 'financas'], ['notas.json', 'notas']]) {
      const r = await this.lerTexto(p + '/' + nome); if (!r) continue; let d = null; try { d = JSON.parse(r.texto); } catch { /* não é nosso */ }
      out.push({ nome, ok: !!d && d.app === app && Array.isArray(app === 'financas' ? d.lancamentos : d.itens) });
    }
    return out;
  },
  /** Copia os dados para a pasta nova, avisa os outros aparelhos e passa a usar a pasta nova. Nada é apagado da antiga. */
  async mudarPasta(p) {
    const antiga = this.pasta(); const put = async (cam, corpo, novo) => { const r = await this.pedir(`${this.local(cam)}:/content${novo ? '?@microsoft.graph.conflictBehavior=fail' : ''}`, { method: 'PUT', body: corpo, headers: { 'Content-Type': 'application/json' } }); if (!r.ok && !(novo && r.status === 409)) throw new Error(`OneDrive respondeu ${r.status}`); };
    for (const nome of [(this.cfg.caminho || 'financas.json').split('/').pop(), 'notas.json', 'hub-config.json', 'hub-conversas.json']) { const r = await this.lerTexto(antiga + '/' + nome); if (r && r.texto.trim() && !(await this.lerTexto(p + '/' + nome))) await put(p + '/' + nome, r.texto, true); }
    const av = await this.pedir(this.local(p + '/hub-pasta.json')); if (av.ok) { const x = await this.pedir(this.local(p + '/hub-pasta.json'), { method: 'DELETE' }); if (!x.ok) throw new Error(`OneDrive respondeu ${x.status}`); } // voltou para uma pasta antiga
    await put(antiga + '/hub-pasta.json', JSON.stringify({ app: 'hub', pasta: p, quando: agoraISO() }));
    await this.guardarPasta(p);
  },
  /** Só grava se ninguém gravou antes (eTag); arquivo novo só é criado se ainda não existir. */
  async gravar(E, eTag) {
    const r = await this.pedir(this.url() + ':/content' + (eTag ? '' : '?@microsoft.graph.conflictBehavior=fail'), { method: 'PUT', body: JSON.stringify(E), headers: { 'Content-Type': 'application/json', ...(eTag ? { 'If-Match': eTag } : {}) } });
    if (r.status === 412 || r.status === 409) return 'conflito'; if (!r.ok) throw new Error(`OneDrive respondeu ${r.status}`); return (await r.json()).eTag;
  },
  async backup(E) {
    const base = `/me/drive/root:/${this.enc(this.pasta() + '/backups')}`; const r = await this.pedir(`${base}/${this.arquivo}-${hojeISO()}.json:/content`, { method: 'PUT', body: JSON.stringify(E), headers: { 'Content-Type': 'application/json' } });
    if (!r.ok) return false;
    const l = await (await this.pedir(`${base}:/children?$select=id,name&$top=200`)).json(); const re = new RegExp(`^${this.arquivo}-\\d{4}-\\d{2}-\\d{2}\\.json$`);
    for (const v of (l.value || []).filter((x) => re.test(x.name)).sort((a, b) => b.name.localeCompare(a.name)).slice(14)) await this.pedir(`/me/drive/items/${v.id}`, { method: 'DELETE' });
    return true;
  },
};
async function sairDaConta() {
  if (!(await confirmar('Sair da conta', 'Finanças e Notas param de sincronizar neste aparelho. Os dados continuam aqui e no seu OneDrive.', 'Sair'))) return false;
  await Nuvem.sair(); await BancoLogin.gravar('perfil', null); toast('Você saiu da conta'); return true;
}
