// =====================================================================================
//  Configurações do hub: o que vale para todos os módulos
// =====================================================================================
const C = { perfil: null, procurando: false };
const opcoes = (rot, k, ops, semTitulo) => { const v = Ajustes.ler()[k]; return `<div class="linha" role="group" aria-label="${rot}">${semTitulo ? '' : `<span class="rot">${rot}</span>`}<div class="chips">${ops.map(([x, r, antes = '']) => `<button class="chip${v === x ? ' on' : ''}" aria-pressed="${v === x}" data-a="mudar" data-k="${k}" data-v="${x}">${antes}${r}</button>`).join('')}</div></div>`; };
/** A última opção de destaque abre a paleta: qualquer cor, com o tom acertado para cada tema. */
const corLivre = () => { const c = Ajustes.ler().cor; const minha = c[0] === '#'; return [minha ? c : 'livre', minha ? `Sua cor` : 'Outra cor', minha ? `<i class="cor" style="--amostra:${c}"></i>` : '<i class="cor cor-todas"></i>']; };
const amostraCor = (h) => { const [c, e] = Ajustes.tons(h); const lado = (n, cor, sup, txt, sobre) => `<div class="cr-t" style="background:${sup};color:${txt}"><small>${n}</small><b style="background:${cor};color:${sobre}">Botão</b><em style="color:${cor}">Texto em destaque</em></div>`; return lado('No claro', c, '#FFFFFF', '#18202C', '#FFFFFF') + lado('No escuro', e, '#161D26', '#E5EAF1', '#0E131A'); };
const ir = (href, icone, t, sub) => `<a class="item sozinho" href="${href}">${icone}<span class="tx"><b>${t}</b><small>${esc(sub)}</small></span>${ic('dir')}</a>`;
function render() {
  const on = Nuvem.ativo(); const p = C.perfil; const pasta = Nuvem.cfg ? Nuvem.pasta() : '';
  const tela = `<h2 class="sec">Aparência</h2><div class="lista">
      ${opcoes('Estilo', 'estilo', [['sobrio', 'Sóbrio'], ['classico', 'Clássico']])}
      ${opcoes('Tema', 'tema', [['auto', 'Automático', ic('tela')], ['claro', 'Claro', ic('sol')], ['escuro', 'Escuro', ic('lua')]])}
      ${opcoes('Cor de destaque', 'cor', [...CORES_HUB.map(([k, n]) => [k, n, `<i class="cor" data-amostra="${k}"></i>`]), corLivre()])}</div>
    ${window.NA_CASCA && parent.innerWidth >= 1000 && matchMedia('(pointer: fine)').matches ? `<h2 class="sec">Abas no PC</h2><div class="lista">${opcoes('Abas no PC', 'abas', [['alto', 'No alto'], ['lado', 'Na lateral']], true)}</div>` : ''}
    <h2 class="sec">Ao abrir o Hub, ir para</h2><div class="lista">${opcoes('Primeira tela', 'abrir', [['', 'Início'], ...MODULOS.filter((m) => m.i !== 'config').map((m) => [m.i, m.n])], true)}</div>${secaoGosto()}`;
  const conta = `<h2 class="sec">Conta e dados</h2><div class="lista">
      <div class="item sozinho"><span class="bol">${ic('pessoa')}</span><span class="tx"><b>${on ? esc(p?.nome || 'OneDrive conectado') : window.HUB_DEMO ? 'Bia, usuário de exemplo' : 'Sem conta neste aparelho'}</b><small>${on ? esc(Nuvem.cfg.usuario || '') : window.HUB_DEMO ? 'Sem OneDrive: nada sai deste aparelho' : 'Entre para sincronizar seus aparelhos'}</small></span>${on ? '<button class="btn" data-a="sair">Sair</button>' : Nuvem.configurado() ? '<button class="btn pri" data-a="entrar">Entrar</button>' : ''}</div>
      ${on ? `<button class="item sozinho" data-a="pasta"><span class="bol">${ic('pasta')}</span><span class="tx"><b>Pasta dos dados</b><small>${esc(nomePasta(pasta))}</small></span>${ic('dir')}</button>` : ''}<button class="item sozinho" data-a="backups"><span class="bol">${ic('sync')}</span><span class="tx"><b>Backups</b><small>Recuperar o que foi excluído ou voltar a um dia</small></span>${ic('dir')}</button></div>
    ${telaTrava()}<h2 class="sec" id="ia">Inteligência artificial</h2><div class="lista"><button class="item sozinho" data-a="ia"><span class="bol">${ICO_IA}</span><span class="tx"><b>Gemini, da Google</b><small>${IA.cfg.chave ? `Ligado. Vê ${[IA.cfg.notas && 'Notas', IA.cfg.financas && 'Finanças'].filter(Boolean).join(' e ') || 'nada ainda'}` : 'Desligado. Precisa da sua chave'}</small></span>${ic('dir')}</button></div>
    <h2 class="sec">Só de um módulo</h2><div class="lista">${ir('../financas/#config', MODULOS.find((m) => m.i === 'financas').ic, 'Finanças', 'Salário, previsões, respiro e socorro')}</div>
    <h2 class="sec">Aplicativo</h2><div class="lista"><div class="item sozinho"><span class="bol">${ic('sync')}</span><span class="tx"><b>Versão de ${VERSAO_HUB}</b><small>Avisa quando houver outra</small></span><button class="btn" data-a="atualizar" ${C.procurando ? 'disabled' : ''}>${C.procurando ? 'Procurando…' : 'Atualizar agora'}</button></div>
      <div class="item sozinho"><span class="bol">${ic('pessoa')}</span><span class="tx"><b>Usuário de exemplo</b><small>${window.HUB_DEMO ? 'Dados inventados, só neste aparelho' : 'O hub cheio, com dados inventados. Os seus não mudam'}</small></span><button class="btn" data-a="${window.HUB_DEMO ? 'demoSair' : 'demo'}">${window.HUB_DEMO ? 'Sair' : 'Ver'}</button></div></div>`;
  document.getElementById('cfg').innerHTML = `<h1 class="sub">Valem para todos os módulos${on ? ' e aparelhos' : ''}.</h1>${emColunas(tela, conta)}`;
}
/** Bloqueio com a digital: só deste aparelho. */
IC.cadeado = '<rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>';
const TEMPOS = [[0, 'Sempre'], [1, '1 min'], [5, '5 min'], [15, '15 min']];
const telaTrava = () => { const t = Trava.ler(); return `<h2 class="sec">Bloqueio neste aparelho</h2><div class="lista"><button class="item sozinho" role="switch" aria-checked="${!!t}" data-a="trava"><span class="bol">${ic('cadeado')}</span><span class="tx"><b>Pedir a digital para abrir</b><small>${window.HUB_DEMO ? 'Não vale no usuário de exemplo' : C.trava === false && !t ? 'Este aparelho não tem digital nem PIN configurado' : 'Ou o rosto ou o PIN do aparelho. Esconde a tela, mas não criptografa os dados'}</small></span><span class="lig${t ? ' on' : ''}"><i></i></span></button>${t ? `<div class="linha" role="group" aria-label="Pedir de novo depois de"><span class="rot">Pedir de novo depois de ficar fora</span><div class="chips">${TEMPOS.map(([v, r]) => `<button class="chip${t.min === v ? ' on' : ''}" aria-pressed="${t.min === v}" data-a="travaMin" data-v="${v}">${r}</button>`).join('')}</div></div>` : ''}</div>`; };
aoMudarFormato(() => { if (Nuvem.cfg) render(); });
/** Procura versão nova já; se houver, recarrega assim que ela assumir. */
async function atualizar() {
  if (!('serviceWorker' in navigator) || !navigator.onLine) { toast(navigator.onLine ? 'Recarregue a página para atualizar' : 'Sem internet agora'); return; }
  const reg = await navigator.serviceWorker.getRegistration(); if (!reg) { window.recarregar(); return; }
  C.procurando = true; render(); const fim = (m) => { C.procurando = false; render(); toast(m); };
  navigator.serviceWorker.addEventListener('controllerchange', () => window.recarregar(), { once: true });
  try { await reg.update(); } catch { fim('Não consegui procurar agora'); return; }
  if (!reg.installing && !reg.waiting) fim('Você já está na versão mais recente'); else setTimeout(() => { if (C.procurando) fim('A versão nova entra na próxima vez que você abrir'); }, 15000);
}
const ICO_IA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4l1.700 5.300L18 11l-5.300 1.700L11 18l-1.700-5.300L4 11l5.300-1.700z"/><path d="M18.500 16.500v4M16.500 18.500h4"/></svg>';
/** Ligar a IA: chave (só neste aparelho), modelo e o que ela pode ver. */
function telaIa() {
  let chave = ''; let msg = ''; let ruim = false; let trab = false; let lista = null; const el = abrirCamada('', { titulo: 'Gemini', aoFechar: render }); const c = el.querySelector('.fcorpo'); const sim = (k, r, sub) => `<button type="button" class="item sozinho" role="switch" aria-checked="${!!IA.cfg[k]}" data-i="ver" data-k="${k}"><span class="tx"><b>${r}</b><small>${sub}</small></span><span class="lig${IA.cfg[k] ? ' on' : ''}"><i></i></span></button>`;
  const pinta = () => { const tem = !!IA.cfg.chave; c.innerHTML = `${tem ? `<div class="lista ia-c"><div class="item sozinho"><span class="tx"><b>Chave guardada</b><small>Termina em ${esc(IA.cfg.chave.slice(-4))}. Vale em todos os seus aparelhos</small></span><button type="button" class="btn" data-i="tirar">Tirar</button></div></div>
      <div class="gr"><span class="rot">O que a IA pode ver</span><div class="lista ia-c">${sim('notas', 'Notas', 'Quadros, cartões, hábitos, treinos e comentários')}${sim('financas', 'Finanças', 'Saldos, lançamentos, faturas e economias')}</div><p class="dica">Só vai o que cada pergunta precisar. Fotos e os seus contatos do currículo nunca vão.</p></div>
      <div class="gr"><span class="rot">Modelo</span><button type="button" class="btn largo" data-i="modelos">${esc(IA.modelo() || 'Automático, o Flash mais novo')}</button>${lista ? `<div class="lista ia-c">${[['', 'Automático, o Flash mais novo'], ...lista.map((m) => [m.id, m.nome])].map(([k, n]) => `<button type="button" class="item sozinho" data-i="modelo" data-v="${esc(k)}"><span class="tx"><b>${esc(n)}</b><small>${esc(k || 'recomendado')}</small></span>${(IA.modelo() || '') === k ? ic('ok') : ''}</button>`).join('')}</div>` : ''}</div>`
    : `<p class="txt">Crie uma chave no Google AI Studio, copie e cole aqui. Depois disso aparece um botão de IA no Notas e no Finanças.</p><a class="btn largo" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Abrir o Google AI Studio</a><label class="rot">Chave da API<input class="inp chave" value="${esc(chave)}" placeholder="Cole aqui" autocomplete="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true"></label><p class="dica">A chave fica guardada no seu OneDrive e vale em todos os aparelhos. Quem entra no seu OneDrive também consegue vê-la.</p>`}
      <div class="ia-av"><b>Sobre os seus dados</b><p>O que a IA lê vai para a Google. No uso gratuito, a Google pode usar e pessoas podem ler esse conteúdo, e ela pede para não enviar nada sensível. Com faturamento ativo no projeto da chave, ele não é usado para melhorar os produtos dela. Para o Finanças, prefira com faturamento.</p></div>
      ${msg ? `<p class="${ruim ? 'neg' : 'dica'}" role="status">${esc(msg)}</p>` : ''}<div class="pe"><button type="button" class="btn pri largo" data-i="${tem ? 'pronto' : 'salvar'}" ${trab ? 'disabled' : ''}>${trab ? 'Testando…' : tem ? 'Pronto' : 'Testar e ligar'}</button></div>`; };
  const testar = async (k) => { trab = true; msg = ''; pinta(); try { return await IA.modelos(k); } catch (e) { msg = e.message; ruim = true; return null; } finally { trab = false; } };
  pinta(); c.addEventListener('input', (e) => { if (e.target.matches('.chave')) chave = e.target.value.trim(); });
  c.addEventListener('click', async (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const { i, k, v } = b.dataset; if (i === 'pronto') { fecharCamada(); return; } if (i === 'ver') await IA.guardar({ [k]: !IA.cfg[k] }); else if (i === 'tirar') { chave = ''; lista = null; await IA.guardar({ chave: '' }); msg = 'Chave apagada de todos os aparelhos'; ruim = false; } else if (i === 'modelos') lista = lista ? null : await testar(); else if (i === 'modelo') { await IA.usarModelo(v); lista = null; } else if (i === 'salvar') { if (!chave) { msg = 'Cole a chave primeiro'; ruim = true; } else { const xs = await testar(chave); if (xs) { await IA.guardar({ chave }); chave = ''; msg = 'Funcionou. O botão de IA já está no Notas e no Finanças.'; ruim = false; } } } pinta(); });
}
const AC = {
  trava: async () => { if (window.HUB_DEMO) { toast('Saia do usuário de exemplo para usar'); return; } const on = Trava.ler(); if (!on && !(await Trava.pode())) { C.trava = false; render(); toast('Configure uma digital ou um PIN neste aparelho primeiro'); return; } try { if (on) { if (await Trava.desligar()) toast('Bloqueio desligado'); } else { await Trava.ligar(1); toast('Bloqueio ligado neste aparelho'); } } catch { toast('Não deu certo. Tente de novo'); } render(); },
  travaMin: (d) => { Trava.tempo(+d.v); render(); },
  ia: telaIa, backups: () => telaBackups(),
  gosto: (d) => ({ inicio: telaInicio, menus: () => telaMenus(d.v), prazos: telaPrazos })[d.k](),
  demo: () => Demo.entrar(Nuvem.raiz(), financasExemplo()), demoSair: () => Demo.sair(Nuvem.raiz()),
  mudar: async (d) => { if (d.k === 'cor' && (d.v === 'livre' || d.v[0] === '#')) { const v = await escolherCorLivre({ titulo: 'Cor de destaque', cor: d.v[0] === '#' ? d.v : '#C2557A', amostra: amostraCor }); if (v) { Ajustes.mudar({ cor: v }); render(); } return; } Ajustes.mudar({ [d.k]: d.v }); render(); document.querySelector(`[data-k="${d.k}"][data-v="${d.v}"]`)?.focus({ preventScroll: true }); },
  entrar: () => Nuvem.entrar(false), sair: async () => { if (await sairDaConta()) { C.perfil = null; render(); } }, atualizar, pasta: () => escolherPasta({ pronto: () => { render(); Ajustes.sincronizar(true); } }), fechar: () => fecharCamada(),
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) AC[b.dataset.a]?.(b.dataset); });
document.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!e.target.closest('.veu, .toast')) menuHub(MODULOS.filter((m) => m.i !== 'config').map((m) => [`Abrir ${m.n}`, IC.dir, () => irModulo('../' + m.c)]), e.clientX, e.clientY); });
window.addEventListener('popstate', () => { if (ignorarPop) { ignorarPop--; return; } if (pilha.length) { fecharCamada(true); if (pilha.length) history.pushState({ camada: true }, ''); } });
window.addEventListener('hub:ajustes', render);
(async () => {
  await IA.carregar(); render(); if (location.hash === '#ia') { history.replaceState(null, '', location.pathname); telaIa(); } await Nuvem.carregar(); C.perfil = (await BancoLogin.ler('perfil')) || null; render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => {});
  if (Nuvem.ativo() && navigator.onLine) { try { await Nuvem.acesso(); Ajustes.sincronizar(true); if (await Nuvem.seguirPasta()) render(); if (location.hash === '#pasta') { history.replaceState(null, '', location.pathname); AC.pasta(); } } catch { render(); } }
})();
