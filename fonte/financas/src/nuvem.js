// =====================================================================================
//  OneDrive automático (Microsoft Graph, sem servidor)
//  Login com PKCE direto do navegador; o app lê e grava o financas.json na sua conta.
//  Gravação com If-Match (eTag): se outro aparelho gravou antes, relê, junta e grava de novo.
//  Backup diário em <pasta>/backups (mantém os 14 mais recentes).
// =====================================================================================
const Nuvem = {
  cfg: null, // { clientId, caminho, autoridade, refresh, access, expira, eTag, usuario, ultimoBackup }
  ESCOPOS: 'Files.ReadWrite offline_access openid profile User.Read',
  GRAPH: 'https://graph.microsoft.com/v1.0',
  async carregar() {
    this.cfg = (await Banco.ler('onedrive')) || null;
    // ID do aplicativo já embutido no app publicado: só falta entrar
    const pad = typeof ONEDRIVE_PADRAO !== 'undefined' ? ONEDRIVE_PADRAO : null;
    if (pad && pad.clientId && !this.cfg?.clientId) this.cfg = { ...(this.cfg || {}), ...pad };
    return this.cfg;
  },
  async gravarCfg() { await Banco.gravar('onedrive', this.cfg); },
  ativo() { return !!(this.cfg && this.cfg.clientId && this.cfg.refresh); },
  configurado() { return !!(this.cfg && this.cfg.clientId); },
  redirect() { return new URL('../', location.origin + location.pathname).href; }, // a raiz do hub: é o endereço cadastrado na Microsoft; ela troca o código pelos tokens e devolve para cá
  podeUsar() { return location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'; },
  urlLogin(autoridade) { return `https://login.microsoftonline.com/${autoridade || 'consumers'}/oauth2/v2.0`; },
  b64url(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  async entrar({ silencioso } = {}) {
    const verifier = this.b64url(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = this.b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const state = this.b64url(crypto.getRandomValues(new Uint8Array(12)));
    try { sessionStorage.setItem('od:pkce', JSON.stringify({ verifier, state, volta: location.hash || '#saldos', silencioso: !!silencioso })); sessionStorage.setItem('hub:volta', location.pathname + location.hash); } catch { /* */ }
    const p = new URLSearchParams({ client_id: this.cfg.clientId, response_type: 'code', redirect_uri: this.redirect(), scope: this.ESCOPOS,
      code_challenge: challenge, code_challenge_method: 'S256', state, response_mode: 'query', ...(silencioso ? { prompt: 'none' } : {}) });
    window.entrarEm(`${this.urlLogin(this.cfg.autoridade)}/authorize?${p}`);
  },
  /** Volta do login: troca o código pelos tokens. Devolve true se tratou a URL. */
  async retornoLogin() {
    const q = new URLSearchParams(location.search);
    if (!q.has('code') && !q.has('error')) return false;
    let pk = null; try { pk = JSON.parse(sessionStorage.getItem('od:pkce') || 'null'); sessionStorage.removeItem('od:pkce'); } catch { /* */ }
    const limpar = () => history.replaceState(history.state, '', location.pathname + (pk?.volta || '#saldos'));
    if (q.has('error')) { limpar(); if (!pk?.silencioso) toast('OneDrive: ' + (q.get('error_description') || q.get('error')).slice(0, 140)); A.sinc.estado = 'entrar'; return true; }
    if (!pk || pk.state !== q.get('state') || !this.cfg?.clientId) { limpar(); return true; }
    try {
      const t = await this.token({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: this.redirect(), code_verifier: pk.verifier });
      Object.assign(this.cfg, t); await this.gravarCfg();
      try { const me = await this.graph('/me?$select=displayName,userPrincipalName'); this.cfg.usuario = me.userPrincipalName || me.displayName; await this.gravarCfg(); } catch { /* opcional */ }
      if (!pk.silencioso) toast('OneDrive conectado');
    } catch (e) { toast('Não consegui entrar no OneDrive: ' + e.message); }
    limpar(); return true;
  },
  async token(params) {
    const r = await fetch(`${this.urlLogin(this.cfg.autoridade)}/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: this.cfg.clientId, scope: this.ESCOPOS, ...params }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error_description || j.error || `erro ${r.status}`); e.codigo = j.error; throw e; }
    return { access: j.access_token, refresh: j.refresh_token || this.cfg.refresh, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000 };
  },
  async acesso() {
    if (this.cfg.access && Date.now() < this.cfg.expira) return this.cfg.access;
    if (!this.cfg.refresh) throw Object.assign(new Error('precisa entrar'), { codigo: 'entrar' });
    try { Object.assign(this.cfg, await this.token({ grant_type: 'refresh_token', refresh_token: this.cfg.refresh })); await this.gravarCfg(); return this.cfg.access; }
    catch (e) { if (['invalid_grant', 'interaction_required'].includes(e.codigo)) { this.cfg.refresh = null; this.cfg.access = null; await this.gravarCfg(); throw Object.assign(new Error('precisa entrar de novo'), { codigo: 'entrar' }); } throw e; }
  },
  async graph(caminho, { metodo = 'GET', corpo, cabecalhos = {}, bruto } = {}) {
    const r = await fetch(this.GRAPH + caminho, { method: metodo, headers: { Authorization: 'Bearer ' + (await this.acesso()), ...cabecalhos }, body: corpo });
    if (bruto) return r;
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.error?.message || `Graph ${r.status}`), { status: r.status }); }
    return r.status === 204 ? null : r.json();
  },
  enc(p) { return p.split('/').filter(Boolean).map(encodeURIComponent).join('/'); },
  async ler() {
    const c = this.enc(this.cfg.caminho);
    const meta = await this.graph(`/me/drive/root:/${c}`, { bruto: true });
    if (meta.status === 404) return { dados: null, eTag: null };
    if (!meta.ok) throw Object.assign(new Error(`Graph ${meta.status}`), { status: meta.status });
    const m = await meta.json();
    // baixa pelo link pré-autorizado (sem cabeçalho de login, sem cache)
    const r = m['@microsoft.graph.downloadUrl'] ? await fetch(m['@microsoft.graph.downloadUrl'], { cache: 'no-store' }) : await this.graph(`/me/drive/root:/${c}:/content`, { bruto: true });
    if (!r.ok) throw new Error(`Graph ${r.status}`);
    const txt = await r.text();
    return { dados: txt.trim() ? JSON.parse(txt) : null, eTag: m.eTag };
  },
  /** Grava; com eTag, só se ninguém gravou antes (senão devolve 'conflito'). */
  async gravar(E, eTag) {
    const r = await this.graph(`/me/drive/root:/${this.enc(this.cfg.caminho)}:/content`, { metodo: 'PUT', corpo: JSON.stringify(E), bruto: true,
      cabecalhos: { 'Content-Type': 'application/json', ...(eTag ? { 'If-Match': eTag } : {}) } });
    if (r.status === 412) return 'conflito';
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error?.message || `Graph ${r.status}`); }
    const j = await r.json(); return j.eTag;
  },
  async backupDiario(E) {
    const dia = hojeISO();
    if (this.cfg.ultimoBackup === dia) return;
    const pasta = this.cfg.caminho.split('/').slice(0, -1).join('/');
    const base = `${pasta ? pasta + '/' : ''}backups`;
    await this.graph(`/me/drive/root:/${this.enc(base)}/financas-${dia}.json:/content`, { metodo: 'PUT', corpo: JSON.stringify(E), cabecalhos: { 'Content-Type': 'application/json' } });
    this.cfg.ultimoBackup = dia; await this.gravarCfg();
    try {
      const l = await this.graph(`/me/drive/root:/${this.enc(base)}:/children?$select=id,name&$top=200`);
      const velhos = (l.value || []).filter((x) => /^financas-\d{4}-\d{2}-\d{2}\.json$/.test(x.name)).sort((a, b) => b.name.localeCompare(a.name)).slice(14);
      for (const v of velhos) await this.graph(`/me/drive/items/${v.id}`, { metodo: 'DELETE' });
    } catch { /* limpeza é opcional */ }
  },
  async sair() { this.cfg = this.cfg ? { clientId: this.cfg.clientId, caminho: this.cfg.caminho, autoridade: this.cfg.autoridade, saiu: true } : null; await this.gravarCfg(); },
};

/** Sincroniza com o OneDrive: lê, junta, grava (com proteção de eTag) e faz o backup do dia. */
async function sincronizarNuvem(interativo) {
  if (A.previa) return; // prévia da IA na tela: o estado mostrado não é o gravado
  if (!Nuvem.ativo()) { if (Nuvem.configurado()) { A.sinc.estado = 'entrar'; desenharSinc(); } return; }
  if (A.sincEmCurso) { A.sincDeNovo = true; return; }
  A.sincEmCurso = true;
  try {
    A.sinc.estado = 'trab'; desenharSinc();
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      const { dados, eTag } = await Nuvem.ler();
      const desde = A.sinc.ultimo ? A.sinc.ultimo.toISOString() : null;
      const conf = dados ? conflitos(A.E, normalizar(dados), desde) : [];
      const assinAntes = assinatura(A.E);
      const junto = dados ? juntar(A.E, dados) : normalizar(A.E);
      const mudouLocal = assinatura(junto) !== assinAntes;
      const precisaGravar = !dados || assinatura(normalizar(dados)) !== assinatura(junto);
      if (mudouLocal) { A.E = junto; materializar(A.E, A.hoje); recalcular(); await gravarLocal(); }
      let novoTag = eTag;
      if (precisaGravar) {
        A.E.dispositivo = navigator.userAgent.slice(0, 60);
        novoTag = await Nuvem.gravar(A.E, eTag);
        if (novoTag === 'conflito') continue; // outro aparelho gravou no meio: relê e junta de novo
      }
      Nuvem.cfg.eTag = novoTag; await Nuvem.gravarCfg();
      A.sinc = { ...A.sinc, estado: 'ok', ultimo: new Date(), pendente: false, msg: '' };
      await Banco.gravar('ultimaSinc', A.sinc.ultimo.toISOString());
      if (conf.length) registrarConflitos(conf);
      if (mudouLocal) { render(); toast(conf.length ? `Dados atualizados do OneDrive · ${conf.length} conflito(s) resolvido(s)` : 'Dados atualizados do OneDrive'); }
      Nuvem.backupDiario(A.E).catch(() => {});
      break;
    }
  } catch (e) {
    if (e.codigo === 'entrar') { A.sinc.estado = 'entrar'; A.sinc.msg = 'Entre no OneDrive para sincronizar'; }
    else if (!navigator.onLine) { A.sinc.estado = 'offline'; A.sinc.msg = 'Sem internet: as alterações ficam guardadas e sobem quando voltar'; }
    else { A.sinc.estado = 'erro'; A.sinc.msg = 'OneDrive: ' + e.message; }
  } finally {
    A.sincEmCurso = false;
    desenharSinc();
    if (A.sincDeNovo) { A.sincDeNovo = false; setTimeout(() => sincronizarNuvem(false), 300); }
  }
}
