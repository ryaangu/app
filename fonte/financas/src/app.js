// =====================================================================================
//  Estado do app, gravação, sincronização com o arquivo, navegação e componentes
// =====================================================================================
const IC = {
painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  fluxo: '<path d="M3 17l5-5 4 4 8-8"/><path d="M14 8h6v6"/>',
  alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  porco: '<path d="M19 9.5c1 .3 2 1.3 2 2.5h-1.6a7 7 0 0 1-2.4 3.6V19h-3v-2a8 8 0 0 1-3 0v2H8v-3.4A6.5 6.5 0 0 1 5 10.3C4 10 3 9 3 8"/><path d="M8 6.5A7 7 0 0 1 12 5.5c2.4 0 4.6 1 5.6 2.6"/><circle cx="15.5" cy="10" r=".6"/><path d="M15 5l1.5-2 1 3"/>',
  cartao: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  relatorio: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7M9 9h2"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', pontos: '<circle cx="5.5" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="18.5" cy="12" r="1.1"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  lua: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  lampada: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>',
  excel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8l8 8M16 8l-8 8"/>',
  arquivo: '<path d="M4 4h6l2 2h8v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  seta: '<path d="M9 6l6 6-6 6"/>',
  ampulheta: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  banco: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  arrastar: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  arquivar: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
  transferir: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  historico: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  boia: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  entrada: '<path d="M17 7L7 17M7 9v8h8"/>', saida: '<path d="M7 17L17 7M9 7h8v8"/>',
  filtro: '<path d="M4 6h16M7 12h10M10 18h4"/>', ordem: '<path d="M8 5v14M8 19l-3-3M8 19l3-3M16 19V5M16 5l-3 3M16 5l3 3"/>', cima: '<path d="M6 15l6-6 6 6"/>',
  desfaz: '<path d="M12 4L8 8l4 4M8 8h7a5 5 0 0 1 0 10H8"/>', refaz: '<path d="M12 4l4 4-4 4M16 8H9a5 5 0 0 0 0 10h7"/>',
  cesta: '<path d="M4 9h16l-1.6 10H5.6zM8 9l3-5M16 9l-3-5M10 12.5v3M14 12.5v3"/>', apagar: '<path d="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>', esq: '<path d="M15 6l-6 6 6 6"/>', dir: '<path d="M9 6l6 6-6 6"/>', fechar: '<path d="M6 6l12 12M18 6L6 18"/>', grade: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.5h16M4 14.5h16M9.5 4v16M14.5 4v16"/>',
  saldos: '<path d="M4 6h16M4 12h16M4 18h16M9 6v12"/>', totais: '<path d="M5 6h6M8 3v6M14 5l5 5M19 5l-5 5M5 15h6M5 19h6M14 17h6"/>',
  lapis: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  repete: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M15 17a3 3 0 1 1-1-4.5"/><path d="M15 12v2h-2"/>', tag: '<path d="M3 12V4h8l9 9-8 8-9-9z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  conta: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>', cat: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/>', ok: '<path d="M5 12l5 5 9-10"/>',
  nota: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h3"/>', busca: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', baixo: '<path d="M6 9l6 6 6-6"/>', floco: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5"/>', sacola: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', chama: '<path d="M12 3c.5 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/>', ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 17h.01"/>',
};
Object.assign(IC, { mic: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v2.500"/>' });
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const ICO_TIPO = { entrada: 'entrada', saida: 'saida', transferencia: 'transferir' };
const sobrio = () => document.documentElement.dataset.estilo !== 'classico';
const ICO_SOBRIO = { diario: 'cesta', economia: 'porco', cartao: 'cartao', fatura: 'cartao', resgate: 'porco', rendimento: 'porcento', ajuste: 'alvo' }; // no sóbrio, desenho no lugar da letra do tipo
const marcaTipo = (tipo) => (sobrio() && ICO_SOBRIO[tipo] ? ic(ICO_SOBRIO[tipo], 'branco') : ICO_TIPO[tipo] ? ic(ICO_TIPO[tipo], 'branco') : (TIPOS[tipo]?.letra || '·'));
const bolinha = (tipo, p) => `<span class="bol${p ? ' p' : ''}" style="--c:${TIPOS[tipo]?.cor || 'var(--t-neutro)'}">${marcaTipo(tipo)}</span>`;
const dotTipo = (tipo) => `<span class="dot" style="--c:${TIPOS[tipo]?.cor}">${marcaTipo(tipo)}</span>`;

const A = {
  E: vazio(), C: null, hoje: hojeISO(),
  ui: { mes: ymDe(hojeISO()), colTipo: 'diario', hzIni: ymDe(hojeISO()), totMes: ymDe(hojeISO()), orcMes: ymDe(hojeISO()), filtro: {} },
  sinc: { estado: 'sem', msg: 'Sem arquivo de sincronização', ultimo: null, assinaturaArquivo: null, pendente: false },
};

// ------------------------------------------------------------------ gravação
function recalcular() {
  A.hoje = hojeISO();
  const v = { soReal: A.ui.soReal, semGuardar: A.ui.aGuardar === false }; let base = A.E;
  // socorro automático: planejado sobre a mesma visão do saldo (as previsões e os valores a guardar também apertam). É só um plano: o saldo mostra a conta real,
  // sem ele; "ver com o socorro" (A.ui.verSocorro, desligado a cada abertura) soma as retiradas e devoluções à projeção
  A.socorroAuto = []; A.pares = new Map(); A.socorroFalta = null; A.socorroSem = null; A.atrapalha = null;
  if (A.E.config.socorro?.auto && A.E.config.socorro.ativo !== false) {
    const Cv = calcular(comVisao(A.E, v), A.hoje); A.socorroAuto = socorroAutomatico(Cv); if (!v.semGuardar && A.socorroAuto.length) A.atrapalha = oQueAtrapalha(Cv);
    for (const l of A.socorroAuto) { l._dia = l.data; l._pago = false; l._atrasado = false; }
    const sem = semVoltar(A.socorroAuto); // sem data para devolver: diz quanto e se é o que vai ser guardado que ocupa o dinheiro
    if (sem >= 0.01) { const g = v.semGuardar ? 0 : temAGuardar(A.E, A.hoje) ? semVoltar(socorroAutomatico(calcular(comVisao(A.E, { ...v, semGuardar: true }), A.hoje))) : sem; const ini = A.socorroAuto[0].data; const ate = addMeses(A.hoje, 12); A.socorroSem = { v: sem, porGuardar: !v.semGuardar && g < sem - 0.004, guardar: arred(A.E.lancamentos.filter((l) => ehAGuardar(A.E, l) && l.data >= ini && l.data <= ate).reduce((a, l) => a + (Number(l.valor) || 0), 0)) }; }
    const com = A.socorroAuto.length ? { ...A.E, lancamentos: [...A.E.lancamentos, ...A.socorroAuto] } : A.E;
    A.socorroFalta = faltaDoSocorro(calcular(comVisao(com, v), A.hoje)); if (A.ui.verSocorro) base = com;
  }
  A.pares = paresDeVolta(A.E.lancamentos, A.socorroAuto);
  A.C = calcular(comVisao(base, v), A.hoje);
}
/** O outro lado da devolução, em texto: "volta em 30/03", "voltou em 30/03", "volta do dia 10/01". Vazio se não há. */
const ehVolta = (l) => !!l.espelho_de || (!l.espelho && l.tipo === 'economia' && (l.tags || []).includes('socorro'));
function textoVolta(l) {
  const ps = A.pares?.get(l.id); if (!ps) return l.auto && l.tipo === 'resgate' ? 'sem data para voltar' : ''; const ds = [...new Set(ps.map((x) => x.l.data))].sort().map(ddmmA); const quais = ds.length > 2 ? `${ds[0]} a ${ds.at(-1)}` : ds.join(' e ');
  return ehVolta(l) ? `volta do dia ${quais}` : `${ps.every((x) => x.l.pago) ? 'voltou' : 'volta'} ${ds.length > 2 ? 'de' : 'em'} ${quais}`;
}
/** Por que a devolução do socorro não aparece. */
const textoSemVoltar = () => { const s = A.socorroSem; if (!s) return ''; return `<b>${brl(s.v)}</b> ${s.v === semVoltar(A.socorroAuto.filter((l) => l.tipo === 'resgate')) ? 'ainda sem data para devolver' : 'do que sai ainda não têm data para voltar'}: nos próximos 12 meses não sobra saldo para isso com folga.${s.porGuardar ? ` Os <b>${brl(s.guardar)}</b> que você vai guardar nesse período usam o dinheiro que serviria para a devolução.` : ''}`; };
/** Quanto de um item é previsão (compra prevista inteira, ou a parte prevista de uma fatura). */
const partePrevista = (l) => (l.prevista || l._aConfirmar ? Number(l.valor) || 0 : Number(l.previsto) || 0);
/** Cor de um saldo previsto: vermelho só além do limite especial das contas; dentro dele, amarelo. */
const corSaldo = (v, ids) => (v < -limiteContas(A.E, ids) - 0.004 ? 'neg' : v < -0.004 ? 'lim' : '');
async function gravarLocal() { await Banco.gravar('estado', A.E); window.Janelas?.avisar('financas'); }
/** Outra janela gravou: junta o que ela tem com o que está aqui. Espera se alguém está digitando ou vendo uma prévia. */
let esperaJ = null;
async function deOutraJanela() {
  clearTimeout(esperaJ); if (A.previa || A.sincEmCurso || document.activeElement?.matches?.('input, textarea')) { esperaJ = setTimeout(deOutraJanela, 800); return; } const d = await Banco.ler('estado'); if (!d) return; const dela = normalizar(d); const junto = juntar(A.E, dela);
  if (assinatura(junto) !== assinatura(A.E)) { A.E = junto; recalcular(); render(); } if (assinatura(junto) !== assinatura(dela)) await gravarLocal();
}
window.addEventListener('hub:janela', (e) => { if (e.detail === 'financas' && A.E) deOutraJanela(); });
/** Na prévia (da IA ou do "posso comprar?") só se olha: avisa e devolve true. Toda janela que lança ou edita começa por aqui. */
const soOlhar = () => { if (!A.previa) return false; toast(A.simula ? 'Na prévia é só olhar. Para lançar ou mudar, use os botões da faixa' : 'Na prévia é só olhar. Aplique ou volte antes de mudar'); return true; };
/**
 * Aplica uma alteração: fn recebe o estado e muda o que precisar.
 * Marca "upd" nos registros devolvidos, materializa repetições, grava, sincroniza e redesenha.
 */
/** ver: id do lançamento que acabou de entrar; o aviso ganha o botão "Ver". */
async function alterar(fn, msg, { semDesfazer, ver } = {}) {
  if (soOlhar()) return;
  await guardarVersao('diária');
  const antes = JSON.stringify(A.E);
  const t = agoraISO();
  const idsAntes = new Set(A.E.lancamentos.map((l) => l.id));
  const tocados = [...(fn(A.E, t) || [])]; tocados.push(...espelhar(A.E, tocados, t));
  for (const r of tocados) if (r && typeof r === 'object') { r.upd = t; if (r.tipo && !r.criado && !idsAntes.has(r.id)) r.criado = t; }
  materializar(A.E, A.hoje);
  A.E.atualizado = t;
  if (!semDesfazer) Historico.anotar(JSON.parse(antes), A.E, msg);
  recalcular();
  await gravarLocal();
  marcarPendente();
  render();
  if (msg) toast(msg, semDesfazer ? null : 'desfazer', ver);
}
function excluirRegistro(E, colecao, id, t) {
  E[colecao] = E[colecao].filter((r) => r.id !== id);
  E.excluidos[id] = t;
}
/** Volta o estado para "ant", de um jeito que vence no merge com outros aparelhos (tudo com upd novo). */
async function restaurarPara(ant, msg) {
  if (soOlhar()) return;
  ant = normalizar(JSON.parse(JSON.stringify(ant)));
  const t = agoraISO();
  const idsAntes = new Set();
  for (const c of COLECOES) for (const r of ant[c]) { idsAntes.add(r.id); r.upd = t; }
  for (const id of Object.keys(ant.excluidos)) if (!A.E.excluidos[id]) delete ant.excluidos[id];
  for (const c of COLECOES) for (const r of A.E[c]) if (!idsAntes.has(r.id)) ant.excluidos[r.id] = t;
  for (const id of idsAntes) delete ant.excluidos[id];
  ant.config.upd = t;
  A.E = normalizar(ant); A.E.atualizado = t; Historico.limpar();
  recalcular(); await gravarLocal(); marcarPendente(); render(); toast(msg);
}
/**
 * Desfazer e refazer em vários passos. Cada passo guarda só os registros que a ação mudou (antes e depois),
 * para não mexer no que chegou de outro aparelho nesse meio tempo. Vale enquanto a aba existir, inclusive trocando de módulo.
 */
const Historico = {
  feitos: [], desfeitos: [], MAX: 30,
  carregar() { try { const h = JSON.parse(sessionStorage.getItem('fin:historico')); if (h) { this.feitos = h.f || []; this.desfeitos = h.d || []; } } catch { /* */ } },
  guardar() { try { sessionStorage.setItem('fin:historico', JSON.stringify({ f: this.feitos, d: this.desfeitos })); } catch { try { sessionStorage.removeItem('fin:historico'); } catch { /* */ } } },
  limpar() { this.feitos = []; this.desfeitos = []; this.guardar(); },
  anotar(antes, depois, msg) {
    const txt = (r) => (r === undefined ? undefined : JSON.stringify(r, (k, v) => (k === 'upd' || k[0] === '_' ? undefined : v))); const m = [];
    for (const c of COLECOES) {
      const x = new Map(antes[c].map((r) => [r.id, txt(r)])); const y = new Map(depois[c].map((r) => [r.id, txt(r)]));
      for (const id of new Set([...x.keys(), ...y.keys()])) if (x.get(id) !== y.get(id)) m.push([c, id, x.get(id) ?? null, y.get(id) ?? null]);
    }
    for (const k of new Set([...Object.keys(antes.config), ...Object.keys(depois.config)])) { const x = txt(antes.config[k]); const y = txt(depois.config[k]); if (k !== 'upd' && x !== y) m.push(['config', k, x ?? null, y ?? null]); }
    if (!m.length) return; this.feitos.push({ msg: msg || 'alteração', m }); if (this.feitos.length > this.MAX) this.feitos.shift(); this.desfeitos = []; this.guardar();
  },
  async aplicar(refazer) {
    if (soOlhar()) return;
    const p = (refazer ? this.desfeitos : this.feitos).pop(); if (!p) { toast(refazer ? 'Nada para refazer' : 'Nada para desfazer'); return; }
    const t = agoraISO(); const E = A.E;
    for (const [c, id, antes, depois] of p.m) {
      const v = refazer ? depois : antes;
      if (c === 'config') { if (v === null) delete E.config[id]; else E.config[id] = JSON.parse(v); E.config.upd = t; continue; }
      const i = E[c].findIndex((r) => r.id === id);
      if (v === null) { if (i >= 0) E[c].splice(i, 1); E.excluidos[id] = t; } else { const r = { ...JSON.parse(v), upd: t }; if (i >= 0) E[c][i] = r; else E[c].push(r); delete E.excluidos[id]; }
    }
    (refazer ? this.feitos : this.desfeitos).push(p); this.guardar(); E.atualizado = t;
    recalcular(); await gravarLocal(); marcarPendente(); render(); toast(`${refazer ? 'Refeito' : 'Desfeito'}: ${p.msg.charAt(0).toLowerCase()}${p.msg.slice(1)}`, refazer ? 'desfazer' : 'refazer');
  },
};
Historico.carregar();
// versões locais: uma por dia (antes da primeira alteração do dia) e antes de importar/juntar/restaurar
async function guardarVersao(motivo, forcar) {
  const vs = (await Banco.ler('versoes')) || [];
  const dia = hojeISO();
  if (!forcar && vs.some((v) => v.dia === dia && v.motivo === 'diária')) return;
  if (!A.E.lancamentos.length && !A.E.contas.length) return;
  vs.unshift({ quando: agoraISO(), dia, motivo, n: A.E.lancamentos.length, E: JSON.parse(JSON.stringify(A.E)) });
  // mantém 14 diárias + 10 de eventos
  const diarias = vs.filter((v) => v.motivo === 'diária').slice(0, 14); const outras = vs.filter((v) => v.motivo !== 'diária').slice(0, 10);
  await Banco.gravar('versoes', [...diarias, ...outras].sort((a, b) => b.quando.localeCompare(a.quando)));
}
// conflitos resolvidos na sincronização (guardados para conferir)
async function registrarConflitos(lista) {
  const ant = (await Banco.ler('conflitos')) || [];
  const novos = lista.map((c) => ({ ...c, quando: agoraISO() }));
  await Banco.gravar('conflitos', [...novos, ...ant].slice(0, 60));
  A.conflitosNovos = (A.conflitosNovos || 0) + novos.length;
}

// ------------------------------------------------------------------ sincronização com o arquivo
let timerSinc = null;
function marcarPendente() {
  A.sinc.pendente = true;
  if (!Nuvem.ativo() && !Arquivo.handle) { A.sinc.nPend = (A.sinc.nPend || 0) + 1; Banco.gravar('nPend', A.sinc.nPend); }
  if (Nuvem.ativo()) { clearTimeout(timerSinc); timerSinc = setTimeout(() => sincronizarNuvem(false), 1500); }
  else if (Arquivo.handle && A.sinc.estado !== 'reconectar') { clearTimeout(timerSinc); timerSinc = setTimeout(() => sincronizar(false), 1200); }
  desenharSinc();
}
async function sincronizar(pedirPermissao) {
  if (A.previa) return;
  if (!Arquivo.handle) { desenharSinc(); return; }
  const p = await Arquivo.permissao(pedirPermissao);
  if (p !== 'granted' && pedirPermissao) { await perdeuArquivo(); return; }
  if (p !== 'granted') { A.sinc.estado = 'reconectar'; A.sinc.msg = 'Toque para reconectar ao arquivo'; desenharSinc(); return; }
  try {
    A.sinc.estado = 'trab'; A.sinc.msg = 'Sincronizando…'; desenharSinc();
    const { dados } = await Arquivo.ler();
    const conf = dados ? conflitos(A.E, normalizar(dados), A.sinc.ultimo ? A.sinc.ultimo.toISOString() : null) : [];
    if (conf.length) registrarConflitos(conf);
    const assinAntes = assinatura(A.E);
    const junto = dados ? juntar(A.E, dados) : normalizar(A.E);
    const mudouLocal = assinatura(junto) !== assinAntes;
    const precisaGravar = !dados || assinatura(normalizar(dados)) !== assinatura(junto);
    if (mudouLocal) { A.E = junto; materializar(A.E, A.hoje); recalcular(); await gravarLocal(); }
    if (precisaGravar) { A.E.dispositivo = navigator.userAgent.slice(0, 60); await Arquivo.gravar(A.E); }
    A.sinc = { ...A.sinc, estado: 'ok', ultimo: new Date(), pendente: false, msg: '' };
    await Banco.gravar('ultimaSinc', A.sinc.ultimo.toISOString());
    if (mudouLocal) { render(); toast('Dados atualizados com o arquivo'); }
  } catch (e) {
    if (['NotFoundError', 'NotAllowedError', 'NotReadableError'].includes(e.name)) { await perdeuArquivo(); return; }
    A.sinc.estado = 'erro'; A.sinc.msg = 'Não consegui ler/gravar o arquivo: ' + (e.message || e);
  }
  desenharSinc();
}
/** O arquivo sumiu ou o navegador não deixa mais abrir: solta a conexão e pede para escolher de novo (os dados seguem no aparelho). */
async function perdeuArquivo() {
  await Arquivo.esquecer();
  A.sinc.estado = 'sem'; A.sinc.msg = '';
  render();
  toast('Não consegui abrir o arquivo de novo. Seus dados estão salvos aqui: escolha o financas.json em Dados e sincronização.');
}
/** Celular: juntar um arquivo escolhido (financas.json do OneDrive/Drive). */
async function juntarArquivo(file) {
  await guardarVersao('antes de juntar arquivo', true);
  const txt = await file.text();
  let dados;
  try { dados = JSON.parse(txt); } catch { toast('Esse arquivo não é um JSON válido'); return; }
  if (dados && !dados.app && (dados.lancamentos?.[0]?.valor_previsto !== undefined || dados.dados)) {
    const { E } = importarAppAntigo(dados); dados = E;
  }
  const antes = assinatura(A.E);
  A.E = juntar(A.E, dados); materializar(A.E, A.hoje); recalcular(); await gravarLocal();
  A.sinc.ultimo = new Date(); A.sinc.pendente = assinatura(A.E) !== assinatura(normalizar(dados));
  if (!A.sinc.pendente) { A.sinc.nPend = 0; Banco.gravar('nPend', 0); }
  await Banco.gravar('ultimaSinc', A.sinc.ultimo.toISOString());
  A.sinc.ultimoJuntar = new Date(); await Banco.gravar('ultimoJuntar', A.sinc.ultimoJuntar.toISOString());
  const salvo = await Banco.ler('ultimoSalvar');
  if (salvo && dados.atualizado && dados.atualizado < salvo) { render(); toast('Atenção: esse arquivo é mais antigo que o último que você salvou daqui. Talvez o OneDrive ainda não tenha terminado de sincronizar.'); return; }
  render(); toast(assinatura(A.E) === antes ? 'Nada novo no arquivo' : 'Arquivo juntado: dados atualizados');
}
/** Celular: entregar o arquivo atualizado (compartilhar para o OneDrive/Drive ou baixar). */
// No celular: o arquivo escolhido em "Juntar" fica lembrado durante a sessão e "Salvar" grava nele mesmo
// (sem criar "financas (1).json" e funcionando em pastas que não aparecem no "Salvar como", como a do OneDrive).
let arqDaSessao = null;
document.addEventListener('click', async (e) => {
  const lab = e.target.closest && e.target.closest('label');
  const inp = lab && lab.querySelector('input[type=file][data-a=juntar-arquivo]');
  if (!inp || !('showOpenFilePicker' in window) || Arquivo.handle) return;
  e.preventDefault();
  try {
    const [h] = await window.showOpenFilePicker({ types: [{ description: 'Dados das finanças', accept: { 'application/json': ['.json'] } }], excludeAcceptAllOption: false });
    arqDaSessao = h;
    await juntarArquivo(await h.getFile());
    if (typeof fecharTudo === 'function') fecharTudo();
  } catch (err) { if (err.name !== 'AbortError') { arqDaSessao = null; inp.click(); } }
}, true);
async function gravarNoArquivoDaSessao(f) {
  if (!arqDaSessao) return false;
  try {
    if (arqDaSessao.requestPermission && (await arqDaSessao.requestPermission({ mode: 'readwrite' })) !== 'granted') return false;
    const w = await arqDaSessao.createWritable(); await w.write(f); await w.close();
    return true;
  } catch { arqDaSessao = null; return false; }
}
async function salvarArquivoManual() {
  const f = arquivoParaBaixar(A.E);
  const marcar = async () => {
    A.sinc.pendente = false; A.sinc.nPend = 0; A.sinc.ultimo = new Date(); await Banco.gravar('ultimaSinc', A.sinc.ultimo.toISOString());
    await Banco.gravar('nPend', 0); await Banco.gravar('ultimoSalvar', A.E.atualizado || agoraISO()); desenharSinc();
  };
  try {
    if (await gravarNoArquivoDaSessao(f)) { await marcar(); toast(`Salvo em ${arqDaSessao.name}`); return; }
    // onde o navegador deixa (Chrome no Android e no PC): "Salvar como" abrindo na pasta do último arquivo salvo
    if ('showSaveFilePicker' in window) {
      const op = { suggestedName: 'financas.json', types: [{ description: 'Dados das finanças', accept: { 'application/json': ['.json'] } }] };
      let ultimo = null; try { ultimo = await Banco.ler('ultimoArquivoSalvo'); } catch { /* */ }
      let h;
      try { h = await window.showSaveFilePicker(ultimo ? { ...op, startIn: ultimo } : op); } catch (e) { if (e.name === 'AbortError') return; h = await window.showSaveFilePicker(op); }
      const w = await h.createWritable(); await w.write(f); await w.close();
      try { await Banco.gravar('ultimoArquivoSalvo', h); } catch { /* o navegador não guarda a referência: na próxima vez o seletor abre na pasta padrão */ }
      await marcar(); toast('Arquivo salvo'); return;
    }
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'financas.json', text: 'Dados das finanças' });
    else baixar(f);
    await marcar();
  } catch (e) { if (e && e.name !== 'AbortError') { baixar(f); await marcar(); } }
}
function baixar(f) {
  const url = URL.createObjectURL(f);
  const a = Object.assign(document.createElement('a'), { href: url, download: f.name });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function desenharSinc() {
  const el = document.getElementById('sinc'); if (!el) return;
  const s = A.sinc; const hh = s.ultimo ? `${pad2(s.ultimo.getHours())}:${pad2(s.ultimo.getMinutes())}` : null;
  let cls = ''; let txt; let btn = '';
  if (Nuvem.configurado()) {
    if (s.estado === 'entrar' || !Nuvem.ativo()) { cls = 'pend'; txt = 'Entre no OneDrive para sincronizar'; btn = '<button data-a="od-entrar">Entrar</button>'; }
    else if (s.estado === 'offline') { cls = 'pend'; txt = 'Sem internet: sobe quando voltar'; }
    else if (s.estado === 'erro') { cls = 'erro'; txt = s.msg; btn = '<button data-a="od-sinc">Tentar de novo</button>'; }
    else if (s.estado === 'trab') { txt = 'Sincronizando com o OneDrive…'; }
    else if (s.pendente) { cls = 'pend'; txt = 'Enviando para o OneDrive…'; }
    else { cls = 'ok'; txt = `OneDrive sincronizado${hh ? ' às ' + hh : ''}`; }
    if (A.conflitosNovos) btn += `<button data-ir="#sync">${A.conflitosNovos} conflito(s)</button>`;
  } else if (Arquivo.handle) {
    if (s.estado === 'reconectar') { cls = 'pend'; txt = 'Arquivo desconectado'; btn = '<button data-a="reconectar">Reconectar</button>'; }
    else if (s.estado === 'erro') { cls = 'erro'; txt = s.msg; btn = '<button data-a="sinc-agora">Tentar de novo</button>'; }
    else if (s.estado === 'trab') { txt = 'Sincronizando…'; }
    else if (s.pendente) { cls = 'pend'; txt = 'Salvando no arquivo…'; }
    else { cls = 'ok'; txt = `Sincronizado com o arquivo${hh ? ' às ' + hh : ''}`; }
  } else if (s.pendente || s.nPend) { cls = 'pend'; txt = s.nPend ? `${s.nPend} alteração(ões) ainda não salva(s) no arquivo` : 'Alterações ainda não salvas no arquivo'; btn = '<button data-a="salvar-arquivo">Salvar arquivo</button>'; }
  else if (!s.ultimoJuntar || Date.now() - s.ultimoJuntar.getTime() > 6 * 3600e3) { cls = 'pend'; txt = s.ultimoJuntar ? 'Traga o que foi lançado no outro aparelho' : 'Junte o financas.json do OneDrive para começar'; btn = '<label class="btn-sinc">Juntar arquivo<input type="file" accept=".json,application/json" data-a="juntar-arquivo" hidden></label>'; }
  else { txt = `Arquivo juntado às ${pad2(s.ultimoJuntar.getHours())}:${pad2(s.ultimoJuntar.getMinutes())}`; btn = '<button data-ir="#sync">Arquivo</button>'; }
  // sem nada a fazer, basta o ponto ao lado do olho; a faixa só aparece quando há o que tocar
  const pt = document.querySelector('.vs-sinc'); if (pt) { pt.className = `ib vs-sinc ${cls || (s.estado === 'trab' ? 'trab' : '')}`; pt.dataset.dica = txt; pt.dataset.txt = txt; }
  el.className = 'sinc ' + cls; el.hidden = !btn;
  el.innerHTML = `<span class="pt"></span><span>${esc(txt)}</span>${btn}`;
}

// ------------------------------------------------------------------ copiar valores
/** O valor vai como 1234,56 (sem R$ nem ponto): cola em banco, planilha e calculadora. */
async function copiarValor(v) {
  const t = Math.abs(arred(v)).toFixed(2).replace('.', ','); let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch { const i = document.createElement('textarea'); i.value = t; i.style.cssText = 'position:fixed;opacity:0'; document.body.append(i); i.select(); ok = document.execCommand('copy'); i.remove(); }
  toast(ok ? `Copiado: ${t}` : 'Não deu para copiar');
}
/** Valores em reais que o elemento mostra; escondidos pelo olho não entram. */
const valoresEm = (el) => [...(el?.textContent || '').matchAll(/R\$\s?(\d{1,3}(?:\.\d{3})*,\d{2})/g)].map((m) => lerNumero(m[1]));
/** Botão ao lado de um valor em destaque: copia o que está escrito junto dele. */
const botaoCopiar = (oque) => `<button type="button" class="ib cop" data-copiar aria-label="Copiar ${oque}">${ic('copiar')}</button>`;
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-copiar]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const i = b.parentElement.querySelector('input'); const v = i ? lerNumero(i.value) : valoresEm(b.parentElement)[0]; if (v > 0 || v === 0) copiarValor(v); else toast(Oculto.on ? 'Mostre os valores no olho para copiar' : 'Nada para copiar'); }, true);

