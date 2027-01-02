// PC = tela larga com mouse. Toque (celular ou tablet, em pé ou deitado) usa sempre o desenho do celular, na tela toda.
const pc = () => window.matchMedia('(min-width: 1000px) and (pointer: fine)').matches;
/** Quantas colunas cabem: 1 no celular, 2 no tablet em pé, 3 no tablet deitado; no PC, 2, ou 3 em monitor largo. */
const colunas = () => (pc() ? (innerWidth >= 1840 ? 3 : 2) : innerWidth >= 1100 ? 3 : innerWidth >= 700 ? 2 : 1);
const larguraUtil = () => innerWidth - (pc() ? 248 : 0);
/** Junta os blocos em colunas iguais; vazio não ocupa coluna, e no celular fica um embaixo do outro. */
function emColunas(...cs) { const xs = cs.filter((c) => c && c.trim()); return colunas() === 1 || xs.length < 2 ? xs.join('') : `<div class="duas iguais${xs.length > 2 ? ' tres' : ''}">${xs.map((c) => `<div>${c}</div>`).join('')}</div>`; }
/** Tela com lista principal e apoio ao lado. No toque, colunas iguais; no PC, a principal é a larga. */
const principalELado = (principal, ...lados) => `<div class="duas${lados.length > 1 ? ' tres' : ''}"><section class="principal">${principal}</section>${lados.map((l) => `<aside class="lado">${l}</aside>`).join('')}</div>`;
// =====================================================================================
//  Telas
// =====================================================================================
const ABAS = [
  { id: 'saldos', nome: 'saldos', ic: 'saldos' }, { id: 'totais', nome: 'totais', ic: 'totais' }, null,
  { id: 'economias', nome: 'economias', ic: 'porco' }, { id: 'menu', nome: 'menu', ic: 'menu' },
];
/** Todas as telas: [id, nome, ícone, cor]. A ordem e o que aparece são do dono (Configurações do Hub, Ajustes.menu.financas); sem escolha, o de sempre. */
const TELAS_FIN = [['saldos', 'Saldos', 'saldos', '#5B8FC9'], ['horizonte', 'Horizonte', 'grade', '#6C7FD0'], ['totais', 'Totais', 'totais', '#D9864F'], ['economias', 'Economias', 'porco', '#2F9F94'], ['lancamentos', 'Lançamentos', 'lista', '#5B8FC9'], ['cartoes', 'Cartões e faturas', 'cartao', '#8A75CC'], ['contas', 'Contas', 'banco', '#4E86B8'], ['devem', 'Quem me deve', 'pessoas', '#C46A9A'], ['repeticoes', 'Repetições', 'repete', '#3E9FA6'], ['orcamento', 'Orçamento', 'alvo', '#D9864F'], ['analise', 'Análise', 'lampada', '#B0903A'], ['plano', 'Plano', 'boia', '#CC6A63'], ['fechamento', 'Fechamento do mês', 'cal', '#6C7FD0'], ['categorias', 'Categorias e tags', 'tag', '#C46A9A'], ['sync', 'Dados e sincronização', 'sync', '#4FA37A'], ['config', 'Configurações', 'config', '#7D92B5']];
const menuFin = () => window.Ajustes?.ler().menu.financas || {}; const barraFin = () => { const b = (menuFin().barra || []).filter((x) => TELAS_FIN.some((t) => t[0] === x)); return b.length === 3 ? b : ['saldos', 'totais', 'economias']; };
const abasFin = () => { const [a, b, c] = barraFin().map((id) => { const t = TELAS_FIN.find((x) => x[0] === id); return { id, nome: { cartoes: 'cartões', fechamento: 'fechamento', categorias: 'categorias', sync: 'dados', config: 'ajustes', devem: 'me devem' }[id] || t[1].toLowerCase(), ic: t[2] }; }); return [a, b, null, c, ABAS[4]]; };
const telasVistas = (de) => { const m = menuFin(); return Ajustes.ordenar(TELAS_FIN, m.ordem, (t) => t[0]).filter((t) => t[0] === 'config' || (m.ver?.[t[0]] ?? !de.includes(t[0]))); };
const lateralFin = () => { const xs = telasVistas(['repeticoes', 'fechamento', 'categorias']).map((t) => [t[0], t[2], t[1]]); if (menuFin().ordem?.length) return xs; const out = []; for (const x of xs) { if (['lancamentos', 'sync'].includes(x[0]) && out.length) out.push(null); out.push(x); } return out; };
const deckFin = () => { const b = barraFin(); const so = b.includes('saldos') ? ['horizonte'] : []; return telasVistas(so).filter((t) => !b.includes(t[0])).map((t) => [t[0], t[1].toLowerCase(), t[2], t[3]]); };
const contasSel = () => (A.ui.contas && A.ui.contas.length ? A.ui.contas : null);
const rota = () => (location.hash.slice(1) || 'saldos').split('?')[0];

function render() {
  const r = rota();
  const telas = { saldos: telaSaldos, horizonte: telaHorizonte, totais: telaTotais, economias: telaEconomias, menu: telaMenu, lancamentos: telaLancamentos,
    cartoes: telaCartoes, contas: telaContas, devem: telaDevem, repeticoes: telaRepeticoes, orcamento: telaOrcamento, categorias: telaCategorias, analise: telaAnalise,
    sync: telaSync, dados: telaSync, previsoes: telaPrevisoes, config: telaConfig, dfc: telaDfc, plano: telaPlano, fechamento: telaFechamento };
  const fn = telas[r] || telaSaldos;
  const abas = abasFin(); const aba = abas.some((a) => a?.id === r) ? r : r === 'horizonte' && abas.some((a) => a?.id === 'saldos') ? 'saldos' : 'menu';
  document.getElementById('raiz').innerHTML = `${fn()}`;
  if (COM_VISAO.includes(r)) document.getElementById('sinc')?.insertAdjacentHTML('beforebegin', linhaVisao(r));
  document.getElementById('barra').innerHTML = abas.map((a) => a ? `<a href="#${a.id}" class="${a.id === aba ? 'ativo' : ''}"${a.id === 'menu' ? ' data-menu aria-haspopup="dialog"' : ''}>${ic(a.ic)}<span>${a.nome}</span></a>`
    : `<button class="mais" data-a="adicionar" aria-label="Adicionar">${ic('mais')}</button>`).join('');
  const L = lateralFin();
  const pai = { repeticoes: 'lancamentos', dfc: 'totais', categorias: 'analise', dados: 'sync', previsoes: 'config' }[r] || r;
  document.getElementById('lateral').innerHTML = `<div class="marca"><span class="logo"></span><b>Finanças</b></div>
    <button class="btn pri largo" data-a="adicionar">${ic('mais')} Adicionar</button>
    <nav>${L.map((x) => x ? `<a href="#${x[0]}" class="${x[0] === pai ? 'ativo' : ''}">${ic(x[1])}<span>${x[2]}</span></a>` : '<hr>').join('')}</nav>`;
  desenharSinc(); atualizarVivas(); ajustarCartoes(); Volta.desenhar(); Mes.desenhar(); if (A.previa) { MODULO_IA.marcarPrevia(); Simula.barra(); }
  if (r === 'sync' || r === 'dados') preencherSync();
  const dh = document.querySelector('.dia.hoje');
  if (r === 'saldos' && dh && A.ui.rolarHoje) { A.ui.rolarHoje = false; if (pc() || A.ui.mesTodo === A.ui.mes) dh.scrollIntoView({ block: 'center' }); else window.scrollTo(0, 0); }
}
const topoVoltar = (titulo, extra = '') => `<header class="topo"><button class="ib" data-voltar aria-label="Voltar">${ic('voltar')}</button><h1>${titulo}</h1>${extra}</header><div id="sinc" class="sinc"></div>`;
const navMes = (chave, ym) => `<div class="meio"><button class="ib" data-mes="${chave}" data-d="-1" aria-label="Mês anterior">${ic('esq')}</button><button class="lc-mes" data-mn="0">${mesCurto(ym)}${ic('baixo', 'mini')}</button><button class="ib" data-mes="${chave}" data-d="1" aria-label="Próximo mês">${ic('dir')}</button></div>`;

