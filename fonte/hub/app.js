// =====================================================================================
//  Início (a raiz do endereço): o dia numa tela só, entrada nos módulos e login de todos eles.
//  Roda sobre o mesmo código do Notas (estado, sincronização, janelas), sem o inicio.js dele: aqui render, irFinancas e iniciar são próprios. Tela com # no endereço é do Notas e abre lá.
//  O retorno do login cadastrado na Microsoft é esta página: ela troca o código pelos tokens e devolve para o módulo que pediu.
// =====================================================================================
const H = { perfil: null, entrando: false, pronto: false };
const iniciais = (n) => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
const saudacao = () => { const h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
function irFinancas(t) { irModulo(`financas/#${t || 'saldos'}`); }

/** Alto do Início. 'frase' é o campo que abre a busca do Hub (acha, e cria tarefa, nota ou gasto pelo que se escreve); os outros são botões: [nome, ícone, ação, valor]. Quais e em que ordem: Ajustes.inicio.atalhos. Fora da moldura não há busca: entram os três botões. */
const ATALHOS = { tarefa: ['Tarefa', 'mais', 'adicionar'], nota: ['Nota', 'nota', 'nota'], gasto: ['Gasto', 'cifrao', 'ir-fin', 'novo=diario'], cartao: ['Cartão', 'cartao', 'ir-fin', 'novo=cartao'], entrada: ['Entrada', 'entrada', 'ir-fin', 'novo=entrada'], conta: ['Conta', 'banco', 'ir-fin', 'novo=saida'], print: ['Print', 'foto', 'ir-fin', 'novo=print'], comprar: ['Comprar?', 'sacola', 'ir-fin', 'novo=simular'] };
/** Contas a pagar atrasadas, de hoje e dos próximos dias. */
function contasPerto(dias = Ajustes.prazo('contas')) { if (!Fin.pronto()) return null; const ate = addDias(hojeISO(), dias); return Fin.C.todos.filter((l) => ['saida', 'fatura'].includes(l.tipo) && !l._pago && !l.prevista && !l._deles && !l.congelado && l.data <= ate).sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0)); }
/** O dia em uma frase: tarefas, atrasadas e contas até o prazo do aviso. Sem valores. */
function resumoDia(atras, hoje, cs, h) {
  const xs = [hoje ? `<b>${plural(hoje, 'tarefa', 'tarefas')}</b> para hoje` : 'nenhuma tarefa para hoje', atras && `<b class="neg">${plural(atras, 'atrasada', 'atrasadas')}</b>`].filter(Boolean);
  if (cs) { const v = cs.filter((l) => l.data < h).length; const n = cs.length - v; const d = Ajustes.prazo('contas'); if (v) xs.push(`<b class="neg">${plural(v, 'conta vencida', 'contas vencidas')}</b>`); xs.push(n ? `<b>${plural(n, 'conta', 'contas')}</b> a pagar ${d ? `em ${plural(d, 'dia', 'dias')}` : 'hoje'}` : v ? '' : 'nada a pagar'); }
  const t = xs.filter(Boolean); const f = t.length > 1 ? `${t.slice(0, -1).join(', ')} e ${t.at(-1)}` : t[0]; return f.replace(/^(<b>)?n/, (m) => m.replace('n', 'N'));
}
function render() {
  if (A.pegando) { A.redesenhar = true; return; } A.redesenhar = false; if (!H.pronto) return;
  const E = A.E; const h = hojeISO(); const y = scrollY; const p = H.perfil; const on = Nuvem.ativo(); const demo = window.HUB_DEMO; const nome = p?.nome || (on && Nuvem.cfg.usuario) || ''; const temNotas = COLECOES.some((c) => E[c].length);
  const foto = `<span class="foto">${p?.foto ? `<img src="${esc(p.foto)}" alt="">` : (on || demo) && iniciais(nome) ? esc(iniciais(nome)) : ic('pessoa')}</span>`;
  const topoC = `<header class="perfil">${foto}<div class="quem"><h1>${saudacao()}${(on || demo) && p?.nome ? `, ${esc(p.nome.split(' ')[0])}` : ''}</h1><p>${DIAS_LONGOS[diaSemana(h)]}, ${+h.slice(8)} de ${MESES_LONGOS[+h.slice(5, 7) - 1]}${demo ? ' · usuário de exemplo' : H.entrando ? ' · entrando no OneDrive…' : ''}</p></div><!--mods-->
    ${demo ? '<button class="btn" data-a="demo-sair">Sair</button>' : H.entrando || on ? '' : Nuvem.configurado() ? '<button class="btn pri" data-a="entrar">Entrar</button>' : ''}</header><!--dia-->`;
  // no sóbrio, os módulos são só os ícones ao lado do nome, e no lugar deles entra o resumo do dia
  const mods = Ajustes.ler().inicio.fora?.includes('modulos') ? '' : `<nav class="mods" aria-label="Módulos">${MODULOS.map((m) => `<a class="mod" href="${m.c}" aria-label="${m.n}">${m.ic}<span><b>${m.n}</b><small>${m.sub}</small></span></a>`).join('')}</nav>`;
  const ab = E.itens.filter((t) => !t.ok && t.d).sort((a, b) => (a.d === b.d ? porOrd(a, b) : a.d < b.d ? -1 : 1)); const atras = ab.filter((t) => t.d < h); const hj = ab.filter((t) => t.d === h); const am = ab.filter((t) => t.d === addDias(h, 1)); const feitos = E.itens.filter((t) => t.ok && t.feito === h);
  const lim = (nm, xs, cls, n) => (xs.length ? `<h2 class="sec ${cls}">${nm} · ${xs.length}</h2><div class="lista">${xs.slice(0, n).map(linhaItem).join('')}${xs.length > n ? `<button class="add base" data-a="ir" data-v="hoje">ver mais ${xs.length - n}</button>` : ''}</div>` : '');
  const tarefas = lim('Atrasados', atras, 'neg', 5) + lim('Hoje', hj, '', 12) + (atras.length + hj.length || !temNotas ? '' : `<h2 class="sec">Hoje</h2><div class="lista"><p class="txt vz">${feitos.length ? `Tudo feito: ${plural(feitos.length, 'cartão concluído', 'cartões concluídos')} hoje.` : 'Nenhum cartão com data para hoje.'}</p></div>`) + lim('Amanhã', am, '', 5) + (atras.length + hj.length ? '' : blocoComecar(am.map((t) => t.id)));
  const hab = E.quadros.filter((q) => q.m === 'checkins').sort(porOrd).flatMap((q) => E.habitos.filter((x) => x.q === q.id).sort(porOrd)); const tr = E.quadros.filter((q) => q.m === 'treino' && E.exercicios.some((x) => x.q === q.id) && (!hab.some((x) => x.treino) || A.treino?.q === q.id));
  const rotina = (hab.length ? `<h2 class="sec">Check-ins</h2><div class="habs" style="--n:${hab.length}">${hab.map((x) => tijolo(x, h)).join('')}</div>` : '') + tr.map((q) => { const f = sessoesDe(E, q.id).find((s) => s.d === h); const c = q.cols.find((x) => x.id === proximaDivisao(E, q)); const and = A.treino?.q === q.id; return `<div class="lista"><button class="item sozinho" ${and ? 'data-a="retomar"' : `data-a="ir" data-v="q-${esc(q.id)}"`}><span class="bol" style="--c:${cor('cartao')}">${ic('halter')}</span><span class="tx"><b>${and ? `${esc(A.treino.div)} em andamento` : f ? `${esc(f.div)} feito` : `Próximo: ${esc(c?.nome)}`}</b><small>${esc(q.nome)}</small></span>${ic('dir')}</button></div>`; }).join('');
  const cs = contasPerto(); const quando = (d) => (d < h ? `<span class="neg">venceu em ${ddmm(d)}</span>` : d === h ? 'hoje' : d === addDias(h, 1) ? 'amanhã' : `${DIAS_LONGOS[diaSemana(d)].toLowerCase()}, ${ddmm(d)}`); const fin = (k) => Fin.medir(`f:${k}`);
  const contas = cs ? `<h2 class="sec com-olho">Dinheiro<button class="ib" data-a="olho" aria-pressed="${Olho.on}" aria-label="${Olho.on ? 'Mostrar valores' : 'Ocultar valores'}">${ic(Olho.on ? 'olhoN' : 'olho')}</button></h2>${Visao.botao(['f:livre'])}<div class="lista"><div class="din">${['saldo', 'livre'].map((k) => { const m = fin(k); return `<button data-a="ir-fin" data-v="${m.tela}"><small>${m.nome}</small><b class="${m.v < 0 ? 'neg' : ''}">${valorCom(m.v, 'R$')}</b></button>`; }).join('')}</div>${cs.slice(0, 6).map((l) => `<button class="item sozinho" data-a="ir-fin" data-v="${l.tipo === 'fatura' ? 'cartoes' : 'saldos'}"><span class="bol" style="--c:${cor(l.data < h ? 'diario' : 'saida')}">${ic(l.tipo === 'fatura' ? 'cartao' : 'cifrao')}</span><span class="tx"><b>${esc(l.descricao || 'Conta')}</b><small>${quando(l.data)}</small></span><b class="vl">${valorCom(Number(l.valor) || 0, 'R$')}</b></button>`).join('') || '<p class="txt vz">Nada a pagar até daqui a 3 dias.</p>'}${cs.length > 6 ? `<button class="add base" data-a="ir-fin" data-v="saldos">ver mais ${cs.length - 6}</button>` : ''}</div>` : '';
  const S = temNotas ? dadosSemana(inicioSemana(h)) : null; const semana = S ? `<h2 class="sec">Sua semana</h2><div class="lista"><button class="item sozinho" data-a="semana"><span class="bol" style="--c:${cor('economia')}">${ic('historico')}</span><span class="tx"><b>${[S.feitos.length && plural(S.feitos.length, 'concluído', 'concluídos'), S.treinos.length && plural(S.treinos.length, 'treino', 'treinos')].filter(Boolean).join(', ') || 'Ainda no começo'}</b><small>${S.fin?.total ? `${valorCom(S.fin.total, 'R$')} em gastos` : 'Resumo para ver e copiar'}</small></span>${ic('dir')}</button></div>` : '';
  const cfg = Ajustes.ler().inicio; const quais = cfg.atalhos || ['frase']; const frase = NA_CASCA && quais.includes('frase'); const ats = (quais.join() === 'frase' && !frase ? ['tarefa', 'nota', 'gasto'] : quais).map((k) => [k, ATALHOS[k]]).filter((x) => x[1]); const acoes = (frase ? `<button class="frase" data-a="frase">${ic('busca')}<span>Escreva um gasto ou tarefa, ou busque</span></button>` : '') + (ats.length ? `<div class="rapidas">${ats.map(([k, [n, i, a, v]], j) => `<button class="btn${j || frase ? '' : ' pri'}" data-a="${a}"${v ? ` data-v="${v}"` : ''}>${ic(i)} ${n}</button>`).join('')}</div>` : '');
  const vazio = temNotas || cs || demo ? '' : `<button class="ver-demo" data-a="demo">${ic('pessoa')}<span><b>Usuário de exemplo</b><small>Veja o hub cheio, com dados inventados. Os seus não mudam</small></span>${ic('dir')}</button>`;
  const fecho = avisoFecho(); const n = colunas(); const B = { atalhos: acoes, fecho, rotina, tarefas, contas, semana }; const ord = Ajustes.ordenar(['atalhos', 'fecho', 'rotina', 'tarefas', 'contas', 'semana'], cfg.ordem).filter((k) => !cfg.fora?.includes(k)); const pega = (...ks) => ord.filter((k) => ks.includes(k)).map((k) => B[k]).join(''); // em colunas, a ordem vale dentro de cada uma
  const corpo = n === 1 ? pega(...ord) : n === 3 ? emColunas(pega('atalhos', 'fecho', 'rotina', 'semana'), pega('tarefas'), pega('contas')) : emColunas(pega('atalhos', 'fecho', 'rotina', 'contas', 'semana'), pega('tarefas'));
  const topo = topoC.replace('<!--mods-->', sobrio() ? mods : '').replace('<!--dia-->', sobrio() ? (temNotas || cs ? `<p class="dia-r">${resumoDia(atras.length, hj.length, cs, h)}</p>` : '') : mods); const raiz = document.getElementById('raiz'); raiz.innerHTML = `<div class="casa">${topo}<div id="sinc" class="sinc"></div>${temNotas || cs ? corpo : acoes}${vazio}</div>`; ajustarHabs(); scrollTo(0, y); if (on) desenharSinc(); Fotos.mostrar(raiz);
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
  if (!falhou && volta && volta.startsWith(base) && (volta !== base || navigator.serviceWorker?.controller)) { location.replace(volta); return true; }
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
Object.assign(AC, { ir: (d) => irModulo(`notas/#${d.v}`), nota: () => abrirCartao({}), frase: () => window.parent.Busca.abrir(), fechar_mes: () => irModulo('notas/#fechar'), demo: () => Demo.entrar(Nuvem.raiz(), financasExemplo()), 'demo-sair': () => Demo.sair(Nuvem.raiz()) });
window.addEventListener('popstate', () => { if (ignorarPop) { ignorarPop--; return; } if (Teclado.aberto()) { Teclado.fechar(true); if (pilha.length) history.pushState({ camada: true }, ''); return; } if (A.sel && !pilha.length) { Varios.sair(true); return; } if (pilha.length) { fecharCamada(true); if (pilha.length) history.pushState({ camada: true }, ''); } });
window.addEventListener('hashchange', () => { if (location.hash.length > 1) irModulo(`notas/${location.hash}`); }); // uma ligação do Notas aberta daqui (quadro, busca)
window.addEventListener('pageshow', (e) => { if (e.persisted) iniciar(); }); // voltou de um módulo: atualiza tudo
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.salvarAberto?.(); return; } if (Fin.estado) Fin.carregar(); if (!pilha.length) { render(); regrasDoDia(); } if (Nuvem.ativo()) sincronizar(); });
window.addEventListener('pagehide', () => A.salvarAberto?.()); window.addEventListener('hub:ajustes', () => { if (A.E && !pilha.length) render(); }); window.addEventListener('online', () => { if (Nuvem.ativo()) sincronizar(); });
setInterval(() => { if (document.hidden || pilha.length) return; regrasDoDia(); if (Nuvem.ativo()) sincronizar(); }, 120000);