// ------------------------------------------------------------------ componentes
/** acao: 'desfazer' ou 'refazer' põe o botão no aviso. */
function toast(msg, acao, ver) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div'); t.className = pilha.length ? 'toast centro' : 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${(acao === 'desfazer' && Historico.feitos.length) || (acao === 'refazer' && Historico.desfeitos.length) ? `<button data-a="${acao}">${acao === 'refazer' ? 'Refazer' : 'Desfazer'}</button>` : ''}${ver ? `<button data-a="ver-lanc" data-id="${esc(ver)}">Ver</button>` : ''}`;
  document.body.appendChild(t); setTimeout(() => t.remove(), acao === 'refazer' ? 8000 : ver ? 7000 : acao ? 5000 : 2800);
}
const pilha = []; // folhas e telas abertas (o botão voltar do celular fecha a de cima)
function abrirCamada(html, { tipo = 'folha', titulo, aoFechar, ajuda } = {}) {
  document.querySelectorAll('.toast').forEach((t) => t.remove()); // o aviso não cobre a janela que abre
  const el = document.createElement('div');
  if (tipo === 'tela') { el.className = 'tela'; el.innerHTML = `<div class="in">${html}</div>`; }
  else {
    el.className = 'veu';
    el.innerHTML = `<div class="folha" role="dialog" aria-modal="true">${titulo ? `<div class="fcab"><h2>${titulo}</h2>${ajuda ? `<button class="ib" data-a="ajuda-folha" aria-label="Ajuda">${ic('ajuda')}</button>` : ''}<button class="ib" data-fechar aria-label="Fechar">${ic('fechar')}</button></div>` : ''}<div class="fcorpo">${html}</div></div>`;
    // só fecha se o clique começou E terminou no fundo (arrastar uma seleção de texto para fora não fecha)
    let comecouNoFundo = false;
    el.addEventListener('pointerdown', (e) => { comecouNoFundo = e.target === el; });
    el.addEventListener('click', (e) => { if (e.target === el && comecouNoFundo) fecharCamada(); comecouNoFundo = false; });
  }
  el._aoFechar = aoFechar; el._ajuda = ajuda;
  el.style.zIndex = String(60 + pilha.length * 2); // a camada mais nova fica sempre por cima
  document.body.appendChild(el);
  pilha.push(el);
  // uma única entrada no histórico enquanto houver camadas: o "voltar" do celular fecha a de cima
  if (!history.state || !history.state.camada) marcarCamada();
  return el;
}
function fecharCamada(viaHistorico) {
  const el = pilha.pop(); if (!el) return;
  el.remove(); el._aoFechar?.();
  if (!viaHistorico) {
    // espera um instante: se outra camada abrir logo em seguida, a entrada do histórico é reaproveitada
    setTimeout(() => { if (!pilha.length && !A.ui.sel && !ignorarPop && history.state && history.state.camada) { ignorarPop++; history.back(); } }, 0); // ignorarPop: já tem um "voltar" a caminho; dois sairiam da tela
  }
}
let ignorarPop = 0;
window.addEventListener('popstate', () => {
  if (ignorarPop) { ignorarPop--; return; }
  if (Teclado.aberto()) { Teclado.fechar(true); if (pilha.length || A.ui.sel) marcarCamada(); return; } // o "voltar" fecha só o teclado
  if (A.ui.sel && !pilha.length) { sairSel(true); return; } // sai da seleção de lançamentos
  if (pilha.length) { fecharCamada(true); if (pilha.length || A.ui.sel) marcarCamada(); } else render();
});
/** Entrada do histórico de uma janela: leva o número da tela embaixo dela, para o "voltar" nunca se perder. */
function marcarCamada() { history.pushState({ camada: true, n: history.state?.n }, ''); }
function fecharTudo() { while (pilha.length) fecharCamada(); }
/** Janela que mostra números (fatura, dia): se redesenha a cada mudança nos dados, sem fechar nem perder a rolagem. */
function abrirViva(html, op) {
  const el = abrirCamada(html(), op); el._viva = html; return el;
}
function atualizarVivas() {
  for (const el of pilha) if (el._viva) {
    const c = el.querySelector('.fcorpo'); const f = c.parentElement; const y = [c.scrollTop, f.scrollTop];
    c.innerHTML = el._viva(); c.scrollTop = y[0]; f.scrollTop = y[1];
  }
}
/** Fecha o que estiver por cima da fatura ou do dia abertos, ou tudo se não houver nenhum. */
function fecharAteViva() { while (pilha.length && !pilha[pilha.length - 1]._viva) fecharCamada(); }
function confirmar(msg, sim = 'Confirmar') {
  return new Promise((ok) => {
    const el = abrirCamada(`<p class="txt" style="padding:18px 20px 6px;font-size:15px;color:var(--txt)">${esc(msg)}</p>
      <div class="form-pe"><button class="btn pri largo" data-sim>${esc(sim)}</button><button class="link" data-nao>Cancelar</button></div>`, { aoFechar: () => ok(false) });
    el.querySelector('[data-sim]').onclick = () => { el._aoFechar = null; fecharCamada(); ok(true); };
    el.querySelector('[data-nao]').onclick = () => fecharCamada();
  });
}
/** Pede um texto numa folha do app (no lugar do prompt do navegador). Devolve o texto ou null. */
function pedirTexto(titulo, { valor = '', dica = '', ok: rotOk = 'Salvar' } = {}) {
  return new Promise((ok) => {
    const el = abrirCamada(`<form class="fs" style="padding-top:12px">${dica ? `<p class="mut" style="margin:0">${esc(dica)}</p>` : ''}<input name="t" value="${esc(valor)}" autocomplete="off" required>
      <button class="btn pri largo">${esc(rotOk)}</button></form>`, { titulo, aoFechar: () => ok(null) });
    const inp = el.querySelector('input'); setTimeout(() => { inp.focus(); inp.select(); }, 60);
    el.querySelector('form').onsubmit = (e) => { e.preventDefault(); const v = inp.value.trim(); if (!v) return; el._aoFechar = null; fecharCamada(); ok(v); };
  });
}