// ------------------------------------------------------------------ saldos (início)
const COLS = { todos: 'movimento do dia', entrada: 'entradas', saida: 'saídas', diario: 'diários', economia: 'economias', cartao: 'cartão', fatura: 'faturas' };
/** O lançamento mexe em alguma das contas filtradas? (compra no cartão conta para a conta que paga a fatura) */
function daConta(l, sel) {
  if (!sel || !sel.length) return true;
  if (l.tipo === 'cartao') { const c = A.E.cartoes.find((x) => x.id === l.cartao_id); return sel.includes((c && c.conta_id) || A.C.principal); }
  if (l.porquinho_id && !l.conta_id && l.tipo !== 'transferencia') return false;
  return sel.includes(l.conta_id || (l.tipo === 'economia' || l.tipo === 'resgate' ? '' : A.C.principal)) || (l.tipo === 'transferencia' && sel.includes(l.conta_destino_id));
}
function telaSaldos() {
  const C = A.C; const ym = A.ui.mes; const hoje = A.hoje;
  const sel = contasSel();
  const dias = saldoDiario(C, `${ym}-01`, fimDoMes(ym), sel);
  const col = A.ui.colTipo;
  // valores da coluna escolhida por dia (inclui cartão, que não mexe no caixa)
  const porDia = new Map(); const prevDia = new Map();
  for (const l of C.todos) {
    if (l._deles || !daConta(l, sel)) continue;
    if (ymDe(l.data) !== ym && ymDe(l._dia || l.data) !== ym) continue;
    const d = l.tipo === 'cartao' ? l.data : l._dia;
    if (ymDe(d) !== ym) continue;
    if (col !== 'todos' && l.tipo !== col && !(col === 'economia' && l.tipo === 'resgate')) continue;
    if (col === 'todos' && l.tipo === 'cartao') continue;
    const sinal = col === 'todos' ? (TIPOS[l.tipo].sinal || 0) : (l.tipo === 'resgate' ? -1 : 1);
    porDia.set(d, (porDia.get(d) || 0) + sinal * (Number(l.valor) || 0));
    if (partePrevista(l)) prevDia.set(d, (prevDia.get(d) || 0) + partePrevista(l));
  }
  const proj = saldoDiario(C, hoje, addMeses(hoje, 3), sel);
  const avisos = avisosHtml(C);
  const limSel = limiteContas(A.E, sel);
  const clsS = (v) => (v < -limSel - 0.004 ? ' neg' : v < -0.004 ? ' lim' : '');
  const dicaS = (v) => (v < -0.004 && limSel ? ` data-dica="${v < -limSel - 0.004 ? `passou ${brl(-v - limSel)} do limite` : `usando ${brl(-v)} do limite de ${brl(limSel)}`}"` : '');
  // PC: todas as colunas por tipo, sem precisar escolher (como uma planilha)
  const COLS_PC = ['entrada', 'saida', 'diario', 'economia', 'cartao', 'fatura'];
  const porTipo = {}; const porTipoPrev = {};
  const largo = window.innerWidth >= 1440;
  if (largo) for (const l of C.todos) {
    if (l._deles || !daConta(l, sel)) continue;
    const t = l.tipo === 'resgate' ? 'economia' : l.tipo; if (!COLS_PC.includes(t)) continue;
    const d = l.tipo === 'cartao' ? l.data : (l._dia || l.data); if (ymDe(d) !== ym) continue;
    const k = t + '|' + d; porTipo[k] = (porTipo[k] || 0) + (l.tipo === 'resgate' ? -1 : 1) * (Number(l.valor) || 0);
    if (partePrevista(l)) porTipoPrev[k] = (porTipoPrev[k] || 0) + partePrevista(l);
  }
  const linhas = largo ? dias.map((d) => {
    const cls = ['dia', 'pcx', d.data < hoje ? 'passado' : '', d.data === hoje ? 'hoje' : ''].join(' ');
    return `<button class="${cls}" data-dia="${d.data}"><span class="n">${+d.data.slice(8)}<small>${SEMANA[diaSemana(d.data)]}</small></span>
      ${COLS_PC.map((t) => { const v = porTipo[t + '|' + d.data]; const pv = porTipoPrev[t + '|' + d.data] || 0; return `<span class="c${v ? ' tem' : ''}${t === 'entrada' && v ? ' pos' : ''}${pv > 0.004 ? ' cprev' : ''}"${pv > 0.004 ? ` data-dica="${pv >= Math.abs(v) - 0.01 ? 'previsto' : `inclui ${brl(pv)} previsto`}"` : ''}>${v ? brl(v) : '<span class="mut">—</span>'}</span>`; }).join('')}
      <span class="s${clsS(d.saldo)}"${dicaS(d.saldo)}>${brl(d.saldo)}</span></button>`;
  }) : dias.map((d) => {
    const v = porDia.get(d.data);
    const cls = ['dia', d.data < hoje ? 'passado' : '', d.data === hoje ? 'hoje' : ''].join(' ');
    return `<button class="${cls}" data-dia="${d.data}"><span class="n">${+d.data.slice(8)}<small>${SEMANA[diaSemana(d.data)]}</small></span>
      <span class="c${v ? ' tem' : ''}${prevDia.get(d.data) > 0.004 ? ' cprev' : ''}">${v ? `${col !== 'todos' ? dotTipo(col) : ''}${col === 'todos' ? brlSinal(v) : brl(v)}` : '<span class="mut">—</span>'}</span>
      <span class="x pos">${d.ent ? brl(d.ent) : ''}</span><span class="x">${d.sai ? brl(d.sai) : ''}</span>
      <span class="s${clsS(d.saldo)}"${dicaS(d.saldo)}>${brl(d.saldo)}</span></button>`;
  });
  const urgente = (A.socorroAuto || []).some((l) => l.data <= hoje) || usoLimite(C, hoje, true, sel).uso > 0.004 || proj.some((d) => d.data <= addDias(hoje, 7) && d.saldo < -0.004); // no celular, aviso que não é para os próximos 7 dias fica depois da lista
  const [de, ate] = recorteDias(dias, ym);
  const lista = `${largo ? `<div class="dias-cab pcx"><span>dia</span>${COLS_PC.map((t) => `<span class="ct">${dotTipo(t)}<span class="ctx">${{ entrada: "entradas", saida: "saídas", diario: "diários", economia: "economias", cartao: "cartão", fatura: "faturas" }[t]}</span></span>`).join('')}<span>saldos</span></div>` : `<div class="dias-cab"><span>dia</span><button class="sel-tipo" data-a="col-tipo">${col !== 'todos' ? dotTipo(col) : ''}${COLS[col]} ${ic('baixo', 'mini')}</button><span class="x">entradas</span><span class="x">saídas</span><span>saldos</span></div>`}
    <div class="dias">${linhas.slice(de, ate).join('')}${ate - de < dias.length ? `<button class="item lc-mais" data-a="mes-todo">ver ${MESES_LONGOS[+ym.slice(5) - 1]} inteiro</button>` : ''}</div>`;
  const grafico = `<div class="sec">Saldo previsto · próximos 3 meses</div>${graficoPrevisto('saldos', proj, { sel })}`;
  return `${pc() ? `<header class="topo"><button class="ib" data-a="ir-hoje" aria-label="Ir para hoje"><span class="cal-ic">${+hoje.slice(8)}</span></button>
      ${navMes('mes', ym)}<a class="ib" href="#horizonte" aria-label="Horizonte de saldos">${ic('grade')}</a></header>` : ''}
    <div id="sinc" class="sinc"></div>
    ${montarSaldos()}`;
  function montarSaldos() {
    const n = colunas(); const inicio = blocoInicio(ym, dias, sel) + blocoProximos(sel); const rotina = avisosRotina(); const gastos = blocoGastos(ym, sel);
    if (n === 1) return inicio + (urgente ? avisos : '') + rotina + lista + (urgente ? '' : avisos) + gastos + grafico;
    if (pc()) return n === 3 ? principalELado(lista, inicio + rotina + avisos, grafico + gastos) : principalELado(lista, inicio + rotina + avisos + grafico + gastos);
    return n === 3 ? emColunas(inicio + rotina + avisos, lista, gastos + grafico) : emColunas(inicio + rotina + avisos + gastos, lista + grafico);
  }
}
/** Como o respiro se divide entre os porquinhos, para o aviso. */
const textoPartes = (P) => (P.length > 1 ? `Dividindo: ${P.map((x) => `<b>${brl(x.valor)}</b> em ${esc(nomePq(x.id))}`).join(', ')}. Toque para guardar.` : 'Toque para guardar.');
/** ", devolvendo em 30/03": cada data abre a devolução. */
function linkVolta(ls) { const m = new Map(); for (const l of ls) if (l.tipo === 'resgate') for (const x of A.pares.get(l.id) || []) if (!m.has(x.l.data)) m.set(x.l.data, x.l.id); return m.size ? `, devolvendo em ${[...m].sort().map(([d, id]) => `<button type="button" class="lk" data-editar="${esc(id)}">${ddmmA(d)}</button>`).join(' e ')}` : ''; }
function avisosHtml(C) {
  const out = [];
  for (const c of cartoesAtivos()) { const s = C.situacaoColchao(c.id); if (s?.f && s.falta > 0.004 && s.f.situacao !== 'aberta') out.push(`<div class="aviso av"><span class="ico">${ic('cartao')}</span><span><b>Falta ${brl(s.falta)} de ${esc(s.nome)}</b> para a fatura ${esc(nomeCurtoCartao(c.id))}, que vence em ${ddmm(s.f.vencimento)}. <button class="btn mini" data-ir="#cartoes" data-ver-cartao="${esc(c.id)}">ver</button></span></div>`); }
  const hojeAuto = (A.socorroAuto || []).filter((l) => l.data <= A.hoje);
  const proxAuto = (A.socorroAuto || []).filter((l) => l.data > A.hoje && l.tipo === 'resgate');
  if (hojeAuto.length) out.push(`<div class="aviso av"><span class="ico">${ic('porco')}</span><span><b>Socorro de hoje:</b> ${hojeAuto.map((l) => `${l.tipo === 'resgate' ? 'retirar' : 'devolver'} ${brl(l.valor)} ${l.tipo === 'resgate' ? 'de' : 'para'} ${esc(nomePq(l.porquinho_id))}`).join(', ')}${linkVolta(hojeAuto)}. <button class="btn mini pri" data-a="socorro-feito">Fiz no banco</button></span></div>`);
  else if (proxAuto.length) { const d0 = proxAuto[0].data; const doDia = proxAuto.filter((l) => l.data === d0);
    out.push(`<div class="aviso"><span class="ico">${ic('porco')}</span><span><b>Socorro automático</b> em ${ddmm(d0)}: retirar ${doDia.map((l) => `${brl(l.valor)} de ${esc(nomePq(l.porquinho_id))}`).join(' + ')}${linkVolta(doDia)}${A.ui.soReal ? '' : ', contando as previsões'}.${A.socorroSem ? ` ${textoSemVoltar()}` : ''}${A.atrapalha ? ' <button class="btn mini" data-a="atrapalha">Ver o que impede</button>' : ''}</span></div>`); }
  const lim = limiteContas(A.E);
  if (lim > 0) {
    const uh = usoLimite(C, A.hoje, true);
    if (uh.uso > 0.004) out.push(`<div class="aviso av"><span class="ico">${ic('banco')}</span><span><b>Usando ${brl(uh.uso)} do limite da conta</b> (resta ${brl(uh.resta)}). Enquanto o saldo estiver negativo, o banco cobra juros e IOF.</span></div>`);
    else { const pj = saldoDiario(C, addDias(A.hoje, 1), addMeses(A.hoje, 3)); const i = pj.findIndex((d) => d.saldo < -0.004);
      if (i >= 0) { let j = i; let pior = pj[i]; while (j < pj.length && pj[j].saldo < -0.004) { if (pj[j].saldo < pior.saldo) pior = pj[j]; j++; }
        if (pior.saldo >= -lim - 0.004) out.push(`<div class="aviso"><span class="ico">${ic('banco')}</span><span><b>Entra no limite da conta em ${ddmm(pj[i].data)}</b>: usa até ${brl(-pior.saldo)} de ${brl(lim)}${j < pj.length ? ` e volta ao positivo em ${ddmm(pj[j].data)}` : ''}.</span></div>`); } }
  }
  const so = A.E.config.socorro?.auto ? { precisa: false } : socorro(C); // automático ligado: o plano automático substitui a sugestão
  const auto = !!A.E.config.socorro?.auto; const falta = auto && A.socorroFalta;
  // guardar e ficar negativo: antes de tirar dos porquinhos, o caminho é mudar a data do que vai ser guardado
  const vermelho = A.ui.aGuardar !== false && temAGuardar(A.E, A.hoje) && saldoDiario(C, A.hoje, addMeses(A.hoje, 3)).some((d) => d.saldo < -0.004); const rd = so.precisa || vermelho ? redistribuirEconomias(C) : null;
  if (rd && rd.mudou && rd.menorAntes.saldo < -0.004 && rd.menorDepois.saldo > rd.menorAntes.saldo + 0.01) out.push(`<button class="aviso av" data-a="redistribuir"><span class="ico">${ic('porco')}</span><span>${sobrio() ? `<b>O que você vai guardar deixa o saldo em ${brl(rd.menorAntes.saldo)}</b><br>Em ${ddmmA(rd.menorAntes.data)}. Redistribuindo, o pior fica em ${brl(rd.menorDepois.saldo)}.` : `<b>O que você vai guardar</b> deixa o saldo negativo (pior: ${brl(rd.menorAntes.saldo)} em ${ddmmA(rd.menorAntes.data)}). Toque para guardar nas próximas entradas: o pior saldo fica em ${brl(rd.menorDepois.saldo)}.`}</span></button>`);
  if (falta && !(rd?.mudou && rd.menorDepois.saldo > -0.004)) out.push(`<button class="aviso neg" data-ir="#economias"><span class="ico">${ic('boia')}</span><span>${sobrio() ? `<b>O socorro não cobre ${brl(falta.falta)}</b><br>O saldo chega a ${brl(falta.pior.saldo)} em ${ddmm(falta.pior.data)}.` : `<b>O socorro automático não cobre tudo:</b> ${A.socorroAuto.length ? 'mesmo com o plano, ' : 'os porquinhos não têm saldo, e '}o saldo chega a ${brl(falta.pior.saldo)} em ${ddmm(falta.pior.data)}. Faltam ${brl(falta.falta)}.`}</span></button>`);
  if (so.precisa && so.coberto > 0) out.push(`<button class="aviso neg" data-ir="#economias"><span class="ico">${ic('boia')}</span><span>${sobrio() ? `<b>O saldo ${so.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmm(so.retirada)}</b><br>${so.falta ? `Os porquinhos cobrem parte; faltam ${brl(so.falta)}.` : `Dá para cobrir com ${brl(so.coberto)} dos porquinhos${so.devolucao ? ` e devolver em ${ddmm(so.devolucao)}` : ''}.`}` : `<b>Socorro:</b> o saldo ${so.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmm(so.retirada)}. ${so.falta ? 'Os porquinhos cobrem parte' : 'Dá para cobrir'} com ${so.etapas.filter((e) => e.coberto > 0).map((e) => `${brl(e.coberto)} em ${ddmm(e.data)}`).join(' + ')}${so.devolucao ? ` e devolver em ${ddmm(so.devolucao)}` : ''}${so.falta ? `; ainda faltam ${brl(so.falta)}` : ''}.`}</span></button>`);
  else if (so.precisa) out.push(`<button class="aviso neg" data-ir="#horizonte"><span class="ico">${ic('alerta')}</span><span><b>O saldo ${so.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmm(so.retirada)}</b> (pior: ${brl(so.pior.saldo)} em ${ddmm(so.pior.data)}).</span></button>`);
  const rs = respiro(C);
  if (rs.valor > 0) out.push(`<button class="aviso pos" data-a="guardar-respiro"><span class="ico">${ic('fluxo')}</span><span>${sobrio() ? `<b>Dá para guardar ${brl(rs.valor)}${rs.ehHoje ? '' : ` a partir de ${ddmm(rs.data)}`}</b><br>${A.ui.aGuardar === false && temAGuardar(A.E, A.hoje) ? 'Sem contar o que já está agendado.' : ((P) => (P.length > 1 ? P.map((x) => `${brl(x.valor)} em ${esc(nomePq(x.id))}`).join(', ') : `Sem ficar abaixo de ${brl(rs.colchao)} em ${rs.meses} meses.`))(partesRespiro(C, rs.valor))}` : `<b>Respiro:</b> dá para guardar ${brl(rs.valor)} ${rs.ehHoje ? 'hoje' : `a partir de ${ddmm(rs.data)}`} sem o saldo ficar abaixo de ${brl(rs.colchao)} nos próximos ${rs.meses} meses${A.ui.aGuardar === false && temAGuardar(A.E, A.hoje) ? ', sem contar o que já está agendado' : ''}. ${textoPartes(partesRespiro(C, rs.valor))}`}</span></button>`);
  return out.length ? `<div class="avisos">${out.join('')}</div>` : '';
}