async function iniciar() {
  if (window.HUB_SAINDO) return;
  const salvo = await Local.ler('estado'); A.E = normalizar(salvo || (window.HUB_DEMO ? exemplo() : null)); if (!salvo && window.HUB_DEMO) { await fotosExemplo(); await gravarLocal(); } A.treino = (await Local.ler('treino')) || null; A.sinc.ultimo = (await Local.ler('ultimaSinc')) || null; A.sinc.pendente = !!(await Local.ler('pendente'));
  await Nuvem.carregar(); H.perfil = (await BancoLogin.ler('perfil')) || null; H.pronto = true; render(); if (salvo) regrasDoDia();
  if (await retorno()) return; render(); retomarFecho();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!navigator.onLine || !Nuvem.configurado()) return;
  try {
    if (Nuvem.ativo()) { await Nuvem.acesso(); sincronizar(); if (!H.perfil || Date.now() - H.perfil.quando > 864e5) { await verPerfil(); if (!pilha.length) render(); } return; }
  } catch (e) { if (e.codigo !== 'entrar') return; render(); }
  // o login da Microsoft vence de tempos em tempos: tenta renovar aqui, uma vez, antes de abrir um módulo
  if (!Nuvem.cfg.saiu && !pilha.length && !sessionStorage.getItem('od:tentou')) { sessionStorage.setItem('od:tentou', '1'); Nuvem.entrar(true); }
}
iniciar();