// ------------------------------------------------------------------ seleção e calendário no estilo do app (no PC, no lugar dos nativos)
let popAberto = null;
const usarProprios = () => true; // também no celular: nada de lista ou calendário do sistema
function fecharPop() { if (popAberto) { popAberto.remove(); popAberto = null; } }
function abrirPop(ancora, html, minLargura = 220, aDireita = false) {
  fecharPop();
  const el = document.createElement('div'); el.className = 'pop'; el.innerHTML = html;
  document.body.appendChild(el);
  const r = ancora.getBoundingClientRect();
  el.style.minWidth = `${Math.max(minLargura, Math.min(r.width, 360))}px`;
  const h = el.offsetHeight; const w = el.offsetWidth;
  let top = r.bottom + 6; if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  const left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8));
  Object.assign(el.style, { top: `${top}px`, left: `${aDireita || r.left + w > window.innerWidth - 8 ? left : r.left}px` });
  el._t = Date.now(); popAberto = el; return el;
}
/** O "?" de uma janela: a explicação num balão ao lado dele, uma ideia por parágrafo. Tocar de novo, fora ou Esc fecha. */
function abrirAjuda(b, texto) {
  const ps = texto.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú])/).map((p) => `<p>${esc(p).replace(/^([^:.]{3,14}): /, '<b>$1:</b> ')}</p>`).join('');
  const el = abrirPop(b, ps, 220, true); el.classList.add('ajuda-p'); el.setAttribute('role', 'note'); el._dono = b; const r = b.getBoundingClientRect(); const h = el.offsetHeight; const w = el.offsetWidth; // a largura do balão só vale depois da classe
  el.style.left = `${Math.max(8, Math.min(r.right - w + 6, innerWidth - w - 8))}px`; el.style.top = `${r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`;
}
document.addEventListener('mousedown', (e) => { const b = popAberto?.classList.contains('ajuda-p') && popAberto._dono; if (b && b.contains(e.target)) b._fechou = Date.now(); }, true);
function emitir(inp) { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }
document.addEventListener('mousedown', (e) => {
  if (popAberto && !popAberto.contains(e.target)) { const dono = popAberto._dono; fecharPop(); if (dono && (e.target === dono || dono.contains(e.target))) { e.preventDefault(); return; } }
  const sel = e.target.closest && e.target.closest('select');
  if (!sel || !usarProprios() || sel.disabled || sel.multiple || e.button !== 0) return;
  e.preventDefault(); sel.focus();
  const ops = [...sel.options];
  const noCampo = !!sel.closest('.campo');
  const el = abrirPop(sel, `<div class="pop-lista" role="listbox">${ops.map((o, i) => `<button type="button" role="option" class="pop-op${i === sel.selectedIndex ? ' on' : ''}" data-i="${i}"${o.disabled ? ' disabled' : ''}><span>${esc(o.text)}</span>${i === sel.selectedIndex ? ic('ok') : ''}</button>`).join('')}</div>`, noCampo ? 200 : 220, noCampo);
  el._dono = sel;
  el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { const mudou = sel.selectedIndex !== +b.dataset.i; sel.selectedIndex = +b.dataset.i; fecharPop(); sel.focus(); if (mudou) emitir(sel); }; });
  el.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
}, true);
document.addEventListener('click', (e) => {
  const inp = e.target.closest && e.target.closest('input[type=date]');
  if (!inp || !usarProprios() || inp.disabled || inp.readOnly) return;
  e.preventDefault(); abrirCalendario(inp);
}, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && popAberto) { e.stopImmediatePropagation(); const d = popAberto._dono; fecharPop(); d?.focus(); return; }
  const inp = e.target.closest && e.target.closest('input[type=date]');
  if (inp && usarProprios() && ((e.altKey && e.key === 'ArrowDown') || e.key === ' ')) { e.preventDefault(); abrirCalendario(inp); }
}, true);
window.addEventListener('resize', fecharPop);
document.addEventListener('scroll', (e) => { if (popAberto && !popAberto.contains(e.target) && Date.now() - (popAberto._t || 0) > 400) fecharPop(); }, true);
function abrirCalendario(inp) {
  if (popAberto && popAberto._dono === inp) { fecharPop(); return; }
  let ym = (inp.value || A.hoje).slice(0, 7);
  const el = abrirPop(inp.closest('.campo') && inp.closest('.campo').offsetWidth < 420 ? inp.closest('.campo') : inp, '', 280);
  el._dono = inp; el.classList.add('cal');
  const desenhar = () => {
    const [y, m] = ym.split('-').map(Number);
    const pri = diaSemana(`${ym}-01`); const n = diasNoMes(y, m);
    const cel = [];
    for (let i = pri; i > 0; i--) cel.push(addDias(`${ym}-01`, -i));
    for (let d = 1; d <= n; d++) cel.push(`${ym}-${pad2(d)}`);
    while (cel.length % 7) cel.push(addDias(cel[cel.length - 1], 1));
    el.innerHTML = `<div class="cal-topo"><button type="button" class="ib" data-m="-1" aria-label="Mês anterior">${ic('esq')}</button><b>${MESES_LONGOS[m - 1]} de ${y}</b><button type="button" class="ib" data-m="1" aria-label="Próximo mês">${ic('dir')}</button></div>
      <div class="cal-grade">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<span class="cal-sem">${d}</span>`).join('')}
      ${cel.map((d) => `<button type="button" class="cal-dia${ymDe(d) !== ym ? ' fora' : ''}${d === A.hoje ? ' hoje' : ''}${d === inp.value ? ' sel' : ''}" data-d="${d}">${+d.slice(8)}</button>`).join('')}</div>
      <div class="cal-pe">${!inp.required ? '<button type="button" class="link-p" data-limpar>limpar</button>' : `<button type="button" class="link-p" data-d="${addDias(A.hoje, -1)}">ontem</button>`}<button type="button" class="link-p" data-d="${A.hoje}">hoje</button>${inp.required ? `<button type="button" class="link-p" data-d="${addDias(A.hoje, 1)}">amanhã</button>` : ''}</div>`;
    el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { ym = somaMes(ym, +b.dataset.m); desenhar(); }; });
    el.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { const mudou = inp.value !== b.dataset.d; inp.value = b.dataset.d; fecharPop(); inp.focus(); if (mudou) emitir(inp); }; });
    el.querySelector('[data-limpar]')?.addEventListener('click', () => { inp.value = ''; fecharPop(); emitir(inp); });
  };
  desenhar();
  // reposiciona depois de ter conteúdo
  const r = (inp.closest('.campo') || inp).getBoundingClientRect(); const h = el.offsetHeight; const w = el.offsetWidth;
  let top = r.bottom + 6; if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  Object.assign(el.style, { top: `${top}px`, left: `${Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8))}px` });
}

/** Lista de opções numa folha: devolve o valor escolhido (ou null). */
function escolher(titulo, opcoes, atual) {
  return new Promise((ok) => {
    const el = abrirCamada(`<div class="lista">${opcoes.map((o, i) => `<button class="item" data-i="${i}">${o.icone || ''}<span class="tx"><b>${esc(o.rotulo)}</b>${o.dica ? `<small>${esc(o.dica)}</small>` : ''}</span>${o.valor === atual ? `<span class="pos">${ic('ok').replace('<svg', '<svg width="20" height="20" style="stroke:currentColor;fill:none;stroke-width:2.4"')}</span>` : ''}</button>`).join('')}</div>`,
      { titulo: esc(titulo), aoFechar: () => ok(null) });
    el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { el._aoFechar = null; fecharCamada(); ok(opcoes[+b.dataset.i].valor); }; });
  });
}

// nomes
const nomeConta = (id) => A.E.contas.find((c) => c.id === id)?.nome || (id === '' ? 'fora das contas' : 'conta principal');
const nomeCartao = (id) => A.E.cartoes.find((c) => c.id === id)?.nome || 'cartão';
const nomePq = (id) => { const p = A.E.porquinhos.find((x) => x.id === id); return p ? p.nome : 'porquinho'; };
function ondeDe(l) {
  if (l.tipo === 'cartao') return nomeCartao(l.cartao_id) + (l.parcela ? ` · ${l.parcela}` : '') + (l.serie_id ? ' · repete' : '');
  if (l.tipo === 'fatura') return `${nomeCartao(l.cartao_id)} ${l.fatura ? mesCurto(l.fatura) : ''}`;
  if (['economia', 'resgate'].includes(l.tipo) || (l.tipo === 'rendimento' && l.porquinho_id) || (l.tipo === 'ajuste' && l.porquinho_id)) return nomePq(l.porquinho_id);
  if (l.tipo === 'transferencia') return `${nomeConta(l.conta_id)} → ${nomeConta(l.conta_destino_id)}`;
  return nomeConta(l.conta_id) + (l.parcela ? ` · ${l.parcela}` : '') + (l.serie_id ? ' · repete' : '');
}
/** Nome de quem paga o cartão deste lançamento (fatura, compra ou depósito que não é do dono). */
const nomePagador = (l) => A.E.cartoes.find((c) => c.id === (l.pagador || l.cartao_id))?.pagador || '';
function linhaLanc(l, { mostrarData, doPq } = {}) {
  const v = Number(l.valor) || 0;
  // doPq: visto de dentro do porquinho, guardar entra (+) e resgatar sai (−)
  const sinal = doPq && ['economia', 'resgate'].includes(l.tipo) ? -(TIPOS[l.tipo]?.sinal ?? 0) : TIPOS[l.tipo]?.sinal ?? 0;
  const cls = sinal > 0 ? 'pos' : '';
  const cong = estaCongelado(A.E, l); const volta = ['economia', 'resgate'].includes(l.tipo) ? textoVolta(l) : '';
  const status = l.auto ? `<span class="tag auto">${ic('porco')}automático</span>` : cong ? `<span class="tag gelo">${ic('floco')}congelado</span>` : l.virtual ? '<span class="tag">prevista</span>' : l._aConfirmar ? `<span class="tag prev conf" data-a="confirmar-um" data-id="${esc(l.id)}"><i>${ic('ampulheta')}a confirmar</i><i>${ic('ok')}confirmar</i></span>` : l._atrasado ? '<span class="tag neg">atrasado</span>' : (!l._pago && l.tipo !== 'cartao' ? `<span class="tag">a ${l.tipo === 'entrada' ? 'receber' : 'pagar'}</span>` : '');
  const valor = l.tipo === 'ajuste' ? `= ${brl(v)}` : `${sinal > 0 ? '+' : sinal < 0 ? '−' : ''}${brl(v).replace('−', '')}`;
  return `<button class="item${cong ? ' congelado' : !l._pago && l.tipo !== 'cartao' ? ' pend' : ''}" data-editar="${esc(l.id)}">${bolinha(l.tipo)}
    <span class="tx"><b>${esc(l.descricao || TIPOS[l.tipo]?.nome)}</b><small>${mostrarData ? ddmmA(l.data) + ' · ' : ''}${volta ? `${volta} · ` : ''}${esc(ondeDe(l))}${volta ? '' : l.categoria ? ' · ' + esc(l.categoria) : ''}${(l.tags || []).map((t) => ` #${esc(t)}`).join('')}${l._deles ? ` · ${esc(nomePagador(l))}` : ''}${parteOutros(l) ? ` · sua parte ${brl(l.valor - parteOutros(l))}` : ''}</small></span>
    <span class="vl ${cls}">${valor}<small>${status}</small></span></button>`;
}

// ------------------------------------------------------------------ dicas (tooltips) no estilo do app, no lugar do "title" do navegador
let dicaEl = null; let dicaDono = null; let dicaTimer = null;
function esconderDica() { clearTimeout(dicaTimer); if (dicaEl) dicaEl.remove(); dicaEl = null; dicaDono = null; }
document.addEventListener('mouseover', (e) => {
  const alvo = e.target.closest && e.target.closest('[title], [data-dica], .ib[aria-label]');
  if (!alvo) return;
  if (alvo.hasAttribute('title')) { const t = alvo.getAttribute('title'); if (t) alvo.dataset.dica = t; alvo.removeAttribute('title'); }
  if (!alvo.dataset.dica && alvo.getAttribute('aria-label')) alvo.dataset.dica = alvo.getAttribute('aria-label');
  if (alvo === dicaDono || !alvo.dataset.dica) return;
  esconderDica(); dicaDono = alvo;
  dicaTimer = setTimeout(() => {
    if (dicaDono !== alvo || !document.body.contains(alvo)) return;
    dicaEl = document.createElement('div'); dicaEl.className = 'dica-pop'; dicaEl.textContent = alvo.dataset.dica;
    document.body.appendChild(dicaEl);
    const r = alvo.getBoundingClientRect(); const w = dicaEl.offsetWidth; const h = dicaEl.offsetHeight;
    let top = r.top - h - 8; if (top < 8) top = r.bottom + 8;
    const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8));
    Object.assign(dicaEl.style, { top: `${top}px`, left: `${left}px` });
  }, 350);
});
document.addEventListener('mouseout', (e) => { if (dicaDono && (!e.relatedTarget || !dicaDono.contains(e.relatedTarget))) esconderDica(); });
['scroll', 'mousedown', 'keydown'].forEach((t) => document.addEventListener(t, esconderDica, true));

// ------------------------------------------------------------------ campos de valor: separador de milhar enquanto digita (5000 → 5.000; vírgula para centavos)
function mascaraValor(txt) {
  let t = String(txt);
  const neg = /^\s*-/.test(t);
  t = t.replace(/[^\d,]/g, '');
  const k = t.indexOf(',');
  let int = k >= 0 ? t.slice(0, k) : t; let dec = k >= 0 ? t.slice(k + 1).replace(/,/g, '').slice(0, 2) : null;
  int = int.replace(/^0+(?=\d)/, '');
  if (dec !== null && !int) int = '0';
  const grupos = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + grupos + (dec !== null ? ',' + dec : '');
}
document.addEventListener('input', (e) => {
  const inp = e.target;
  if (!inp.matches || !inp.matches('input[inputmode="decimal"], input[data-calc="valor"]') || inp.dataset.semMascara !== undefined) return;
  let antes = inp.value; const pos = inp.selectionStart ?? antes.length;
  // ponto digitado (sem vírgula ainda) vira vírgula de centavos
  if (e.data === '.' && !antes.includes(',') && antes[pos - 1] === '.') antes = antes.slice(0, pos - 1) + ',' + antes.slice(pos);
  const novo = mascaraValor(antes);
  if (novo === inp.value) return;
  // mantém o cursor depois do mesmo número de dígitos/vírgula
  const conta = (s) => s.replace(/[^\d,-]/g, '').length;
  // vírgula sem número antes: vira "0," e o cursor fica depois da vírgula
  const zeroNovo = /^-?,/.test(antes.replace(/[^\d,-]/g, '')) ? 1 : 0;
  const alvo = conta(antes.slice(0, pos)) + zeroNovo; let p2 = 0; let n = 0;
  while (p2 < novo.length && n < alvo) { if (/[\d,-]/.test(novo[p2])) n++; p2++; }
  inp.value = novo; try { inp.setSelectionRange(p2, p2); } catch { /* */ }
}, true);