// ------------------------------------------------------------------ horizonte de saldos
const mesesHz = () => Math.max(3, Math.min(12, Math.floor((larguraUtil() - 40) / 130)));
function telaHorizonte() {
  const C = A.C; const ini = A.ui.hzIni; const hoje = A.hoje;
  const nM = mesesHz();
  const meses = Array.from({ length: nM }, (_, i) => somaMes(ini, i));
  const serie = saldoDiario(C, `${ini}-01`, fimDoMes(meses[nM - 1]), contasSel());
  const porData = new Map(serie.map((d) => [d.data, d.saldo]));
  const corH = (v) => corSaldo(v, contasSel()); // dentro do limite da conta: amarelo
  const col = (ym) => {
    const n = diasNoMes(+ym.slice(0, 4), +ym.slice(5));
    let h = `<div class="col"><div class="mh${ym === ymDe(hoje) ? ' atual' : ''}">${mesCurto(ym)}</div>`;
    for (let d = 1; d <= 31; d++) {
      if (d > n) { h += '<div class="lin vz"><span></span><span></span></div>'; continue; }
      const iso = `${ym}-${pad2(d)}`; const s = porData.get(iso) ?? 0;
      h += `<button class="lin${corH(s) ? ` ${corH(s)}` : ''}${iso === hoje ? ' hoje' : ''}" data-dia="${iso}" style="border:0;border-bottom:1px solid var(--linha);padding:0;width:100%;font:inherit;color:inherit;background:none"><span>${d}</span><span>${curto(s)}</span></button>`;
    }
    return h + '</div>';
  };
  const menor = serie.reduce((m, d) => (!m || d.saldo < m.saldo ? d : m), null);
  return `<header class="topo"><button class="ib" data-voltar aria-label="Voltar">${ic('voltar')}</button><h1>horizonte</h1>${pc() ? `<button class="ib" data-hz="-1" aria-label="Meses anteriores">${ic('esq')}</button><button class="ib" data-hz="1" aria-label="Próximos meses">${ic('dir')}</button>` : ''}</header>
    <div id="sinc" class="sinc"></div>
    <p class="txt" style="padding-top:10px">Saldo previsto no fim de cada dia, somando suas contas. Menor saldo do período: <b class="${menor ? corH(menor.saldo) : ''}">${menor ? brl(menor.saldo) : '—'}</b>${menor ? ` em ${ddmm(menor.data)}${corH(menor.saldo) === 'lim' ? ', dentro do limite da conta' : ''}` : ''}.</p>
    ${graficoPrevisto('horizonte', serie, { sel: contasSel() })}
    <div class="hz" style="grid-template-columns:repeat(${nM},1fr)">${meses.map(col).join('')}</div>`;
}

