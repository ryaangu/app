// =====================================================================================
//  Casa do hub (a raiz do endereço): perfil do OneDrive, entrada nos módulos e login de todos eles.
//  O retorno do login cadastrado na Microsoft é esta página: ela troca o código pelos tokens e devolve para o módulo que pediu.
// =====================================================================================
// primeira tela escolhida nas Configurações: só ao abrir o app, nunca ao voltar para o Início
const primeira = Ajustes.ler().abrir; let abriu = true; try { abriu = !!sessionStorage.getItem('hub:abriu'); sessionStorage.setItem('hub:abriu', '1'); } catch { /* */ }
let saindo = false; const levar = (u) => { saindo = true; location.replace(u); };
if (primeira && !abriu && !location.search && location.hash.length < 2) levar(primeira + '/');
if (location.hash.length > 1 && !location.search) levar('financas/' + location.hash); // endereços antigos do Finanças (atalhos, favoritos)
const H = { perfil: null, hoje: null, entrando: false };
const iniciais = (n) => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
const saudacao = () => { const h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };

function render() {
  const p = H.perfil; const on = Nuvem.ativo(); const demo = window.HUB_DEMO; const nome = p?.nome || (on && Nuvem.cfg.usuario) || '';
  const foto = `<span class="foto">${p?.foto ? `<img src="${esc(p.foto)}" alt="">` : (on || demo) && iniciais(nome) ? esc(iniciais(nome)) : ic('pessoa')}</span>`;
  document.getElementById('casa').innerHTML = `<header class="perfil">${foto}<div class="quem"><h1>${saudacao()}${(on || demo) && p?.nome ? `, ${esc(p.nome.split(' ')[0])}` : ''}</h1><p>${demo ? 'Usuário de exemplo' : H.entrando ? 'Entrando no OneDrive…' : on ? esc(Nuvem.cfg.usuario || 'OneDrive conectado') : Nuvem.configurado() ? 'Entre para sincronizar seus aparelhos' : 'Dados só neste aparelho'}</p></div>
    ${demo ? '<button class="btn" data-a="demo-sair">Sair</button>' : H.entrando ? '' : on ? '<button class="btn" data-a="sair">Sair</button>' : Nuvem.configurado() ? '<button class="btn pri" data-a="entrar">Entrar</button>' : ''}</header>
    <nav class="mods" aria-label="Módulos">${MODULOS.map((m) => `<a class="mod" href="${m.c}">${m.ic}<span><b>${m.n}</b><small>${m.i === 'notas' && H.hoje ? `${H.hoje} ${H.hoje === 1 ? 'cartão' : 'cartões'} para hoje` : m.sub}</small></span>${ic('dir')}</a>`).join('')}</nav>${demo ? '' : `<button class="ver-demo" data-a="demo">${ic('pessoa')}<span><b>Usuário de exemplo</b><small>Veja o hub cheio, com dados inventados. Os seus não mudam</small></span>${ic('dir')}</button>`}`;
}
/** Volta do login. Devolve true se a página vai sair daqui. */
async function retorno() {
  const q = new URLSearchParams(location.search); if (!q.has('code') && !q.has('error')) return false;
  let pk = null; let volta = null; const base = new URL('./', location.href.split(/[?#]/)[0]).pathname;
  try { pk = JSON.parse(sessionStorage.getItem('od:pkce') || 'null'); volta = sessionStorage.getItem('hub:volta'); sessionStorage.removeItem('od:pkce'); sessionStorage.removeItem('hub:volta'); } catch { /* */ }
  history.replaceState(null, '', location.pathname);
  const ok = pk && pk.state === q.get('state'); let falhou = false;
  if (ok && q.has('code')) {
    H.entrando = true; render();
    try { await Nuvem.trocarCodigo(q.get('code'), pk.verifier); await verPerfil(); await Ajustes.sincronizar(true); } catch (e) { falhou = true; toast('Não consegui entrar no OneDrive: ' + e.message); }
    H.entrando = false;
  } else if (!pk?.silencioso) { falhou = true; toast('Não consegui entrar no OneDrive' + (q.get('error_description') ? ': ' + q.get('error_description').slice(0, 140) : '')); }
  if (!falhou && volta && volta.startsWith(base) && volta !== base) { location.replace(volta); return true; }
  return false;
}
/** Nome e foto da conta. A foto é opcional: sem ela, ficam as iniciais. */
async function verPerfil() {
  const r = await Nuvem.pedir('/me?$select=displayName,userPrincipalName'); if (!r.ok) return; const me = await r.json();
  let foto = null;
  try { const f = await Nuvem.pedir('/me/photo/$value'); if (f.ok) { const b = await f.blob(); if (b.type.startsWith('image/')) foto = await new Promise((ok, erro) => { const l = new FileReader(); l.onload = () => ok(l.result); l.onerror = erro; l.readAsDataURL(b); }); } } catch { /* sem foto */ }
  H.perfil = { nome: me.displayName || '', conta: me.userPrincipalName || '', foto, quando: Date.now() }; await BancoLogin.gravar('perfil', H.perfil);
  if (Nuvem.cfg.usuario !== (H.perfil.conta || H.perfil.nome)) { Nuvem.cfg = { ...((await BancoLogin.ler('onedrive')) || Nuvem.cfg), usuario: H.perfil.conta || H.perfil.nome }; await BancoLogin.gravar('onedrive', Nuvem.cfg); }
}
async function sair() {
  if (await sairDaConta()) { H.perfil = null; render(); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  ({ entrar: () => Nuvem.entrar(false), sair, fechar: () => fecharCamada(), demo: () => Demo.entrar(Nuvem.raiz(), financasExemplo()), 'demo-sair': () => Demo.sair(Nuvem.raiz()) })[b.dataset.a]?.();
});
document.addEventListener('contextmenu', (e) => {
  e.preventDefault(); if (e.target.closest('.veu, .toast')) return;
  menuHub([...MODULOS.map((m) => [`Abrir ${m.n}`, IC.dir, () => irModulo(m.c)]), null, ...(Nuvem.ativo() ? [['Sair da conta', IC.voltar, sair]] : Nuvem.configurado() ? [['Entrar no OneDrive', IC.pessoa, () => Nuvem.entrar(false)]] : [])], e.clientX, e.clientY);
});
window.addEventListener('popstate', () => { if (ignorarPop) { ignorarPop--; return; } if (pilha.length) fecharCamada(true); });
window.addEventListener('pageshow', (e) => { if (e.persisted) iniciar(); }); // voltou de um módulo: atualiza os números

async function iniciar() {
  if (saindo) return;
  await Nuvem.carregar(); H.perfil = (await BancoLogin.ler('perfil')) || null;
  const n = await criarBanco('notas', 'notas:').ler('estado'); const h = hojeISO(); H.hoje = (n?.itens || []).filter((t) => t.d && !t.ok && t.d <= h).length;
  render();
  if (await retorno()) return; render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!navigator.onLine || !Nuvem.configurado()) return;
  try {
    if (Nuvem.ativo()) { await Nuvem.acesso(); if (!H.perfil || Date.now() - H.perfil.quando > 864e5) { await verPerfil(); render(); } return; }
  } catch (e) { if (e.codigo !== 'entrar') return; render(); }
  // o login da Microsoft vence de tempos em tempos: tenta renovar aqui, uma vez, antes de abrir um módulo
  if (!Nuvem.cfg.saiu && !sessionStorage.getItem('od:tentou')) { sessionStorage.setItem('od:tentou', '1'); Nuvem.entrar(true); }
}
iniciar();