// ------------------------------------------------------------------ totais
function telaTotais() {
  const C = A.C; const ym = A.ui.totMes;
  const t = totaisMes(C, ym);
  const pctEco = Math.round(t.economizado * 100);
  const cats = porCategoria(C, ym);
  const orc = A.E.orcamento.filter((o) => o.mes === ym);
  const gastoCat = Object.fromEntries(cats.map((c) => [c.categoria, c.valor]));
  const mov = [['entrada', t.entradas], ['saida', t.saidas], ['diario', t.diarios], ['economia', t.economias], ['cartao', t.cartao]];
  const mapa = mapaGastos(ym);
  const conta = (letras, palavras) => (sobrio() ? `<span class="formula">${palavras}</span>` : letras);
  const calculos = `<div class="sec">Cálculos do mês</div>
    <div class="lista">
      <button class="calc" data-a="explicar" data-k="performance"><span class="tx"><b>${sobrio() ? 'sobra do mês' : 'performance'}</b>${conta(`<span class="formula">${dotTipo('entrada')}−${dotTipo('saida')}−${dotTipo('diario')}−${dotTipo('economia')}−${dotTipo('cartao')}${t.previsao ? '− previsão' : ''}</span>`, `entradas menos tudo o que sai${t.previsao ? ', com a previsão' : ''}`)}</span>
        <span class="vl"><b class="${t.performance < 0 ? 'neg' : t.performance > 0 ? 'pos' : ''}">${brl(t.performance)}</b><small>${t.performance > 0.004 ? 'sobrando' : t.performance < -0.004 ? 'faltando' : 'zerado'}</small></span></button>
      <a class="calc" href="#economias" style="color:inherit;text-decoration:none"><span class="tx"><b>economizado</b><span class="formula">${dotTipo('economia')}<span class="trilho"><i style="width:${Math.max(0, Math.min(100, pctEco))}%"></i></span>${dotTipo('entrada')}</span></span>
        <span class="vl"><b>${pctEco}%</b><small>${t.guardado > 0 ? brl(t.guardado) + ' guardados' : 'nada guardado'}${t.aGuardar > 0.004 ? ` · ${brl(t.aGuardar)} a guardar` : ''}</small></span></a>
      <button class="calc" data-a="explicar" data-k="custo"><span class="tx"><b>custo de vida</b>${conta(`<span class="formula">${dotTipo('saida')}+${dotTipo('diario')}+${dotTipo('cartao')}${t.previsao ? '+ previsão' : ''}</span>`, `saídas, diários e cartão${t.previsao ? ', com a previsão' : ''}`)}</span>
        <span class="vl"><b>${brl(t.custoVida)}</b><small>${t.entradas ? Math.round((t.custoVida / t.entradas) * 100) + '% das entradas' : ''}</small></span></button>
      <button class="calc" data-a="explicar" data-k="diario"><span class="tx"><b>diário médio</b>${conta(`<span class="formula">${dotTipo('diario')} / ${t.diasPassados} dias</span>`, `média de ${t.diasPassados} dia${t.diasPassados === 1 ? '' : 's'}`)}</span>
        <span class="vl"><b>${brl(t.diarioMedio)}</b><small>últimos 90 dias: ${brl(t.mediaDiaria)}/dia</small></span></button>
    </div>`;
  const movimentos = `<div class="sec">Movimentações do mês</div>
    <div class="lista">${mov.map(([tp, v]) => `<a class="item" href="#lancamentos?tipo=${tp}&mes=${ym}">${bolinha(tp, true)}<span class="tx"><b>${TIPOS[tp].plural}</b></span><span class="vl">${brl(v)}</span></a>`).join('')}
      ${t.rendimentos ? `<a class="item" href="#lancamentos?tipo=rendimento&mes=${ym}">${bolinha('rendimento', true)}<span class="tx"><b>rendimentos</b></span><span class="vl pos">${brl(t.rendimentos)}</span></a>` : ''}
      <a class="item" href="#lancamentos?mes=${ym}"><span class="bol p" style="--c:var(--txt2)">${ic('lista')}</span><span class="tx"><b>ver todas</b></span><span class="chev">›</span></a></div>`;
  const previsto = `${t.previsao ? `<div class="sec">Previsto para o resto do mês</div><div class="lista">
      ${t.prevDiario ? `<div class="item">${bolinha('diario', true)}<span class="tx"><b>diários previstos</b><small>média de ${brl(t.mediaDiaria)} por dia × ${t.diasRestantes} dia(s)</small></span><span class="vl">${brl(t.prevDiario)}</span></div>` : ''}
      ${t.prevCartao ? `<div class="item">${bolinha('cartao', true)}<span class="tx"><b>compras previstas no cartão</b><small>média dos últimos 90 dias, sem parcelas nem repetições</small></span><span class="vl">${brl(t.prevCartao)}</span></div>` : ''}
      ${t.prevOrcamento ? `<div class="item">${ic('alvo')}<span class="tx"><b>orçamento ainda a gastar</b><small>orçado − lançado em cada categoria</small></span><span class="vl">${brl(t.prevOrcamento)}</span></div>` : ''}
      </div><p class="txt">Essas previsões entram no saldo projetado, no horizonte e no socorro, e diminuem conforme você lança os gastos reais. <a href="#previsoes">Ajustar previsões</a></p>` : ''}`;
  const acoes = `${orc.filter((o) => !gastoCat[o.categoria]).length ? `<p class="txt">Orçado sem gastos ainda: ${orc.filter((o) => !gastoCat[o.categoria]).map((o) => `${esc(o.categoria)} (${brl(o.valor)})`).join(', ')}.</p>` : ''}
    <div class="acoes"><button class="btn mini" data-fe="abrir" data-v="${ym}">Fechamento</button><a class="btn mini" href="#orcamento">Orçamento</a><a class="btn mini" href="#dfc">Mês a mês (DFC)</a><a class="btn mini" href="#analise">Análise</a></div>`;
  const n = colunas(); const faturas = blocoFaturas(ym);
  if (n === 1 && sobrio()) { const miolo = (h) => h.replace(/^\s*<div class="sec">[^<]*<\/div>/, ''); // celular: só o número de cada grupo; toca e abre
    return `<div id="sinc" class="sinc"></div>${mapa}<div class="dobs">${dobra('calc', 'Cálculos do mês', `<span class="${t.performance < 0 ? 'neg' : 'pos'}">${brl(t.performance)}</span>`, miolo(calculos))}${dobra('mov', 'Movimentações', `entraram ${brl(t.entradas)}`, miolo(movimentos))}${t.previsao ? dobra('prev', 'Previsto até o fim do mês', brl(t.previsao), miolo(previsto)) : ''}</div>${faturas}${acoes}`; }
  return `${pc() ? `<header class="topo"><button class="ib" data-a="tot-hoje" aria-label="Mês atual"><span class="cal-ic">${+A.hoje.slice(8)}</span></button>${navMes('totMes', ym)}<a class="ib" href="#dfc" aria-label="Mês a mês">${ic('grade')}</a></header>` : ''}
    <div id="sinc" class="sinc"></div>
    ${n === 1 ? mapa + calculos + movimentos + previsto + faturas + acoes : n === 3 ? (pc() ? principalELado : emColunas)(mapa + previsto, calculos + movimentos, faturas + acoes) : pc() ? principalELado(mapa + calculos + movimentos + previsto, faturas + acoes) : emColunas(mapa + calculos + previsto, faturas + movimentos + acoes)}`;
}

// ------------------------------------------------------------------ mês a mês (DFC simplificado)
function telaDfc() {
  const C = A.C; const fim = A.ui.totMes; const prim = C.todos.map((l) => ymDe(l.data)).sort()[0] || fim;
  const nM = Math.max(6, Math.min(12, Math.floor((larguraUtil() - 220) / 82))); const meses = Array.from({ length: nM }, (_, i) => somaMes(fim, i - (nM - 1))).filter((m) => m >= prim);
  const T = meses.map((m) => totaisMes(C, m));
  const lin = (rot, k, cls = '') => `<tr class="${cls}"><td>${rot}</td>${T.map((t) => `<td class="n ${k === 'performance' ? (t[k] < 0 ? 'neg' : 'pos') : ''}">${curto(t[k])}</td>`).join('')}</tr>`;
  const cats = new Map();
  meses.forEach((m, i) => { for (const c of porCategoria(C, m)) { if (!cats.has(c.categoria)) cats.set(c.categoria, new Array(meses.length).fill(0)); cats.get(c.categoria)[i] = c.valor; } });
  const catsOrd = [...cats.entries()].sort((a, b) => b[1].reduce((x, y) => x + y, 0) - a[1].reduce((x, y) => x + y, 0));
  return `${topoVoltar('mês a mês', pc() ? navMes('totMes', fim) : '')}
    <p class="txt" style="padding-top:10px">Os ${meses.length} meses até ${mesCurto(fim)}, pelo dia de cada lançamento (cartão pela data da compra). Valores resumidos (mil = milhares de reais).</p>
    <div class="tabela-wrap"><table class="tabela"><thead><tr><th></th>${meses.map((m) => `<th class="n">${mesCurto(m)}</th>`).join('')}</tr></thead><tbody>
      ${lin('Entradas', 'entradas')}${lin('Saídas', 'saidas')}${lin('Diários', 'diarios')}${lin('Cartão', 'cartao')}${lin('Economias (líquido)', 'economias')}${lin('Previsão de diários', 'previsao')}${lin(sobrio() ? 'Sobra do mês' : 'Performance', 'performance', 'tot')}
      <tr><td colspan="${meses.length + 1}" style="color:var(--mut);font-size:12px;padding-top:16px">gastos por categoria (saídas + diários + cartão)</td></tr>
      ${catsOrd.map(([c, v]) => `<tr><td>${esc(c)}</td>${v.map((x) => `<td class="n">${x ? curto(x) : '—'}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}

// ------------------------------------------------------------------ economias / porquinhos
// ------------------------------------------------------------------ menu
const MENU_SUB = { lancamentos: 'buscar, filtrar, repetições', cartoes: 'fatura atual, próximas, pagar', contas: 'saldos e saldo inicial', devem: 'compras divididas', orcamento: 'limite por categoria', analise: 'o que merece atenção, categorias', sync: 'OneDrive, Excel, backup', config: 'salário, respiro e previsões' };
function telaMenu() {
  const it = (h, e, b, s) => `<a href="#${h}"><span class="e">${ic(e)}</span><b>${b}</b><small>${s}</small></a>`;
  return `<header class="topo"><h1 style="padding-left:6px">menu</h1></header><div id="sinc" class="sinc"></div>
    <div class="menu-g">
      ${deckFin().map((x) => it(x[0], x[2], x[1][0].toUpperCase() + x[1].slice(1), MENU_SUB[x[0]] || '')).join('')}
    </div>
    <p class="txt">Os dados ficam neste aparelho e no seu arquivo de sincronização. Nada é enviado para servidores.</p>`;
}

// ------------------------------------------------------------------ cartões e faturas
const CORES_CARTAO = [['#7A5CD6', 'roxo'], ['#D9822B', 'laranja'], ['#2E8FCC', 'azul'], ['#2A9D78', 'verde'], ['#D64F6F', 'rosa'], ['#5B6B8C', 'grafite']];
const ehDaPaleta = (h) => CORES_CARTAO.some(([x]) => x.toLowerCase() === String(h || '').toLowerCase());
function corCartao(c, i = 0) {
  if (c.cor && (c.cor_livre || ehDaPaleta(c.cor))) return c.cor; // cores antigas (muito vivas, sem cor_livre) dão lugar à paleta do app; a que o dono escolheu na paleta livre vale
  const n = norm(c.nome || '');
  if (n.includes('nubank') || n.includes(' nu')) return '#7A5CD6';
  if (n.includes('itau')) return '#D9822B';
  if (n.includes('mercado')) return '#2E8FCC';
  if (n.includes('sofisa') || n.includes('inter')) return '#2A9D78';
  if (n.includes('santander') || n.includes('bradesco')) return '#D64F6F';
  return i < 0 ? null : CORES_CARTAO[i % CORES_CARTAO.length][0];
}

// ------------------------------------------------------------------ contas
function telaContas() {
  const C = A.C;
  return `${topoVoltar('contas', `<button class="ib" data-a="nova-conta" aria-label="Nova conta">${ic('mais')}</button>`)}
    <div class="lista larga" style="margin-top:8px">${A.E.contas.map((c) => `<button class="item" data-editar-conta="${esc(c.id)}"><span class="bol" style="--c:${esc(c.cor || 'var(--t-neutro)')}">${esc((c.nome || '?')[0])}</span>
      <span class="tx"><b>${esc(c.nome)}${c.principal ? ' <span class="tag">principal</span>' : ''}${c.ativo === false ? ' <span class="tag">inativa</span>' : ''}</b><small>saldo inicial ${brl(c.saldo_inicial || 0)}${c.data_inicial ? ` em ${ddmmaa(c.data_inicial)}` : ''}${Number(c.limite) > 0 ? ` · limite ${brl(c.limite)}` : ''}</small></span>
      <span class="vl">${brl(C.saldoConta(c.id, A.hoje, true))}<small>${C.guardadoConta(c.id) > 0.004 ? `mais ${brl(C.guardadoConta(c.id))} de colchão` : `previsto hoje ${brl(C.saldoConta(c.id, A.hoje))}`}</small></span></button>`).join('') || ''}</div>
    ${A.E.contas.length ? '' : `<div class="vazio"><div class="ic">${ic('banco')}</div>Crie sua conta principal (onde caem salário e boletos).<br><br><button class="btn pri" data-a="nova-conta">Criar conta</button></div>`}
    <div class="acoes"><button class="btn pri" data-fe="conferir">${ic('ok')} Conferir com o banco</button></div>
    <p class="txt">Para acertar o saldo de uma data, use um <b>ajuste de saldo</b> (você informa o saldo real e o app calcula a diferença).</p>
    <div class="acoes"><button class="btn" data-a="novo-tipo" data-tipo="ajuste">${dotTipo('ajuste')} Ajustar saldo</button><button class="btn" data-a="novo-tipo" data-tipo="transferencia">${dotTipo('transferencia')} Transferir</button></div>`;
}

// ------------------------------------------------------------------ categorias e tags
function telaCategorias() {
  const div = divergencias(A.E);
  const uso = (cat) => A.E.lancamentos.filter((l) => l.categoria === cat).length;
  const grupo = (g, rot) => `<div class="sec">${rot}</div><div class="lista larga">${categoriasDe(A.E, g === 'entrada' ? 'entrada' : 'saida').map((c) => `<div class="item"><button type="button" class="cat-ic cat-tr" style="--c:${visualCat(c).cor}" data-cat-ic="${esc(c)}" aria-label="Trocar o ícone de ${esc(c)}">${ic(visualCat(c).ic)}</button><button class="cat-nm" data-cat="${esc(c)}" data-g="${g}"><span class="tx"><b>${esc(c)}</b><small>${uso(c)} lançamento(s)</small></span><span class="chev">›</span></button></div>`).join('')}</div>`;
  const tags = todasTags(A.E);
  return `${topoVoltar('categorias e tags')}
    ${div.length ? `<div class="sec">Descrições com categorias diferentes (${div.length})</div><p class="txt">Descrições iguais ou parecidas deveriam ter a mesma categoria. Toque para padronizar com a mais usada.</p>
      <div class="lista larga">${div.slice(0, 30).map((d, i) => `<button class="item" data-div="${i}"><span class="tx"><b>${esc(d.nome)}</b><small>${d.cats.map(([c, n]) => `${esc(c)} (${n})`).join(' · ')}</small></span><span class="btn mini">padronizar</span></button>`).join('')}</div>` : ''}
    <p class="txt">Toque no ícone para trocar o desenho e a cor, ou no nome para renomear.</p>${grupo('saida', 'categorias de gastos')}${grupo('entrada', 'categorias de entradas')}
    <div class="acoes"><button class="btn" data-a="nova-cat">Nova categoria</button></div>
    <div class="sec">Tags</div>${tags.length ? `<div class="chips">${tags.map((t) => `<a class="chip" href="#lancamentos?q=${encodeURIComponent('#' + t)}" data-tag="${esc(t)}">#${esc(t)}</a>`).join('')}</div>` : '<p class="txt">Sem tags ainda. Use tags para marcar viagens, projetos ou pessoas (ex.: #viagem-rio).</p>'}`;
}

// ------------------------------------------------------------------ análise
function telaAnalise() {
  const C = A.C; const ym = ymDe(A.hoje); const ant = [1, 2, 3].map((i) => somaMes(ym, -i));
  const achados = [];
  const t = totaisMes(C, ym);
  const so = socorro(C);
  if (so.precisa) achados.push(['neg', so.limite ? 'Limite da conta estourado à frente' : 'Saldo negativo à frente', `O saldo previsto ${so.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmm(so.retirada)}, chegando a ${brl(so.pior.saldo)} em ${ddmm(so.pior.data)}.${so.devolucao ? '' : ' Ele não volta ao positivo nos próximos meses: as saídas fixas e de cartão estão maiores que as entradas.'}`, '#economias']);
  const atras = C.todos.filter((l) => l._atrasado && !l.virtual);
  if (atras.length) achados.push(['av', 'Lançamentos atrasados', `${atras.length} lançamento(s) com data passada ainda sem baixa. Se já foram pagos, marque; se não, ajuste a data.`, '#lancamentos?f=atrasados']);
  const venc = C.faturas.filter((f) => f.situacao === 'vencida');
  if (venc.length) achados.push(['neg', 'Faturas vencidas', venc.map((f) => `${nomeCartao(f.cartao_id)} ${mesCurto(f.ref)} (${brl(f.devedor)})`).join(', ') + '. Se já pagou, registre o pagamento na tela de cartões.', '#cartoes']);
  if (t.entradas && t.cartao / t.entradas > 0.5) achados.push(['av', 'Cartão pesado', `As compras no cartão deste mês são ${Math.round((t.cartao / t.entradas) * 100)}% das entradas.`, '#cartoes']);
  const cats = porCategoria(C, ym); const media = {};
  for (const m of ant) for (const c of porCategoria(C, m)) media[c.categoria] = (media[c.categoria] || 0) + c.valor / 3;
  for (const c of cats.slice(0, 8)) { const m = media[c.categoria] || 0; if (m > 50 && c.valor > m * 1.3) achados.push(['av', `${c.categoria} acima do normal`, `${brl(c.valor)} neste mês contra média de ${brl(m)} nos 3 meses anteriores (+${Math.round((c.valor / m - 1) * 100)}%).`, `gasto:${c.categoria}`]); }
  const orc = A.E.orcamento.filter((o) => o.mes === ym);
  for (const o of orc) { const g = cats.find((c) => c.categoria === o.categoria)?.valor || 0; if (g > o.valor) achados.push(['neg', `Orçamento estourado: ${o.categoria}`, `${brl(g)} de ${brl(o.valor)}.`, `gasto:${o.categoria}`]); }
  const fixos = A.E.series.filter((s) => !s.congelada && (!s.fim || s.fim >= A.hoje) && ['saida', 'cartao'].includes(s.tipo));
  const totFix = fixos.reduce((a, s) => a + (s.freq === 'anual' ? s.valor / 12 : s.valor), 0);
  const entFix = A.E.series.filter((s) => !s.congelada && (!s.fim || s.fim >= A.hoje) && s.tipo === 'entrada').reduce((a, s) => a + s.valor, 0);
  if (fixos.length) achados.push([totFix > entFix * 0.6 && entFix ? 'av' : 'info', 'Gastos fixos', `${fixos.length} repetições somam ${brl(totFix)} por mês${entFix ? ` (${Math.round((totFix / entFix) * 100)}% das entradas fixas de ${brl(entFix)})` : ''}. Maiores: ${fixos.sort((a, b) => b.valor - a.valor).slice(0, 3).map((s) => `${s.descricao} ${brl(s.valor)}`).join(', ')}.`, '#repeticoes']);
  const div = divergencias(A.E);
  if (div.length) achados.push(['info', 'Categorias para padronizar', `${div.length} descrição(ões) aparecem com categorias diferentes.`, '#categorias']);
  const rs = respiro(C);
  if (rs.valor > 0) achados.push(['pos', 'Respiro para guardar', `Dá para guardar ${brl(rs.valor)} sem o saldo ficar abaixo de ${brl(rs.colchao)} nos próximos ${rs.meses} meses.`, '#economias']);
  const rj = reajustes(A.E, A.hoje); if (rj.length) achados.push(['av', 'Contas que subiram', `${rj.length === 1 ? 'Uma conta fixa ficou mais cara' : `${rj.length} aumentos em contas fixas`} nos últimos 12 meses: ${brl(rj.reduce((a, x) => a + x.ano, 0))} a mais por ano.`, 'reajustes']);
  if (!achados.length) achados.push(['pos', 'Tudo em ordem', 'Nada pedindo atenção agora.', '#saldos']);
  const cor = { neg: 'neg', av: 'av', pos: 'pos', info: '' };
  const fz = faseFinanceira(C);
  const FASES = [['saindo do sufoco', 'colocar o saldo previsto no azul'], ['fazendo sobrar', 'fechar os meses com performance positiva'], ['montando reserva', 'juntar 6 meses de custo de vida'], ['construindo patrimônio', 'usar o que sobra para os seus objetivos']];
  const passo = [
    `O saldo previsto fica negativo${fz.negativoEm ? ` em ${ddmm(fz.negativoEm)}` : ''} e os porquinhos não cobrem tudo (faltam ${brl(fz.falta)}). Próximo passo: cortar ou adiar gastos até o horizonte ficar positivo; use o "posso comprar?" antes de cada compra.`,
    `Nos últimos 3 meses, a performance média foi ${brl(fz.sobra)}. Próximo passo: reduzir o custo de vida (média de ${brl(fz.custo)} por mês) até sobrar todo mês.`,
    `Está sobrando ${brl(fz.sobra)} por mês em média. A reserva tem ${brl(fz.reserva)}, ou ${fz.mesesReserva.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mês(es) de custo de vida. Próximo passo: guardar o respiro até chegar a 6 meses (${brl(fz.custo * 6)}).`,
    `A reserva cobre ${fz.mesesReserva.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} meses de custo de vida. Próximo passo: separar porquinhos para objetivos e investir o que sobra.`][fz.n];
  const faseHtml = `<div class="fases">${FASES.map(([n], i) => `<div class="fase${i === fz.n ? ' atual' : i < fz.n ? ' feita' : ''}"><i>${i < fz.n ? ic('ok') : i + 1}</i><span>${n}</span></div>`).join('')}</div>
    <p class="txt"><b>Você está em: ${FASES[fz.n][0]}.</b> ${passo}</p>`;
  return `${topoVoltar('análise', `<a class="btn mini" href="#categorias" style="margin-left:auto">${ic('tag')} categorias e tags</a>`)}
    ${emColunas(`<div class="sec">Sua fase</div>${faseHtml}`, `<div class="sec">O que merece atenção</div><div class="avisos">${achados.map(([c, ti, tx, link]) => link === 'reajustes' ? `<button class="aviso ${cor[c]}" data-rj="abrir"><span><b>${ti}</b><br>${tx}</span></button>` : link.startsWith('gasto:') ? `<button class="aviso ${cor[c]}" data-gasto="${esc(link.slice(6))}" data-ym="${ym}"><span><b>${esc(ti)}</b><br>${esc(tx)}</span></button>` : `<a class="aviso ${cor[c]}" href="${link}" style="color:inherit;text-decoration:none"><span><b>${esc(ti)}</b><br>${esc(tx)}</span></a>`).join('')}</div>`)}`;
}

// ------------------------------------------------------------------ sincronizar
function telaSync() {
  const fs = Arquivo.suportaGravar; const h = Arquivo.handle; const od = Nuvem.cfg || {};
  const ult = A.sinc.ultimo ? `${ddmmaa(isoDe(A.sinc.ultimo))} ${pad2(A.sinc.ultimo.getHours())}:${pad2(A.sinc.ultimo.getMinutes())}` : 'nunca';
  const odHtml = !Nuvem.podeUsar()
    ? `<p class="txt">Disponível quando o app é aberto pelo endereço da internet (GitHub Pages) — aberto direto do disco o login da Microsoft não funciona. Neste computador, use o arquivo abaixo.</p>`
    : Nuvem.ativo()
      ? `<div class="lista"><div class="item">${ic('sync')}<span class="tx"><b>${esc(od.usuario || 'OneDrive conectado')}</b><small>${esc(od.caminho)} · sincroniza sozinho ao abrir, ao alterar e a cada 3 minutos</small></span></div></div>
        <div class="acoes"><button class="btn pri" data-a="od-sinc">Sincronizar agora</button>${typeof ONEDRIVE_PADRAO !== 'undefined' && ONEDRIVE_PADRAO?.clientId === od.clientId ? '<a class="btn" href="../config/#pasta">Mudar pasta</a>' : '<button class="btn" data-a="od-editar">Alterar</button>'}<button class="btn perigo" data-a="od-sair">Desconectar</button></div>`
      : od.clientId && typeof ONEDRIVE_PADRAO !== 'undefined' && ONEDRIVE_PADRAO?.clientId === od.clientId
        ? `<p class="txt">Entre uma vez com sua conta Microsoft e o app passa a ler e gravar o <b>${esc(od.caminho)}</b> sozinho, neste aparelho e nos outros.</p><div class="acoes"><button class="btn pri" data-a="od-entrar">${ic('sync')} Entrar no OneDrive</button></div>`
      : `<form data-form="onedrive" class="fs">
          <label>ID do aplicativo (client ID)<input name="clientId" value="${esc(od.clientId || '')}" placeholder="00000000-0000-0000-0000-000000000000" required autocomplete="off"></label>
          <label>Arquivo no OneDrive<input name="caminho" value="${esc(od.caminho || 'financas-novo/financas.json')}" required></label>
          <label>Tipo de conta<select name="autoridade"><option value="consumers"${od.autoridade !== 'common' && od.autoridade !== 'organizations' ? ' selected' : ''}>Pessoal (Outlook, Hotmail, Live)</option><option value="common"${od.autoridade === 'common' ? ' selected' : ''}>Pessoal ou trabalho/escola</option></select></label>
          <button class="btn pri largo">${od.clientId ? 'Entrar no OneDrive' : 'Salvar e entrar'}</button></form>
        <details class="como"><summary>Como conseguir o ID do aplicativo (uma vez, grátis)</summary>
          <p>1. Entre em <b>portal.azure.com</b> com sua conta Microsoft e procure <b>Registros de aplicativo</b> (App registrations) › <b>Novo registro</b>.</p>
          <p>2. Nome: Finanças. Tipos de conta: <b>Somente contas pessoais da Microsoft</b>. URI de redirecionamento: plataforma <b>Aplicativo de página única (SPA)</b> com o endereço deste app: <b>${esc(Nuvem.redirect())}</b></p>
          <p>3. Registre e copie o <b>ID do aplicativo (cliente)</b>. Cole aqui. Não precisa de segredo nem de cobrança.</p>
          <p>4. Se pedir permissões, são <b>Files.ReadWrite</b> e <b>offline_access</b> (o próprio login pede na primeira vez).</p>
          <p>Use o mesmo caminho de arquivo do PC (a pasta OneDrive\\financas-novo vira <b>financas-novo/financas.json</b>) para PC e celular usarem o mesmo arquivo.</p></details>`;
  const onde = `    <p class="txt" style="padding-top:12px">${Nuvem.ativo() ? 'Seus dados ficam neste aparelho e no <b>financas.json</b> do seu OneDrive, sincronizados sozinhos. Cada aparelho junta o arquivo com o que tem: o que foi alterado por último vence, e exclusões são respeitadas.' : 'Seus dados ficam neste aparelho e num arquivo <b>financas.json</b> na sua pasta do OneDrive. Cada aparelho junta o arquivo com o que tem: o que foi alterado por último vence, e exclusões são respeitadas.'}</p>
    ${Nuvem.podeUsar() || Nuvem.configurado() ? `<div class="sec">OneDrive automático</div>${odHtml}` : ''}
    ${fs && !Nuvem.ativo() ? `<div class="sec">Arquivo neste computador</div>
      ${h ? `<div class="lista"><div class="item">${ic('arquivo')}<span class="tx"><b>${esc(h.name || 'financas.json')}</b><small>${A.sinc.estado === 'reconectar' ? 'precisa de permissão de novo (o navegador pede a cada vez que abre)' : 'conectado: cada alteração é gravada no arquivo'}</small></span></div></div>
        <div class="acoes"><button class="btn pri" data-a="${A.sinc.estado === 'reconectar' ? 'reconectar' : 'sinc-agora'}">${A.sinc.estado === 'reconectar' ? 'Reconectar' : 'Sincronizar agora'}</button><button class="btn perigo" data-a="esquecer-arquivo">Desconectar</button></div>`
      : `<div class="acoes"><button class="btn" data-a="arq-existente">Usar arquivo existente</button><button class="btn" data-a="arq-novo">Criar financas.json</button></div>`}` : ''}
    <p class="txt">Última sincronização: <b>${ult}</b>${A.sinc.pendente ? ' · <b class="av">há alterações ainda não enviadas</b>' : ''}.</p>`;
  return topoVoltar('dados e sincronização') + emColunas(onde, `${blocoDados(Nuvem.ativo() || (Arquivo.suportaGravar && Arquivo.handle))}
    <details class="como"><summary>Conflitos e versões guardadas</summary><div class="sec">Conflitos resolvidos</div><div id="conflitos"><p class="txt">Carregando…</p></div>
    <div class="sec">Versões guardadas neste aparelho</div><div id="versoes"><p class="txt">Carregando…</p></div></details>`);
}
async function preencherSync() {
  const cs = (await Banco.ler('conflitos')) || []; A.conflitosNovos = 0; desenharSinc();
  const vs = (await Banco.ler('versoes')) || [];
  const elC = document.getElementById('conflitos'); const elV = document.getElementById('versoes');
  const desc = (r) => r ? `${r.descricao || r.nome || r.categoria || r.id}${r.valor !== undefined ? ' · ' + brl(r.valor) : ''}${r.data ? ' · ' + ddmm(r.data) : ''}` : '';
  if (elC) elC.innerHTML = cs.length ? `<p class="txt">O mesmo registro foi alterado no PC e no celular. Ficou a versão mais recente; toque em "usar a outra" se preferir a que foi descartada.</p><div class="lista">${cs.slice(0, 20).map((c, i) => `<div class="item"><span class="tx"><b>${esc(desc(c.ganhou))}</b><small>descartada: ${esc(desc(c.perdeu))} · ${ddmmaa(c.quando.slice(0, 10))}</small></span><button class="btn mini" data-conflito="${i}">usar a outra</button></div>`).join('')}</div>` : '<p class="txt">Nenhum conflito até agora.</p>';
  if (elV) elV.innerHTML = vs.length ? `<p class="txt">Fotografias automáticas: uma por dia (antes da primeira alteração) e antes de importar ou restaurar. Restaurar também atualiza os outros aparelhos.</p><div class="lista">${vs.map((v, i) => `<div class="item"><span class="tx"><b>${ddmmaa(v.quando.slice(0, 10))} ${new Date(v.quando).toTimeString().slice(0, 5)}</b><small>${esc(v.motivo)} · ${v.n} lançamento(s)</small></span><button class="btn mini" data-versao="${i}">restaurar</button></div>`).join('')}</div>` : '<p class="txt">Ainda não há versões (a primeira é guardada na primeira alteração do dia).</p>';
}

// ------------------------------------------------------------------ Excel, backup e importação (dentro de dados e sincronização)
function blocoDados(odAtivo) {
  return `<div class="sec">Excel</div>
    <p class="txt">CSV com ponto e vírgula (abre certo no Excel em português).</p>
    <div class="acoes"><button class="btn" data-exportar="lancamentos">Lançamentos</button><button class="btn" data-exportar="saldos">Saldo diário</button><button class="btn" data-exportar="faturas">Faturas</button><button class="btn" data-exportar="mensal">Mês a mês</button></div>
    <details class="como"${odAtivo ? '' : ' open'}><summary>Arquivo, backup e importação</summary>
      <p class="txt"><b>Juntar um arquivo</b> (financas.json de outro aparelho ou backup do app antigo): tudo é juntado sem duplicar. <b>Salvar arquivo</b> baixa uma cópia completa.</p>
      <div class="acoes"><label class="btn">${ic('upload')} Juntar arquivo<input type="file" accept=".json,application/json" data-a="juntar-arquivo" hidden></label><button class="btn" data-a="salvar-arquivo">${ic('download')} Salvar arquivo</button></div>
      <p class="txt"><b>Extrato ou fatura do banco</b> (print da tela, CSV ou OFX): o app mostra o que é novo e ignora o que você já lançou; a categoria vem de descrições parecidas.</p>
      <div class="acoes"><button class="btn" data-a="importar">${ic('foto')} Importar extrato ou fatura</button><button class="btn perigo" data-a="apagar-tudo">Apagar tudo neste aparelho</button></div></details>`;
}

// ------------------------------------------------------------------ previsões (deixar a projeção realista)
function telaPrevisoes() {
  const E = A.E; const c = E.config; const hoje = A.hoje;
  const L = semDeles(E, E.lancamentos.filter((l) => !l.cancelado));
  const M = mediasPrevisao(E, L, hoje);
  const semFixo = { ...E, config: { ...c, previsao_fixo: {} } };
  const Mc = mediasPrevisao(semFixo, L, hoje);
  const cartoes = E.cartoes.filter((k) => k.ativo !== false && !k.pagador);
  const linha = (k, nome, tipo, calc) => `<div class="prev-l">${bolinha(tipo, true)}<span class="tx"><b>${esc(nome)}</b><small>média: ${brl(M.mensal(calc))} por mês${(M.picos[k] || []).length ? `<br>gasta mais no dia ${M.picos[k].map((p) => `${p.dia} (+${curto(p.v)})`).join(', ')}` : ''}</small></span>
    <label class="prev-fixo"><span>fixo por mês</span><input name="fx::${esc(k)}" inputmode="decimal" placeholder="usar média" value="${Number(M.fixo[k]) > 0 ? fmtNum.format(M.fixo[k]) : ''}"></label></div>`;
  // maiores gastos da janela, agrupados pela descrição: um gasto solto vira "pontual"; um que se repete pode sair da média de vez
  const base = L.filter((l) => ['diario', 'cartao'].includes(l.tipo) && !l.serie_id && !l.parcela && !l.grupo && l.categoria !== 'Ajuste de fatura' && l.data > M.iniJ && l.data <= hoje);
  const grupos = new Map();
  for (const l of base) { const k = norm(l.descricao); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(l); }
  const cands = [...grupos.entries()].map(([k, ls]) => ({ k, ls, total: ls.reduce((a, l) => a + (Number(l.valor) || 0), 0) })).sort((a, b) => b.total - a.total).slice(0, 12);
  const cats = new Map();
  for (const l of L) if (['diario', 'cartao'].includes(l.tipo) && !l.serie_id && !l.parcela && l.data > M.iniJ && l.data <= hoje) { const k = l.categoria || 'Sem categoria'; cats.set(k, (cats.get(k) || 0) + (Number(l.valor) || 0)); }
  const catsOrd = [...cats.entries()].sort((a, b) => b[1] - a[1]);
  const totalMes = M.mensal(M.diaria + Object.values(M.porCartao).reduce((a, v) => a + v, 0));
  const quanto = `<p class="txt" style="padding-top:12px">O saldo previsto conta com o que você costuma gastar em diários e no cartão, sem repetições e parcelas (essas já estão lançadas). Hoje isso dá <b>${brl(totalMes)} por mês</b>, pelos últimos ${M.janela} dias. Deixe realista: marque gastos que não se repetem e, se preferir, defina um valor fixo.</p>
    <form data-form="previsoes" class="fs">
      <label class="check"><input type="checkbox" name="previsao_diario"${c.previsao_diario !== 'nenhuma' ? ' checked' : ''}> Prever diários</label>
      <label class="check"><input type="checkbox" name="previsao_cartao"${c.previsao_cartao !== false ? ' checked' : ''}> Prever compras no cartão</label>
      <label class="check"><input type="checkbox" name="previsao_dias"${c.previsao_dias !== false ? ' checked' : ''}> Se eu gasto mais sempre no mesmo dia do mês, prever nesse dia</label>
      <label class="check"><input type="checkbox" name="orcamento_na_projecao"${c.orcamento_na_projecao !== false ? ' checked' : ''}> Mês com orçamento: nas categorias com limite, usar o que falta gastar no lugar da média</label>
      <div class="sec" style="padding-left:0">Quanto prever por mês</div>
      <div class="prev-lista">${linha('diario', 'Diários', 'diario', Mc.calcD)}${cartoes.map((k) => linha(k.id, k.nome, 'cartao', Mc.calcC[k.id] || 0)).join('')}</div>
      ${catsOrd.length ? `<div class="sec" style="padding-left:0">Categorias fora da média</div><p class="mut" style="margin:0">Gastos que não são seus ou não se repetem (ex.: compras para a família reembolsadas).</p>
        <div class="chips">${catsOrd.map(([k, v]) => `<label class="chip chk${M.excl.includes(k) ? ' on' : ''}"><input type="checkbox" name="excl" value="${esc(k)}"${M.excl.includes(k) ? ' checked' : ''} hidden>${esc(k)} <small>${curto(v)}</small></label>`).join('')}</div>` : ''}
      <button class="btn pri largo">Salvar previsões</button></form>`;
  const maiores = `${cands.length ? `<div class="sec">Maiores gastos dos últimos ${M.janela} dias</div><p class="txt">Tire da média o que não vai se repetir (<b>pontual</b>) ou o que não é gasto seu, como compras para a família que são devolvidas (<b>fora da média</b>).</p>
      <div class="lista">${cands.map(({ k, ls, total }) => { const l = ls[0]; const fora = M.exclD.includes(k);
        return `<div class="item">${bolinha(l.tipo)}<span class="tx"><b>${esc(l.descricao)}${ls.length > 1 ? ` <span class="mut" style="font-weight:500">× ${ls.length}</span>` : ''}</b><small>${ls.length > 1 ? `${ls.length} vezes desde ${ddmm(ls.map((x) => x.data).sort()[0])}` : `${ddmm(l.data)} · ${esc(ondeDe(l))}`}${l.categoria ? ' · ' + esc(l.categoria) : ''}</small></span><span class="vl">${brl(total)}</span>
        ${ls.length > 1 ? `<button class="btn mini${fora ? ' pri' : ''}" data-fora-desc="${esc(k)}">${fora ? 'fora da média' : 'tirar da média'}</button>` : `<button class="btn mini${l.pontual ? ' pri' : ''}" data-pontual="${esc(l.id)}">${l.pontual ? 'pontual' : 'é pontual?'}</button>`}</div>`; }).join('')}</div>` : ''}`;
  return topoVoltar('previsões') + emColunas(quanto, maiores);
}

// ------------------------------------------------------------------ configurações
function telaConfig() {
  const c = A.E.config;
  return `${topoVoltar('configurações')}
    <form data-form="config" class="fs fs-col" style="padding-top:12px">${((geral, resp, soc) => (colunas() === 3 ? emColunas(geral, resp, soc) : emColunas(`<div class="fs-b">${geral}${resp}</div>`, soc)))(`<div class="fs-b">
      <a class="btn largo" href="../config/" style="text-decoration:none;color:var(--txt);display:flex;justify-content:center;gap:8px">${ic('config')} Tema, cores e conta</a>
      <div class="lado"><label>Dia do adiantamento<input name="dia_adiantamento" type="number" min="1" max="31" value="${c.dia_adiantamento}"></label><label>Dia do salário<input name="dia_salario" type="number" min="1" max="31" value="${c.dia_salario}"></label></div>
      <label class="check"><input type="checkbox" name="ajustar_dia_util"${c.ajustar_dia_util ? ' checked' : ''}> Salário em fim de semana: antecipar para sexta</label>
      <a class="btn largo" href="#previsoes" style="text-decoration:none;color:var(--txt);display:flex;justify-content:center;gap:8px">${ic('fluxo')} Ajustar previsões de gastos</a>
      <label>Repetições geradas para os próximos (meses)<input name="horizonte_meses" type="number" min="3" max="36" value="${c.horizonte_meses || 12}"></label>
      </div>`, `<div class="fs-b"><h3 style="margin:10px 0 0;font-size:15px">Respiro (avisar quando sobra para guardar)</h3>
      <label class="check"><input type="checkbox" name="r_ativo"${c.respiro.ativo ? ' checked' : ''}> Ativo</label>
      <div class="lado"><label>Avisar a partir de (R$)<input name="r_minimo" inputmode="decimal" value="${fmtNum.format(c.respiro.minimo || 0)}"></label><label>Colchão na conta (R$)<input name="r_colchao" inputmode="decimal" value="${fmtNum.format(c.respiro.colchao || 0)}"></label></div>
      <label>Olhar os próximos (meses)<input name="r_meses" type="number" min="1" max="12" value="${c.respiro.meses || 3}"></label>
      </div>`, `<div class="fs-b"><h3 style="margin:10px 0 0;font-size:15px">Socorro (quando o saldo fica negativo)</h3>
      <label class="check"><input type="checkbox" name="s_ativo"${c.socorro.ativo ? ' checked' : ''}> Sugerir retirar dos porquinhos e devolver depois</label>
      <label class="check"><input type="checkbox" name="s_auto"${c.socorro.auto ? ' checked' : ''}> <span><b>Automático:</b> quando o saldo <b>lançado</b> (sem previsões) ficar abaixo do mínimo, já planejar a retirada dos porquinhos no dia e a devolução no primeiro dia em que der. O plano não entra no saldo; para ver como fica, toque em "ver com o socorro"</span></label>
      <label>Dividir a retirada<select name="s_dividir"><option value="proporcional"${c.socorro.dividir !== 'igual' ? ' selected' : ''}>pelo saldo de cada porquinho</option><option value="igual"${c.socorro.dividir === 'igual' ? ' selected' : ''}>igual entre os porquinhos</option></select></label>
      <div class="lado"><label>Manter na conta no mínimo (R$)<input name="s_folga" inputmode="decimal" value="${fmtNum.format(c.socorro.folga || 0)}"></label>
        <label>Devolver<select name="s_devolver"><option value="fim_mes"${c.socorro.devolver !== 'cedo' ? ' selected' : ''}>no fim do mês</option><option value="cedo"${c.socorro.devolver === 'cedo' ? ' selected' : ''}>assim que der</option></select></label></div>
      ${A.E.porquinhos.filter((p) => !p.arquivado).length ? `<p>Porquinhos que nunca entram no socorro:</p>${A.E.porquinhos.filter((p) => !p.arquivado).map((p) => `<label class="check"><input type="checkbox" name="s_excl" value="${esc(p.id)}"${(c.socorro.excluir || []).includes(p.id) ? ' checked' : ''}> ${esc(p.nome)}</label>`).join('')}` : ''}
      </div>`)}
      <button class="btn pri largo">Salvar</button></form>
    <p class="txt">Versão ${VERSAO} · funciona sem internet depois de aberto uma vez.</p>`;
}
