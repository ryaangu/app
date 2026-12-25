const pc = () => window.matchMedia('(min-width: 1000px)').matches;
// =====================================================================================
//  Telas
// =====================================================================================
const ABAS = [
  { id: 'saldos', nome: 'saldos', ic: 'saldos' }, { id: 'totais', nome: 'totais', ic: 'totais' }, null,
  { id: 'economias', nome: 'economias', ic: 'porco' }, { id: 'menu', nome: 'menu', ic: 'menu' },
];
const contasSel = () => (A.ui.contas && A.ui.contas.length ? A.ui.contas : null);
function filtroContas() {
  if (A.E.contas.filter((c) => c.ativo !== false).length < 2) return '';
  const sel = contasSel();
  const nome = sel ? (sel.length === 1 ? nomeConta(sel[0]) : `${sel.length} contas`) : 'todas as contas';
  return `<div class="filtro-contas"><button class="sel-tipo" data-a="contas-sel">${ic('banco')} ${esc(nome)} ${ic('baixo', 'mini')}</button></div>`;
}
/** Linha do saldo previsto, sem grade nem eixos: rótulos em hoje, no menor saldo e no fim de cada mês. */
function graficoSaldo(dias, { altura = 160, largura } = {}) {
  if (!dias.length) return '';
  const W = largura || (pc() ? 640 : 360); const H = altura; const pt = 26; const pb = 22; const pl = 8; const pr = 8;
  const vals = dias.map((d) => d.saldo); const min = Math.min(...vals, 0); const max = Math.max(...vals, 0);
  const span = max - min || 1;
  const x = (i) => pl + (i / Math.max(1, dias.length - 1)) * (W - pl - pr);
  const y = (v) => pt + (1 - (v - min) / span) * (H - pt - pb);
  const pts = dias.map((d, i) => `${x(i).toFixed(1)},${y(d.saldo).toFixed(1)}`);
  // degraus (o saldo muda de um dia para o outro)
  let path = `M${pts[0]}`; for (let i = 1; i < dias.length; i++) path += ` H${x(i).toFixed(1)} V${y(dias[i].saldo).toFixed(1)}`;
  const z = y(0);
  const area = `${path} V${z.toFixed(1)} H${x(0).toFixed(1)} Z`;
  // rótulos
  const marcas = new Map();
  const add = (i, rot) => { if (i >= 0 && i < dias.length && !marcas.has(i)) marcas.set(i, rot); };
  const iH = dias.findIndex((d) => d.data === A.hoje); if (iH >= 0) add(iH, 'hoje'); add(0, ddmm(dias[0].data));
  let iMin = 0; dias.forEach((d, i) => { if (d.saldo < dias[iMin].saldo) iMin = i; }); add(iMin, 'menor');
  dias.forEach((d, i) => { if (d.data === fimDoMes(ymDe(d.data))) add(i, mesCurto(ymDe(d.data))); });
  add(dias.length - 1, ddmm(dias[dias.length - 1].data));
  const ord = [...marcas.entries()].sort((a, b) => a[0] - b[0]);
  const vis = []; for (const [i, r] of ord) { if (!vis.length || x(i) - x(vis[vis.length - 1][0]) > 58 || r === 'menor') { if (r === 'menor' && vis.length && x(i) - x(vis[vis.length - 1][0]) <= 54) vis.pop(); vis.push([i, r]); } }
  const rot = vis.map(([i, r]) => { const v = dias[i].saldo; const xx = Math.min(W - 30, Math.max(30, x(i))); const yy = y(v);
    return `<circle cx="${x(i).toFixed(1)}" cy="${yy.toFixed(1)}" r="3.2" class="${v < 0 ? 'gn' : 'gp'}"/><text x="${xx.toFixed(1)}" y="${(yy - 8).toFixed(1)}" text-anchor="middle" class="gv ${v < 0 ? 'neg' : ''}">${curto(v)}</text><text x="${xx.toFixed(1)}" y="${H - 5}" text-anchor="middle" class="gr">${r}</text>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="graf" role="img" aria-label="Saldo previsto">
    <defs><clipPath id="gneg"><rect x="0" y="${z.toFixed(1)}" width="${W}" height="${H}"/></clipPath><clipPath id="gpos"><rect x="0" y="0" width="${W}" height="${z.toFixed(1)}"/></clipPath></defs>
    <path d="${area}" class="ga-p" clip-path="url(#gpos)"/><path d="${area}" class="ga-n" clip-path="url(#gneg)"/>
    <path d="${path}" class="gl"/>${rot}</svg>`;
}
const rota = () => (location.hash.slice(1) || 'saldos').split('?')[0];

function render() {
  const r = rota();
  const telas = { saldos: telaSaldos, horizonte: telaHorizonte, totais: telaTotais, economias: telaEconomias, menu: telaMenu, lancamentos: telaLancamentos,
    cartoes: telaCartoes, contas: telaContas, repeticoes: telaRepeticoes, orcamento: telaOrcamento, categorias: telaCategorias, analise: telaAnalise,
    sync: telaSync, dados: telaSync, previsoes: telaPrevisoes, config: telaConfig, dfc: telaDfc };
  const fn = telas[r] || telaSaldos;
  const aba = ['horizonte'].includes(r) ? 'saldos' : ['saldos', 'totais', 'economias'].includes(r) ? r : 'menu';
  document.getElementById('raiz').innerHTML = `${fn()}`;
  if (['saldos', 'horizonte', 'totais', 'economias', 'cartoes', 'dfc'].includes(r)) {
    const sc = document.getElementById('sinc');
    if (sc) sc.insertAdjacentHTML('afterend', `<div class="vista-prev" role="group" aria-label="O que mostrar"><button class="${A.ui.soReal ? '' : 'on'}" data-a="vista-prev" data-v="0">${ic('fluxo')} com previsões</button><button class="${A.ui.soReal ? 'on' : ''}" data-a="vista-prev" data-v="1">${ic('ok')} só o lançado</button>${A.ui.soReal ? '' : '<span class="leg"><i></i><em>previsto</em></span>'}</div>${A.socorroAuto.length ? `<button class="vista-soc${A.ui.verSocorro ? ' on' : ''}" data-a="vista-soc" aria-pressed="${!!A.ui.verSocorro}">${ic('porco')} ${A.ui.verSocorro ? 'com o socorro' : 'ver com o socorro'}${A.ui.verSocorro ? ic('fechar') : ''}</button>` : ''}`);
  }
  document.getElementById('barra').innerHTML = ABAS.map((a) => a ? `<a href="#${a.id}" class="${a.id === aba ? 'ativo' : ''}">${ic(a.ic)}<span>${a.nome}</span></a>`
    : `<button class="mais" data-a="adicionar" aria-label="Adicionar">${ic('mais')}</button>`).join('');
  const L = [['saldos', 'saldos', 'Saldos'], ['horizonte', 'grade', 'Horizonte'], ['totais', 'totais', 'Totais'], ['economias', 'porco', 'Economias'], null,
    ['lancamentos', 'lista', 'Lançamentos'], ['cartoes', 'cartao', 'Cartões e faturas'], ['contas', 'banco', 'Contas'],
    ['orcamento', 'alvo', 'Orçamento'], ['analise', 'lampada', 'Análise'], null,
    ['sync', 'sync', 'Dados e sincronização'], ['config', 'config', 'Configurações']];
  const pai = { repeticoes: 'lancamentos', dfc: 'totais', categorias: 'analise', dados: 'sync', previsoes: 'config' }[r] || r;
  document.getElementById('lateral').innerHTML = `<div class="marca"><span class="logo"></span><b>Finanças</b></div>
    <button class="btn pri largo" data-a="adicionar">${ic('mais')} Adicionar</button>
    <nav>${L.map((x) => x ? `<a href="#${x[0]}" class="${x[0] === pai ? 'ativo' : ''}">${ic(x[1])}<span>${x[2]}</span></a>` : '<hr>').join('')}</nav>`;
  desenharSinc(); atualizarVivas();
  if (r === 'sync' || r === 'dados') preencherSync();
  const dh = document.querySelector('.dia.hoje');
  if (r === 'saldos' && dh && A.ui.rolarHoje) { A.ui.rolarHoje = false; dh.scrollIntoView({ block: 'center' }); }
}
const topoVoltar = (titulo, extra = '') => `<header class="topo"><button class="ib" data-voltar aria-label="Voltar">${ic('voltar')}</button><h1>${titulo}</h1>${extra}</header><div id="sinc" class="sinc"></div>`;
const navMes = (chave, ym) => `<div class="meio"><button class="ib" data-mes="${chave}" data-d="-1" aria-label="Mês anterior">${ic('esq')}</button><b>${mesCurto(ym)}</b><button class="ib" data-mes="${chave}" data-d="1" aria-label="Próximo mês">${ic('dir')}</button></div>`;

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
    if (!daConta(l, sel)) continue;
    if (ymDe(l.data) !== ym && ymDe(l._dia || l.data) !== ym) continue;
    const d = l.tipo === 'cartao' ? l.data : l._dia;
    if (ymDe(d) !== ym) continue;
    if (col !== 'todos' && l.tipo !== col && !(col === 'economia' && l.tipo === 'resgate')) continue;
    if (col === 'todos' && l.tipo === 'cartao') continue;
    const sinal = col === 'todos' ? (TIPOS[l.tipo].sinal || 0) : (l.tipo === 'resgate' ? -1 : 1);
    porDia.set(d, (porDia.get(d) || 0) + sinal * (Number(l.valor) || 0));
    if (partePrevista(l)) prevDia.set(d, (prevDia.get(d) || 0) + partePrevista(l));
  }
  const fimMes = dias[dias.length - 1];
  const realHoje = C.contas.filter((c) => !sel || sel.includes(c.id)).reduce((a, c) => a + C.saldoConta(c.id, hoje, true), 0);
  const prevHoje = saldoDiario(C, hoje, hoje, sel)[0]?.saldo ?? 0;
  const proj = saldoDiario(C, hoje, addMeses(hoje, 3), sel);
  const avisos = avisosHtml(C);
  const limSel = limiteContas(A.E, sel);
  const clsS = (v) => (v < -limSel - 0.004 ? ' neg' : v < -0.004 ? ' lim' : '');
  const dicaS = (v) => (v < -0.004 && limSel ? ` data-dica="${v < -limSel - 0.004 ? `passou ${brl(-v - limSel)} do limite` : `usando ${brl(-v)} do limite de ${brl(limSel)}`}"` : '');
  const usoHoje = usoLimite(C, hoje, true, sel);
  // PC: todas as colunas por tipo, sem precisar escolher (como uma planilha)
  const COLS_PC = ['entrada', 'saida', 'diario', 'economia', 'cartao', 'fatura'];
  const porTipo = {}; const porTipoPrev = {};
  const largo = window.innerWidth >= 1440;
  if (largo) for (const l of C.todos) {
    if (!daConta(l, sel)) continue;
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
  }).join('') : dias.map((d) => {
    const v = porDia.get(d.data);
    const cls = ['dia', d.data < hoje ? 'passado' : '', d.data === hoje ? 'hoje' : ''].join(' ');
    return `<button class="${cls}" data-dia="${d.data}"><span class="n">${+d.data.slice(8)}<small>${SEMANA[diaSemana(d.data)]}</small></span>
      <span class="c${v ? ' tem' : ''}${prevDia.get(d.data) > 0.004 ? ' cprev' : ''}">${v ? `${col !== 'todos' ? dotTipo(col) : ''}${col === 'todos' ? brlSinal(v) : brl(v)}` : '<span class="mut">—</span>'}</span>
      <span class="x pos">${d.ent ? brl(d.ent) : ''}</span><span class="x">${d.sai ? brl(d.sai) : ''}</span>
      <span class="s${clsS(d.saldo)}"${dicaS(d.saldo)}>${brl(d.saldo)}</span></button>`;
  }).join('');
  return `<header class="topo"><button class="ib" data-a="ir-hoje" aria-label="Ir para hoje"><span class="cal-ic">${+hoje.slice(8)}</span></button>
      ${navMes('mes', ym)}<a class="ib" href="#horizonte" aria-label="Horizonte de saldos">${ic('grade')}</a></header>
    <div id="sinc" class="sinc"></div>
    <div class="duas"><aside class="lado">${filtroContas()}<div class="resumo"><div class="kpi"><small>saldo hoje</small><b class="${realHoje < 0 ? 'neg' : ''}">${brl(realHoje)}</b><span>${usoHoje.uso > 0.004 ? `usando ${brl(usoHoje.uso)} do limite · resta ${brl(usoHoje.resta)}` : Math.abs(prevHoje - realHoje) > 0.01 ? `com pendências: ${brl(prevHoje)}` : 'tudo em dia'}</span></div>
      <div class="kpi"><small>fim de ${MESES[+ym.slice(5) - 1]}</small><b class="${fimMes.saldo < 0 ? 'neg' : ''}">${brl(fimMes.saldo)}</b><span>menor: ${brl(Math.min(...dias.map((d) => d.saldo)))}</span></div></div>
    ${blocoLivre()}
    ${blocoGastos(ym, sel)}
    <div class="sec">saldo previsto · próximos 3 meses</div><div class="grafico">${graficoSaldo(proj, { altura: 150, largura: pc() ? 360 : 360 })}</div>
    ${avisos}</aside><section class="principal">
    ${largo ? `<div class="dias-cab pcx"><span>dia</span>${COLS_PC.map((t) => `<span class="ct">${dotTipo(t)}<span class="ctx">${{ entrada: "entradas", saida: "saídas", diario: "diários", economia: "economias", cartao: "cartão", fatura: "faturas" }[t]}</span></span>`).join('')}<span>saldos</span></div>` : `<div class="dias-cab"><span>dia</span><button class="sel-tipo" data-a="col-tipo">${col !== 'todos' ? dotTipo(col) : ''}${COLS[col]} ${ic('baixo', 'mini')}</button><span class="x">entradas</span><span class="x">saídas</span><span>saldos</span></div>`}
    <div class="dias">${linhas}</div></section></div>`;
}
function blocoLivre() {
  const lv = livrePorDia(A.C, contasSel()); const dd = diarioEmDia(A.E, A.hoje);
  const pct = lv.valor > 0 ? Math.min(100, Math.round((lv.gastoHoje / lv.valor) * 100)) : (lv.gastoHoje ? 100 : 0);
  return `<div class="livre">
    <button class="lv-topo" data-a="explicar" data-k="livre"><span class="tx"><small>livre para diários</small><b class="${lv.valor <= 0 ? 'neg' : ''}">${brl(lv.valor)}<i> por dia</i></b>
      <span>${lv.valor > 0 ? `até o fim do mês, sem o saldo ficar abaixo de ${brl(lv.colchao)} nos próximos ${lv.meses} meses` : `sem folga: o menor saldo dos próximos ${lv.meses} meses é ${brl(lv.menor.saldo)} em ${ddmm(lv.menor.data)}`}</span></span>${ic('ajuda')}</button>
    ${lv.gastoHoje ? `<div class="lv-hoje"><span>hoje: ${brl(lv.gastoHoje)}</span><span class="trilho${lv.gastoHoje > lv.valor ? ' estourou' : ''}"><i style="width:${pct}%"></i></span></div>` : ''}
    <div class="lv-acoes">${dd.feitoHoje ? `<span class="em-dia">${ic('ok')} diário em dia${dd.seq > 1 ? ` · ${dd.seq} dias seguidos` : ''}</span><button class="btn mini" data-a="lancar-diario">${ic('mais')} diário</button>`
      : `<button class="btn mini pri" data-a="lancar-diario">${ic('mais')} lançar diário</button><button class="btn mini" data-a="nao-gastei">hoje não gastei</button>${dd.seq ? `<small class="seq">${ic('chama')}${dd.seq}</small>` : ''}`}</div>
    <button class="btn largo simular" data-a="simular">${ic('sacola')} posso comprar?</button></div>`;
}
function avisosHtml(C) {
  const out = [];
  const atras = C.todos.filter((l) => l._atrasado && !l.virtual);
  if (atras.length) out.push(`<button class="aviso av" data-ir="#lancamentos?f=atrasados"><span class="ico">${ic('relogio')}</span><span><b>${atras.length} lançamento(s) atrasado(s)</b> somando ${brl(atras.reduce((a, l) => a + (Number(l.valor) || 0), 0))}. Toque para marcar como pagos ou ajustar.</span></button>`);
  for (const f of C.faturas) {
    const dias = Math.round((dataDe(f.vencimento) - dataDe(A.hoje)) / 864e5);
    if (f.devedor > 0.004 && f.situacao !== 'aberta' && dias <= 7) {
      out.push(`<button class="aviso ${f.situacao === 'vencida' ? 'neg' : 'av'}" data-ir="#cartoes"><span class="ico">${ic('cartao')}</span><span><b>Fatura ${esc(nomeCartao(f.cartao_id))}</b> ${f.situacao === 'vencida' ? `venceu em ${ddmm(f.vencimento)}` : dias === 0 ? 'vence hoje' : `vence em ${dias} dia(s)`}: ${brl(f.devedor)}</span></button>`);
    }
  }
  const hojeAuto = (A.socorroAuto || []).filter((l) => l.data <= A.hoje);
  const proxAuto = (A.socorroAuto || []).filter((l) => l.data > A.hoje && l.tipo === 'resgate');
  if (hojeAuto.length) out.push(`<div class="aviso av"><span class="ico">${ic('porco')}</span><span><b>Socorro de hoje:</b> ${hojeAuto.map((l) => `${l.tipo === 'resgate' ? 'retirar' : 'devolver'} ${brl(l.valor)} ${l.tipo === 'resgate' ? 'de' : 'para'} ${esc(nomePq(l.porquinho_id))}`).join(', ')}. <button class="btn mini pri" data-a="socorro-feito">Fiz no banco</button></span></div>`);
  else if (proxAuto.length) { const d0 = proxAuto[0].data; const doDia = proxAuto.filter((l) => l.data === d0); const dev = (A.socorroAuto || []).find((l) => l.tipo === 'economia' && l.data > d0);
    out.push(`<div class="aviso"><span class="ico">${ic('porco')}</span><span><b>Socorro automático</b> em ${ddmm(d0)}: retirar ${doDia.map((l) => `${brl(l.valor)} de ${esc(nomePq(l.porquinho_id))}`).join(' + ')}${dev ? `, devolvendo em ${ddmm(dev.data)}` : ''}.</span></div>`); }
  const lim = limiteContas(A.E);
  if (lim > 0) {
    const uh = usoLimite(C, A.hoje, true);
    if (uh.uso > 0.004) out.push(`<div class="aviso av"><span class="ico">${ic('banco')}</span><span><b>Usando ${brl(uh.uso)} do limite da conta</b> (resta ${brl(uh.resta)}). Enquanto o saldo estiver negativo, o banco cobra juros e IOF.</span></div>`);
    else { const pj = saldoDiario(C, addDias(A.hoje, 1), addMeses(A.hoje, 3)); const i = pj.findIndex((d) => d.saldo < -0.004);
      if (i >= 0) { let j = i; let pior = pj[i]; while (j < pj.length && pj[j].saldo < -0.004) { if (pj[j].saldo < pior.saldo) pior = pj[j]; j++; }
        if (pior.saldo >= -lim - 0.004) out.push(`<div class="aviso"><span class="ico">${ic('banco')}</span><span><b>Entra no limite da conta em ${ddmm(pj[i].data)}</b>: usa até ${brl(-pior.saldo)} de ${brl(lim)}${j < pj.length ? ` e volta ao positivo em ${ddmm(pj[j].data)}` : ''}.</span></div>`); } }
  }
  const so = A.E.config.socorro?.auto ? { precisa: false } : socorro(C); // automático ligado: o plano automático substitui a sugestão
  const rd = so.precisa ? redistribuirEconomias(C) : null;
  if (rd && rd.mudou && rd.menorDepois.saldo > rd.menorAntes.saldo + 0.01) out.push(`<button class="aviso av" data-a="redistribuir"><span class="ico">${ic('porco')}</span><span><b>Economias programadas</b> deixam o saldo negativo (pior: ${brl(rd.menorAntes.saldo)} em ${ddmm(rd.menorAntes.data)}). Redistribuindo pelas próximas entradas, o pior saldo fica em ${brl(rd.menorDepois.saldo)}.</span></button>`);
  if (so.precisa && so.coberto > 0) out.push(`<button class="aviso neg" data-ir="#economias"><span class="ico">${ic('boia')}</span><span><b>Socorro:</b> o saldo ${so.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmm(so.retirada)}. ${so.falta ? 'Os porquinhos cobrem parte' : 'Dá para cobrir'} com ${so.etapas.filter((e) => e.coberto > 0).map((e) => `${brl(e.coberto)} em ${ddmm(e.data)}`).join(' + ')}${so.devolucao ? ` e devolver em ${ddmm(so.devolucao)}` : ''}${so.falta ? `; ainda faltam ${brl(so.falta)}` : ''}.</span></button>`);
  else if (so.precisa) out.push(`<button class="aviso neg" data-ir="#horizonte"><span class="ico">${ic('alerta')}</span><span><b>O saldo ${so.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmm(so.retirada)}</b> (pior: ${brl(so.pior.saldo)} em ${ddmm(so.pior.data)}).</span></button>`);
  const rs = respiro(C);
  if (rs.valor > 0) out.push(`<button class="aviso pos" data-a="guardar-respiro"><span class="ico">${ic('fluxo')}</span><span><b>Respiro:</b> dá para guardar ${brl(rs.valor)} ${rs.ehHoje ? 'hoje' : `a partir de ${ddmm(rs.data)}`} sem o saldo ficar abaixo de ${brl(rs.colchao)} nos próximos ${rs.meses} meses. Toque para guardar.</span></button>`);
  return out.length ? `<div class="avisos">${out.join('')}</div>` : '';
}

// ------------------------------------------------------------------ horizonte de saldos
function telaHorizonte() {
  const C = A.C; const ini = A.ui.hzIni; const hoje = A.hoje;
  const nM = pc() ? 6 : 3;
  const meses = Array.from({ length: nM }, (_, i) => somaMes(ini, i));
  const serie = saldoDiario(C, `${ini}-01`, fimDoMes(meses[nM - 1]), contasSel());
  const porData = new Map(serie.map((d) => [d.data, d.saldo]));
  const col = (ym) => {
    const n = diasNoMes(+ym.slice(0, 4), +ym.slice(5));
    let h = `<div class="col"><div class="mh${ym === ymDe(hoje) ? ' atual' : ''}">${mesCurto(ym)}</div>`;
    for (let d = 1; d <= 31; d++) {
      if (d > n) { h += '<div class="lin vz"><span></span><span></span></div>'; continue; }
      const iso = `${ym}-${pad2(d)}`; const s = porData.get(iso) ?? 0;
      h += `<button class="lin${s < -0.004 ? ' neg' : ''}${iso === hoje ? ' hoje' : ''}" data-dia="${iso}" style="border:0;border-bottom:1px solid var(--linha);padding:0;width:100%;font:inherit;color:inherit;background:none"><span>${d}</span><span>${curto(s)}</span></button>`;
    }
    return h + '</div>';
  };
  const menor = serie.reduce((m, d) => (!m || d.saldo < m.saldo ? d : m), null);
  return `<header class="topo"><button class="ib" data-voltar aria-label="Voltar">${ic('voltar')}</button><h1>horizonte de saldos</h1>
      <button class="ib" data-hz="-1" aria-label="Meses anteriores">${ic('esq')}</button><button class="ib" data-hz="1" aria-label="Próximos meses">${ic('dir')}</button></header>
    <div id="sinc" class="sinc"></div>
    <p class="txt" style="padding-top:10px">Saldo previsto no fim de cada dia, somando suas contas. Menor saldo do período: <b class="${menor && menor.saldo < 0 ? 'neg' : ''}">${menor ? brl(menor.saldo) : '—'}</b>${menor ? ` em ${ddmm(menor.data)}` : ''}.</p>
    ${filtroContas()}<div class="grafico">${graficoSaldo(serie, { altura: pc() ? 190 : 160, largura: pc() ? 1100 : 360 })}</div>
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
  const fats = C.faturas.filter((f) => f.ref === ym);
  const mov = [['entrada', t.entradas], ['saida', t.saidas], ['diario', t.diarios], ['economia', t.economias], ['cartao', t.cartao]];
  return `<header class="topo"><button class="ib" data-a="tot-hoje" aria-label="Mês atual"><span class="cal-ic">${+A.hoje.slice(8)}</span></button>${navMes('totMes', ym)}<a class="ib" href="#dfc" aria-label="Mês a mês">${ic('grade')}</a></header>
    <div id="sinc" class="sinc"></div>
    <div class="duas"><section class="principal">
    ${mapaGastos(ym)}
    <div class="sec">cálculos do mês</div>
    <div class="lista">
      <button class="calc" data-a="explicar" data-k="performance"><span class="tx"><b>performance</b><span class="formula">${dotTipo('entrada')}−${dotTipo('saida')}−${dotTipo('diario')}−${dotTipo('economia')}−${dotTipo('cartao')}${t.previsao ? '− previsão' : ''}</span></span>
        <span class="vl"><b class="${t.performance < 0 ? 'neg' : t.performance > 0 ? 'pos' : ''}">${brl(t.performance)}</b><small>${t.performance > 0.004 ? 'sobrando' : t.performance < -0.004 ? 'faltando' : 'zerado'}</small></span></button>
      <a class="calc" href="#economias" style="color:inherit;text-decoration:none"><span class="tx"><b>economizado</b><span class="formula">${dotTipo('economia')}<span class="trilho"><i style="width:${Math.max(0, Math.min(100, pctEco))}%"></i></span>${dotTipo('entrada')}</span></span>
        <span class="vl"><b>${pctEco}%</b><small>${t.guardado > 0 ? brl(t.guardado) + ' guardados' : 'nada guardado'}${t.aGuardar > 0.004 ? ` · ${brl(t.aGuardar)} a guardar` : ''}</small></span></a>
      <button class="calc" data-a="explicar" data-k="custo"><span class="tx"><b>custo de vida</b><span class="formula">${dotTipo('saida')}+${dotTipo('diario')}+${dotTipo('cartao')}${t.previsao ? '+ previsão' : ''}</span></span>
        <span class="vl"><b>${brl(t.custoVida)}</b><small>${t.entradas ? Math.round((t.custoVida / t.entradas) * 100) + '% das entradas' : ''}</small></span></button>
      <button class="calc" data-a="explicar" data-k="diario"><span class="tx"><b>diário médio</b><span class="formula">${dotTipo('diario')} / ${t.diasPassados} dias</span></span>
        <span class="vl"><b>${brl(t.diarioMedio)}</b><small>últimos 90 dias: ${brl(t.mediaDiaria)}/dia</small></span></button>
    </div>
    <div class="sec">movimentações do mês</div>
    <div class="lista">${mov.map(([tp, v]) => `<a class="item" href="#lancamentos?tipo=${tp}&mes=${ym}">${bolinha(tp, true)}<span class="tx"><b>${TIPOS[tp].plural}</b></span><span class="vl">${brl(v)}</span></a>`).join('')}
      ${t.rendimentos ? `<a class="item" href="#lancamentos?tipo=rendimento&mes=${ym}">${bolinha('rendimento', true)}<span class="tx"><b>rendimentos</b></span><span class="vl pos">${brl(t.rendimentos)}</span></a>` : ''}
      <a class="item" href="#lancamentos?mes=${ym}"><span class="bol p" style="--c:var(--txt2)">${ic('lista')}</span><span class="tx"><b>ver todas</b></span><span class="chev">›</span></a></div>
    ${t.previsao ? `<div class="sec">previsto para o resto do mês</div><div class="lista">
      ${t.prevDiario ? `<div class="item">${bolinha('diario', true)}<span class="tx"><b>diários previstos</b><small>média de ${brl(t.mediaDiaria)} por dia × ${t.diasRestantes} dia(s)</small></span><span class="vl">${brl(t.prevDiario)}</span></div>` : ''}
      ${t.prevCartao ? `<div class="item">${bolinha('cartao', true)}<span class="tx"><b>compras previstas no cartão</b><small>média dos últimos 90 dias, sem parcelas nem repetições</small></span><span class="vl">${brl(t.prevCartao)}</span></div>` : ''}
      ${t.prevOrcamento ? `<div class="item">${ic('alvo')}<span class="tx"><b>orçamento ainda a gastar</b><small>orçado − lançado em cada categoria</small></span><span class="vl">${brl(t.prevOrcamento)}</span></div>` : ''}
      </div><p class="txt">Essas previsões entram no saldo projetado, no horizonte e no socorro, e diminuem conforme você lança os gastos reais. <a href="#previsoes">Ajustar previsões</a></p>` : ''}
    </section><aside class="lado">
    ${fats.length ? `<div class="sec">faturas que vencem no mês</div><div class="lista">${fats.map((f) => `<a class="item" href="#cartoes">${bolinha('cartao', true)}<span class="tx"><b>${esc(nomeCartao(f.cartao_id))}</b><small>vence ${ddmm(f.vencimento)} · ${f.situacao}</small></span><span class="vl">${brl(f.total)}${f.pago ? `<small>pago ${brl(f.pago)}</small>` : ''}</span></a>`).join('')}</div>` : ''}
    ${orc.filter((o) => !gastoCat[o.categoria]).length ? `<p class="txt">Orçado sem gastos ainda: ${orc.filter((o) => !gastoCat[o.categoria]).map((o) => `${esc(o.categoria)} (${brl(o.valor)})`).join(', ')}.</p>` : ''}
    <div class="acoes"><a class="btn mini" href="#orcamento">Orçamento</a><a class="btn mini" href="#dfc">Mês a mês (DFC)</a><a class="btn mini" href="#analise">Análise</a></div></aside></div>`;
}

// ------------------------------------------------------------------ mês a mês (DFC simplificado)
function telaDfc() {
  const C = A.C; const fim = A.ui.totMes; const prim = C.todos.map((l) => ymDe(l.data)).sort()[0] || fim;
  const nM = pc() ? 12 : 6; const meses = Array.from({ length: nM }, (_, i) => somaMes(fim, i - (nM - 1))).filter((m) => m >= prim);
  const T = meses.map((m) => totaisMes(C, m));
  const lin = (rot, k, cls = '') => `<tr class="${cls}"><td>${rot}</td>${T.map((t) => `<td class="n ${k === 'performance' ? (t[k] < 0 ? 'neg' : 'pos') : ''}">${curto(t[k])}</td>`).join('')}</tr>`;
  const cats = new Map();
  meses.forEach((m, i) => { for (const c of porCategoria(C, m)) { if (!cats.has(c.categoria)) cats.set(c.categoria, new Array(meses.length).fill(0)); cats.get(c.categoria)[i] = c.valor; } });
  const catsOrd = [...cats.entries()].sort((a, b) => b[1].reduce((x, y) => x + y, 0) - a[1].reduce((x, y) => x + y, 0));
  return `${topoVoltar('mês a mês', navMes('totMes', fim))}
    <p class="txt" style="padding-top:10px">Os ${meses.length} meses até ${mesCurto(fim)}, pelo dia de cada lançamento (cartão pela data da compra). Valores resumidos (mil = milhares de reais).</p>
    <div class="tabela-wrap"><table class="tabela"><thead><tr><th></th>${meses.map((m) => `<th class="n">${mesCurto(m)}</th>`).join('')}</tr></thead><tbody>
      ${lin('Entradas', 'entradas')}${lin('Saídas', 'saidas')}${lin('Diários', 'diarios')}${lin('Cartão', 'cartao')}${lin('Economias (líquido)', 'economias')}${lin('Previsão de diários', 'previsao')}${lin('Performance', 'performance', 'tot')}
      <tr><td colspan="${meses.length + 1}" style="color:var(--mut);font-size:12px;padding-top:16px">gastos por categoria (saídas + diários + cartão)</td></tr>
      ${catsOrd.map(([c, v]) => `<tr><td>${esc(c)}</td>${v.map((x) => `<td class="n">${x ? curto(x) : '—'}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}

// ------------------------------------------------------------------ economias / porquinhos
function telaEconomias() {
  const C = A.C; const E = A.E;
  const pqs = E.porquinhos.filter((p) => !p.arquivado).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const total = pqs.reduce((a, p) => a + C.saldoPorquinho(p.id), 0);
  const ano = A.hoje.slice(0, 4);
  const mesesAno = Array.from({ length: 12 }, (_, i) => `${ano}-${pad2(i + 1)}`);
  const tm = mesesAno.map((m) => totaisMes(C, m));
  const ecoAno = arred(tm.reduce((a, t) => a + t.guardado, 0)); const entAno = arred(tm.reduce((a, t) => a + t.recebido, 0));
  const atras = C.todos.filter((l) => l._atrasado && l.tipo === 'economia' && !l.virtual && pqs.some((p) => p.id === l.porquinho_id)); const totAtras = arred(atras.reduce((a, l) => a + (Number(l.valor) || 0), 0));
  const so = A.E.config.socorro?.auto ? { precisa: false } : socorro(C); const rs = respiro(C);
  const bloco = [];
  if (A.E.config.socorro?.auto) {
    const ap = A.socorroAuto || [];
    bloco.push(`<div class="sec">socorro automático</div>${ap.length ? `<div class="lista">${ap.map((l) => linhaLanc(l, { mostrarData: true, doPq: true })).join('')}</div><p class="txt">Planejado sobre o saldo <b>lançado</b> (sem previsões). No dia, toque em "Fiz no banco" no aviso da tela de Saldos.</p>` : '<p class="txt">Ligado: nenhum aperto no saldo lançado nos próximos 3 meses.</p>'}`);
  }
  const rdE = redistribuirEconomias(C);
  if (rdE.pend.length) bloco.push(`<div class="sec">economias programadas</div><p class="txt"><b>${brl(rdE.totalPend)}</b> em ${rdE.pend.length} economia(s) ainda por fazer.${rdE.mudou && rdE.menorAntes.saldo < rdE.colchao ? ` Do jeito que estão, o saldo das contas chega a <b class="neg">${brl(rdE.menorAntes.saldo)}</b> em ${ddmm(rdE.menorAntes.data)}.` : ' Cabem no saldo previsto.'}</p>
    ${rdE.mudou && rdE.menorAntes.saldo < rdE.colchao ? `<button class="btn pri largo" data-a="redistribuir">${ic('porco')} Redistribuir sem ficar negativo</button>` : ''}`);
  if (so.precisa) {
    bloco.push(`<div class="sec">socorro dos porquinhos</div><p class="txt">O saldo das contas ${so.limite ? `passa do limite (${brl(so.folga)})` : `fica abaixo de ${brl(so.folga)}`} em <b>${ddmm(so.retirada)}</b> (pior: <b class="neg">${brl(so.pior.saldo)}</b> em ${ddmm(so.pior.data)}).
      ${so.coberto ? `Retirando dos porquinhos só quando e quanto falta — ${so.etapas.filter((e) => e.coberto > 0).map((e) => `<b>${brl(e.coberto)}</b> em ${ddmm(e.data)}`).join(' + ')}, proporcional ao saldo de cada um — ${so.falta ? 'o buraco diminui, mas não fecha' : 'o caixa não fica negativo'}${so.devolucao ? `; tudo volta em <b>${ddmm(so.devolucao)}</b>${so.devolver === 'fim_mes' ? ' (fim do mês)' : ''}` : '. <b>Não há data para devolver</b> nos próximos meses: vale rever entradas e saídas'}.` : 'Os porquinhos não têm saldo para ajudar.'}
      ${so.falta ? `<br><b class="neg">Ainda faltam ${brl(so.falta)}.</b>` : ''}</p>
      ${so.coberto ? `<div class="acoes"><button class="btn pri" data-a="socorro">Programar socorro</button></div>` : ''}`);
  }
  const metas = pqs.map((p) => [p, planoMeta(C, p)]).filter(([, m]) => m && m.porMes && m.falta > 0);
  if (metas.length) { const tot = metas.reduce((a, [, m]) => a + m.porMes, 0); bloco.push(`<div class="sec">metas</div><p class="txt">Para cumprir as metas no prazo, guarde <b>${brl(tot)} por mês</b>: ${metas.map(([p, m]) => `${esc(p.nome)} ${brl(m.porMes)}`).join(', ')}.${rs.valor > 0 ? ` O respiro de hoje (${brl(rs.valor)}) ${rs.valor >= tot ? 'cobre isso' : 'cobre parte'}.` : ''}</p>`); }
  if (rs.valor > 0) bloco.push(`<div class="sec">respiro para guardar</div><p class="txt">Dá para guardar <b class="pos">${brl(rs.valor)}</b> ${rs.ehHoje ? 'hoje' : `a partir de ${ddmm(rs.data)}`} sem o saldo ficar abaixo de ${brl(rs.colchao)} nos próximos ${rs.meses} meses (menor saldo previsto: ${brl(rs.menor)} em ${ddmm(rs.quando)}).</p>
    <div class="acoes"><button class="btn pri" data-a="guardar-respiro">Guardar ${brl(rs.valor)}</button></div>`);
  return `<header class="topo"><h1 style="padding-left:6px">economias</h1><button class="ib" data-a="novo-pq" aria-label="Novo porquinho">${ic('mais')}</button></header>
    <div id="sinc" class="sinc"></div>
    <div class="resumo"><div class="kpi"><small>total guardado</small><b>${brl(total)}</b><span>${pqs.length} porquinho(s)</span></div>
      <div class="kpi"><small>economizado em ${ano}</small><b>${entAno ? Math.round((ecoAno / entAno) * 100) : 0}%</b><span>${brl(ecoAno)} de ${brl(entAno)}</span></div></div>
    ${atras.length ? `<div class="avisos"><button class="aviso av" data-ir="#lancamentos?f=atrasados&tipo=economia"><span class="ico">${ic('relogio')}</span><span><b>${brl(totAtras)} ainda não guardados</b>, de ${atras.length} economia${atras.length > 1 ? 's' : ''} atrasada${atras.length > 1 ? 's' : ''}. Só entram no total quando você marcar como pagas.</span></button></div>` : ''}
    <div class="duas"><section class="principal">
    <div class="sec">porquinhos</div>
    ${pqs.length ? `<div class="pqs">${pqs.map((p) => { const s = C.saldoPorquinho(p.id); const pct = p.meta ? Math.min(100, Math.max(0, (s / p.meta) * 100)) : 0; return `<div class="pq"><button class="pq-corpo" data-pq="${esc(p.id)}">
      <span class="t">${ic('porco')}<span>${esc(p.nome)}</span></span><span class="pq-val"><big class="${s < 0 ? 'neg' : ''}">${brl(s)}</big>${(() => { const r = rendeuPorquinho(C, p.id); return Math.abs(r) >= 0.01 ? `<span class="rendeu" title="quanto rendeu até hoje (rendimentos e ajustes de saldo)">${r > 0 ? '+' : '−'}${brl(Math.abs(r))}</span>` : ''; })()}</span>
      ${p.meta ? (() => { const pm = planoMeta(C, p); return `<span class="prog"><i style="width:${pct}%"></i></span><small>${Math.round(pct)}% de ${brl(p.meta)}${pm.falta <= 0 ? ' · meta batida' : pm.porMes ? ` · guardar <b>${brl(pm.porMes)}/mês</b> até ${ddmmaa(p.data_meta)}` : pm.atrasada ? ` · prazo passou, faltam ${brl(pm.falta)}` : ` · faltam ${brl(pm.falta)}`}</small>`; })() : `<small>${esc(p.rentabilidade || p.instituicao || 'sem meta: toque para definir')}</small>`}</button>
      <div class="pq-acoes">${[['economia', 'Guardar'], ['resgate', 'Resgatar'], ['rendimento', 'Rendimento'], ['ajuste', 'Ajustar saldo']].map(([t, r]) => `<button class="pq-ac" data-a="pq-acao" data-tipo="${t}" data-id="${esc(p.id)}">${dotTipo(t)}<span>${r}</span></button>`).join('')}</div></div>`; }).join('')}</div>`
      : `<div class="vazio"><div class="ic">${ic('porco')}</div>Crie um porquinho para guardar dinheiro: reserva, viagem, CDB…<br><br><button class="btn pri" data-a="novo-pq">Criar porquinho</button></div>`}
    </section><aside class="lado">${bloco.join('')}
    <div class="sec">economizado por mês em ${ano}</div>
    <div class="barras">${mesesAno.map((m, i) => { const t = tm[i]; const p = Math.round(t.economizado * 100); return t.recebido || t.guardado ? `<div class="barra-h"><span>${MESES_LONGOS[i]}</span><b>${p}% · ${brl(t.guardado)}</b><div class="bt"><i class="ok" style="width:${Math.max(0, Math.min(100, p))}%"></i></div></div>` : ''; }).join('') || '<p class="txt">Sem entradas neste ano ainda.</p>'}</div>
    </aside></div>`;
}

// ------------------------------------------------------------------ menu
function telaMenu() {
  const it = (h, e, b, s) => `<a href="#${h}"><span class="e">${ic(e)}</span><b>${b}</b><small>${s}</small></a>`;
  return `<header class="topo"><h1 style="padding-left:6px">menu</h1></header><div id="sinc" class="sinc"></div>
    <div class="menu-g">
      ${it('lancamentos', 'lista', 'Lançamentos', 'buscar, filtrar, repetições')}
      ${it('cartoes', 'cartao', 'Cartões e faturas', 'fatura atual, próximas, pagar')}
      ${it('contas', 'banco', 'Contas', 'saldos e saldo inicial')}
      ${it('orcamento', 'alvo', 'Orçamento', 'limite por categoria')}
      ${it('analise', 'lampada', 'Análise', 'o que merece atenção, categorias')}
      ${it('sync', 'sync', 'Dados e sincronização', 'OneDrive, Excel, backup')}
      ${it('config', 'config', 'Configurações', 'salário, respiro e previsões')}
    </div>
    <p class="txt">Os dados ficam neste aparelho e no seu arquivo de sincronização. Nada é enviado para servidores.</p>`;
}

// ------------------------------------------------------------------ lançamentos (busca)
function telaLancamentos() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const F = A.ui.filtro;
  if (q.toString() && F._q !== q.toString()) { A.ui.filtro = { _q: q.toString(), tipo: q.get('tipo') || '', mes: q.get('mes') || '', f: q.get('f') || '', busca: q.get('q') || '' }; }
  const f = A.ui.filtro;
  const mes = f.mes ?? '';
  let L = [...A.C.todos.filter((l) => !l.virtual || l.auto), ...A.E.lancamentos.filter((l) => !l.cancelado && l.congelado)]; // repetição congelada: as ocorrências somem daqui (aparecem só em Repetições)
  if (f.f === 'congelados') L = L.filter((l) => l.congelado);
  if (f.tipo) L = L.filter((l) => l.tipo === f.tipo || (f.tipo === 'economia' && l.tipo === 'resgate'));
  if (mes) L = L.filter((l) => ymDe(l.data) === mes);
  if (f.f === 'atrasados') L = L.filter((l) => l._atrasado);
  const limiteFut = fimDoMes(ymDe(A.hoje));
  const futurosOcultos = !mes && !f.busca && f.f !== 'futuros' && f.f !== 'apagar' ? L.filter((l) => l.data > limiteFut).length : 0;
  if (futurosOcultos) L = L.filter((l) => l.data <= limiteFut);
  if (f.f === 'apagar') L = L.filter((l) => !l._pago && l.tipo !== 'cartao');
  if (f.busca) { const k = norm(f.busca); const t = f.busca.replace('#', '').toLowerCase(); L = L.filter((l) => norm(l.descricao).includes(k) || norm(l.categoria).includes(k) || (l.tags || []).some((x) => x.toLowerCase().includes(t)) || String(l.valor).includes(f.busca.replace(',', '.'))); }
  L.sort((a, b) => b.data.localeCompare(a.data) || (b.upd || '').localeCompare(a.upd || ''));
  const lim = f.limite || 200;
  const grupos = new Map();
  for (const l of L.slice(0, lim)) { const k = l.data; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(l); }
  const total = L.reduce((a, l) => a + (TIPOS[l.tipo]?.sinal || 0) * (Number(l.valor) || 0), 0);
  return `${topoVoltar('lançamentos', `<a class="btn mini" href="#repeticoes" style="margin-left:auto">${ic('repete')} repetições</a>`)}
    <div class="busca"><input type="search" placeholder="buscar descrição, categoria, #tag, valor" value="${esc(f.busca || '')}" data-filtro="busca">
      <select data-filtro="tipo"><option value="">todos os tipos</option>${Object.keys(TIPOS).map((t) => `<option value="${t}"${f.tipo === t ? ' selected' : ''}>${TIPOS[t].plural}</option>`).join('')}</select>
      <select data-filtro="mes"><option value="">todos os meses</option>${[...new Set(A.C.todos.map((l) => ymDe(l.data)))].sort().reverse().map((m) => `<option value="${m}"${mes === m ? ' selected' : ''}>${mesCurto(m)}</option>`).join('')}</select>
      <select data-filtro="f"><option value="">todas as situações</option><option value="apagar"${f.f === 'apagar' ? ' selected' : ''}>a pagar/receber</option><option value="atrasados"${f.f === 'atrasados' ? ' selected' : ''}>atrasados</option><option value="congelados"${f.f === 'congelados' ? ' selected' : ''}>congelados</option><option value="futuros"${f.f === 'futuros' ? ' selected' : ''}>incluir meses futuros</option></select></div>
    <p class="txt" style="padding-top:10px">${L.length} lançamento(s)${f.tipo || mes || f.busca ? ` · efeito no saldo ${brlSinal(total)}` : ''}${L.length > lim ? ` · mostrando ${lim}` : ''}${futurosOcultos ? ` · ${futurosOcultos} previstos para os próximos meses (escolha "incluir meses futuros")` : ''}</p>
    ${f.f === 'atrasados' && L.length ? `<div class="acoes"><button class="btn mini" data-a="pagar-todos">Marcar os ${L.length} como pagos</button></div>` : ''}
    ${[...grupos.entries()].map(([d, ls]) => `<div class="grupo-dia"><span>${SEMANA[diaSemana(d)]}, ${ddmmaa(d)}</span><span>${brlSinal(ls.reduce((a, l) => a + (TIPOS[l.tipo]?.sinal || 0) * (Number(l.valor) || 0), 0))}</span></div><div class="lista">${ls.map((l) => linhaLanc(l)).join('')}</div>`).join('') || `<div class="vazio"><div class="ic">${ic('lista')}</div>Nada encontrado.</div>`}
    ${L.length > lim ? `<div class="acoes"><button class="btn" data-a="mais-lanc">Mostrar mais</button></div>` : ''}`;
}

// ------------------------------------------------------------------ cartões e faturas
const CORES_CARTAO = [['#7A5CD6', 'roxo'], ['#D9822B', 'laranja'], ['#2E8FCC', 'azul'], ['#2A9D78', 'verde'], ['#D64F6F', 'rosa'], ['#5B6B8C', 'grafite']];
function corCartao(c, i = 0) {
  if (c.cor && CORES_CARTAO.some(([h]) => h.toLowerCase() === String(c.cor).toLowerCase())) return c.cor; // cores antigas (muito vivas) dão lugar à paleta do app
  const n = norm(c.nome || '');
  if (n.includes('nubank') || n.includes(' nu')) return '#7A5CD6';
  if (n.includes('itau')) return '#D9822B';
  if (n.includes('mercado')) return '#2E8FCC';
  if (n.includes('sofisa') || n.includes('inter')) return '#2A9D78';
  if (n.includes('santander') || n.includes('bradesco')) return '#D64F6F';
  return CORES_CARTAO[i % CORES_CARTAO.length][0];
}
function telaCartoes() {
  const C = A.C; const E = A.E; const hoje = A.hoje;
  const cards = E.cartoes.filter((c) => c.ativo !== false);
  const SIT = { aberta: ['', 'aberta'], fechada: ['av', 'fechada'], vencida: ['neg', 'vencida'], paga: ['pos', 'paga'] };
  const tile = (c, i) => {
    const cor = corCartao(c, i);
    const fs = C.faturas.filter((f) => f.cartao_id === c.id);
    const atual = fs.find((f) => f.situacao === 'aberta') || null;
    const pendentes = fs.filter((f) => ['fechada', 'vencida'].includes(f.situacao));
    const proximas = fs.filter((f) => f.situacao === 'aberta' && f !== atual).slice(0, 4);
    const pagas = fs.filter((f) => f.situacao === 'paga');
    // limite usado: compras firmes (à vista, parcelas contratadas e repetições já ocorridas) ainda não pagas, fatura a fatura
    const usado = fs.reduce((a, f) => a + Math.max(0, f.compras.filter((l) => !l.serie_id || l.data <= hoje).reduce((x, l) => x + (Number(l.valor) || 0), 0) - f.pago), 0);
    const lim = Number(c.limite) || 0; const disp = lim - usado; const pct = lim > 0 ? Math.min(100, Math.max(0, (usado / lim) * 100)) : 0;
    const mini = (f) => `<button class="fat-mini${f.situacao === 'vencida' ? ' neg' : ''}" data-ver-fatura="${esc(c.id)}|${f.ref}"><small>${mesCurto(f.ref)}</small><b>${curto(f.real)}</b>${f.previsto > 0.004 ? `<em>+${curto(f.previsto)} prev.</em>` : ''}</button>`;
    return `<article class="ccard" style="--c:${cor}">
      <header><span class="cc-ic">${ic('cartao')}</span><span class="cc-nome"><b>${esc(c.nome)}</b><small>fecha dia ${c.fechamento} · vence dia ${c.vencimento}</small></span>
        <button class="btn mini cc-add" data-a="gasto-cartao" data-id="${esc(c.id)}">${ic('mais')} gasto</button>
        <button class="ib" data-editar-cartao="${esc(c.id)}" aria-label="Editar cartão">${ic('lapis')}</button></header>
      ${pendentes.map((f) => `<div class="cc-pend ${SIT[f.situacao][0]}"><span>fatura de ${mesCurto(f.ref)} ${f.situacao} · vence ${ddmm(f.vencimento)}</span>${f.devedor > 0.004 ? `<button class="btn mini pri" data-pagar-fatura="${esc(c.id)}|${f.ref}">pagar ${brl(f.devedor)}</button>` : ''}</div>`).join('')}
      <button class="cc-atual" data-ver-fatura="${atual ? `${esc(c.id)}|${atual.ref}` : ''}"${atual ? '' : ' disabled'}>
        <small>fatura atual${atual ? ` · ${mesCurto(atual.ref)}` : ''}</small><b>${brl(atual?.real ?? 0)}</b>${atual && atual.previsto > 0.004 ? `<em class="prev-mais">+ ${brl(atual.previsto)} previsto · ${brl(atual.total)}</em>` : ''}
        <span>${atual ? `fecha ${ddmm(atual.fechamento)} · vence ${ddmm(atual.vencimento)} · ${atual.compras.filter((l) => !l.prevista).length} compra(s) lançada(s)` : 'sem compras abertas'}</span></button>
      ${lim > 0 ? `<div class="cc-lim"><span class="trilho"><i style="width:${pct}%"></i></span><div><span>usado ${brl(usado)}</span><span class="${disp < 0 ? 'neg' : ''}">disponível <b>${brl(disp)}</b></span></div></div>` : ''}
      ${proximas.length ? `<div class="cc-prox"><small>próximas</small><div>${proximas.map(mini).join('')}</div></div>` : ''}
      <footer>${atual && atual.situacao !== 'paga' ? `<button class="link-p" data-acertar-fatura="${esc(c.id)}|${atual.ref}">acertar com o banco</button>` : '<span></span>'}
        ${pagas.length ? `<button class="link-p" data-a="pagas-cartao" data-id="${esc(c.id)}">${pagas.length} paga(s)</button>` : ''}</footer>
    </article>`;
  };
  return `${topoVoltar('cartões e faturas', `<button class="ib" data-a="novo-cartao" aria-label="Novo cartão">${ic('mais')}</button>`)}
    ${cards.length ? `<div class="ccards">${cards.map(tile).join('')}</div>` : `<div class="vazio"><div class="ic">${ic('cartao')}</div>Cadastre seu cartão para lançar compras e ver as faturas.<br><br><button class="btn pri" data-a="novo-cartao">Adicionar cartão</button></div>`}
    <p class="txt">A compra entra na fatura pela data (do dia do fechamento em diante vai para a próxima). A fatura sai da conta no vencimento; enquanto não for paga, aparece como prevista no saldo.</p>`;
}

// ------------------------------------------------------------------ contas
function telaContas() {
  const C = A.C;
  return `${topoVoltar('contas', `<button class="ib" data-a="nova-conta" aria-label="Nova conta">${ic('mais')}</button>`)}
    <div class="lista" style="margin-top:8px">${A.E.contas.map((c) => `<button class="item" data-editar-conta="${esc(c.id)}"><span class="bol" style="--c:${esc(c.cor || 'var(--t-neutro)')}">${esc((c.nome || '?')[0])}</span>
      <span class="tx"><b>${esc(c.nome)}${c.principal ? ' <span class="tag">principal</span>' : ''}${c.ativo === false ? ' <span class="tag">inativa</span>' : ''}</b><small>saldo inicial ${brl(c.saldo_inicial || 0)}${c.data_inicial ? ` em ${ddmmaa(c.data_inicial)}` : ''}${Number(c.limite) > 0 ? ` · limite ${brl(c.limite)}` : ''}</small></span>
      <span class="vl">${brl(C.saldoConta(c.id, A.hoje, true))}<small>previsto hoje ${brl(C.saldoConta(c.id, A.hoje))}</small></span></button>`).join('') || ''}</div>
    ${A.E.contas.length ? '' : `<div class="vazio"><div class="ic">${ic('banco')}</div>Crie sua conta principal (onde caem salário e boletos).<br><br><button class="btn pri" data-a="nova-conta">Criar conta</button></div>`}
    <p class="txt">Para acertar o saldo de uma data, use um <b>ajuste de saldo</b> (você informa o saldo real e o app calcula a diferença).</p>
    <div class="acoes"><button class="btn" data-a="novo-tipo" data-tipo="ajuste">${dotTipo('ajuste')} Ajustar saldo</button><button class="btn" data-a="novo-tipo" data-tipo="transferencia">${dotTipo('transferencia')} Transferir</button></div>`;
}

// ------------------------------------------------------------------ repetições
function telaRepeticoes() {
  const C = A.C; const hoje = A.hoje;
  const prox = (s) => C.todos.filter((l) => l.serie_id === s.id && l.data >= hoje && !l._pago).sort((a, b) => a.data.localeCompare(b.data))[0];
  const ss = [...A.E.series].sort((a, b) => (a.congelada ? 1 : 0) - (b.congelada ? 1 : 0) || a.tipo.localeCompare(b.tipo) || (b.valor - a.valor));
  const mensal = ss.filter((s) => !s.congelada && (!s.fim || s.fim >= hoje) && ['saida', 'cartao'].includes(s.tipo)).reduce((a, s) => a + (s.freq === 'mensal' ? s.valor / (s.meses || 1) : s.freq === 'anual' ? s.valor / 12 : s.freq === 'semanal' ? s.valor * 4.33 : s.valor * 30), 0);
  const fr = (s) => ({ mensal: (s.meses || 1) > 1 ? `a cada ${s.meses} meses` : `todo dia ${s.dia || +s.inicio.slice(8)}`, anual: 'anual', semanal: 'semanal', diaria: 'diária' }[s.freq] || s.freq);
  return `${topoVoltar('repetições')}
    <p class="txt" style="padding-top:10px">Lançamentos que se repetem. Os próximos ${A.E.config.horizonte_meses || 12} meses já aparecem nos saldos. Fixos de saída e cartão somam <b>${brl(mensal)}</b> por mês.</p>
    <div class="lista">${ss.map((s) => { const p = prox(s); return `<button class="item${s.congelada ? ' congelado' : ''}" data-editar-serie="${esc(s.id)}">${bolinha(s.tipo)}<span class="tx"><b>${esc(s.descricao)}${s.congelada ? ` <span class="tag gelo">${ic('floco')}congelada</span>` : ''}${s.fim && s.fim < hoje ? ' <span class="tag">encerrada</span>' : ''}</b>
      <small>${fr(s)}${s.dia_util ? ' (dia útil)' : ''} · ${esc(s.cartao_id ? nomeCartao(s.cartao_id) : nomeConta(s.conta_id))}${p ? ` · próxima ${ddmm(p.data)}` : ''}</small></span><span class="vl">${brl(s.valor)}</span></button>`; }).join('') || `<div class="vazio"><div class="ic">${ic('historico')}</div>Ao lançar algo, escolha "repete mensalmente" para ele aparecer aqui.</div>`}</div>
    <div class="acoes"><button class="btn" data-a="programar-salario">Programar salário (dias ${A.E.config.dia_adiantamento} e ${A.E.config.dia_salario})</button></div>`;
}

// ------------------------------------------------------------------ orçamento
function telaOrcamento() {
  const ym = A.ui.orcMes; const C = A.C;
  const gastos = Object.fromEntries(porCategoria(C, ym).map((c) => [c.categoria, c.valor]));
  const orc = Object.fromEntries(A.E.orcamento.filter((o) => o.mes === ym).map((o) => [o.categoria, o]));
  const cats = [...new Set([...Object.keys(orc), ...Object.keys(gastos), ...categoriasDe(A.E, 'saida').slice(0, 14)])];
  const tot = Object.values(orc).reduce((a, o) => a + o.valor, 0); const totG = cats.filter((c) => orc[c]).reduce((a, c) => a + (gastos[c] || 0), 0);
  return `${topoVoltar('orçamento', navMes('orcMes', ym))}
    <div class="resumo"><div class="kpi"><small>orçado</small><b>${brl(tot)}</b><span>${Object.keys(orc).length} categoria(s)</span></div><div class="kpi"><small>gasto nessas categorias</small><b class="${totG > tot && tot ? 'neg' : ''}">${brl(totG)}</b><span>${tot ? Math.round((totG / tot) * 100) + '% do orçado' : ''}</span></div></div>
    <p class="txt">Digite o limite de cada categoria (saídas + diários + cartão). Vazio = sem limite.</p>
    <form data-form="orcamento" class="barras">${cats.map((c) => { const g = gastos[c] || 0; const o = orc[c]; return `<div class="barra-h"><span>${esc(c)} <small class="mut">gasto ${brl(g)}</small></span>
      <input name="o::${esc(c)}" inputmode="decimal" value="${o ? fmtNum.format(o.valor) : ''}" placeholder="limite" style="width:120px;border:1px solid var(--linha);border-radius:9px;padding:6px 9px;text-align:right;background:var(--sup);color:var(--txt)">
      <div class="bt"><i class="${o ? (g > o.valor ? 'alerta' : 'ok') : ''}" style="width:${o ? Math.min(100, (g / (o.valor || 1)) * 100) : 0}%"></i></div></div>`; }).join('')}
      <div class="acoes" style="padding:10px 0"><button class="btn pri">Salvar orçamento</button><button class="btn" type="button" data-a="orc-copiar">Copiar de ${mesCurto(somaMes(ym, -1))}</button><button class="btn" type="button" data-a="orc-media">Sugerir pela média de 3 meses</button></div></form>`;
}

// ------------------------------------------------------------------ categorias e tags
function telaCategorias() {
  const div = divergencias(A.E);
  const uso = (cat) => A.E.lancamentos.filter((l) => l.categoria === cat).length;
  const grupo = (g, rot) => `<div class="sec">${rot}</div><div class="lista">${categoriasDe(A.E, g === 'entrada' ? 'entrada' : 'saida').map((c) => `<button class="item" data-cat="${esc(c)}" data-g="${g}"><span class="tx"><b>${esc(c)}</b><small>${uso(c)} lançamento(s)</small></span><span class="chev">›</span></button>`).join('')}</div>`;
  const tags = todasTags(A.E);
  return `${topoVoltar('categorias e tags')}
    ${div.length ? `<div class="sec">descrições com categorias diferentes (${div.length})</div><p class="txt">Descrições iguais ou parecidas deveriam ter a mesma categoria. Toque para padronizar com a mais usada.</p>
      <div class="lista">${div.slice(0, 30).map((d, i) => `<button class="item" data-div="${i}"><span class="tx"><b>${esc(d.nome)}</b><small>${d.cats.map(([c, n]) => `${esc(c)} (${n})`).join(' · ')}</small></span><span class="btn mini">padronizar</span></button>`).join('')}</div>` : ''}
    ${grupo('saida', 'categorias de gastos')}${grupo('entrada', 'categorias de entradas')}
    <div class="acoes"><button class="btn" data-a="nova-cat">Nova categoria</button></div>
    <div class="sec">tags</div>${tags.length ? `<div class="chips">${tags.map((t) => `<a class="chip" href="#lancamentos?q=${encodeURIComponent('#' + t)}" data-tag="${esc(t)}">#${esc(t)}</a>`).join('')}</div>` : '<p class="txt">Sem tags ainda. Use tags para marcar viagens, projetos ou pessoas (ex.: #viagem-rio).</p>'}`;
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
    <div class="sec">sua fase</div>${faseHtml}<div class="sec">o que merece atenção</div><div class="avisos">${achados.map(([c, ti, tx, link]) => link.startsWith('gasto:') ? `<button class="aviso ${cor[c]}" data-gasto="${esc(link.slice(6))}" data-ym="${ym}"><span><b>${esc(ti)}</b><br>${esc(tx)}</span></button>` : `<a class="aviso ${cor[c]}" href="${link}" style="color:inherit;text-decoration:none"><span><b>${esc(ti)}</b><br>${esc(tx)}</span></a>`).join('')}</div>`;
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
  return `${topoVoltar('dados e sincronização')}
    <p class="txt" style="padding-top:12px">${Nuvem.ativo() ? 'Seus dados ficam neste aparelho e no <b>financas.json</b> do seu OneDrive, sincronizados sozinhos. Cada aparelho junta o arquivo com o que tem: o que foi alterado por último vence, e exclusões são respeitadas.' : 'Seus dados ficam neste aparelho e num arquivo <b>financas.json</b> na sua pasta do OneDrive. Cada aparelho junta o arquivo com o que tem: o que foi alterado por último vence, e exclusões são respeitadas.'}</p>
    ${Nuvem.podeUsar() || Nuvem.configurado() ? `<div class="sec">OneDrive automático</div>${odHtml}` : ''}
    ${fs && !Nuvem.ativo() ? `<div class="sec">arquivo neste computador</div>
      ${h ? `<div class="lista"><div class="item">${ic('arquivo')}<span class="tx"><b>${esc(h.name || 'financas.json')}</b><small>${A.sinc.estado === 'reconectar' ? 'precisa de permissão de novo (o navegador pede a cada vez que abre)' : 'conectado: cada alteração é gravada no arquivo'}</small></span></div></div>
        <div class="acoes"><button class="btn pri" data-a="${A.sinc.estado === 'reconectar' ? 'reconectar' : 'sinc-agora'}">${A.sinc.estado === 'reconectar' ? 'Reconectar' : 'Sincronizar agora'}</button><button class="btn perigo" data-a="esquecer-arquivo">Desconectar</button></div>`
      : `<div class="acoes"><button class="btn" data-a="arq-existente">Usar arquivo existente</button><button class="btn" data-a="arq-novo">Criar financas.json</button></div>`}` : ''}
    <p class="txt">Última sincronização: <b>${ult}</b>${A.sinc.pendente ? ' · <b class="av">há alterações ainda não enviadas</b>' : ''}.</p>
    ${blocoDados(Nuvem.ativo() || (Arquivo.suportaGravar && Arquivo.handle))}
    <details class="como"><summary>Conflitos e versões guardadas</summary><div class="sec">conflitos resolvidos</div><div id="conflitos"><p class="txt">Carregando…</p></div>
    <div class="sec">versões guardadas neste aparelho</div><div id="versoes"><p class="txt">Carregando…</p></div></details>`;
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
      <p class="txt"><b>Extrato ou fatura do banco</b> (CSV ou OFX, como os do Nubank e Itaú): o app mostra o que é novo e ignora o que você já lançou; a categoria vem de descrições parecidas.</p>
      <div class="acoes"><label class="btn">${ic('upload')} Importar extrato ou fatura<input type="file" accept=".csv,.ofx,.txt,text/csv,application/x-ofx" data-a="importar-csv" hidden></label><button class="btn perigo" data-a="apagar-tudo">Apagar tudo neste aparelho</button></div></details>`;
}

// ------------------------------------------------------------------ previsões (deixar a projeção realista)
function telaPrevisoes() {
  const E = A.E; const c = E.config; const hoje = A.hoje;
  const L = E.lancamentos.filter((l) => !l.cancelado);
  const M = mediasPrevisao(E, L, hoje);
  const semFixo = { ...E, config: { ...c, previsao_fixo: {} } };
  const Mc = mediasPrevisao(semFixo, L, hoje);
  const cartoes = E.cartoes.filter((k) => k.ativo !== false);
  const linha = (k, nome, tipo, calc) => `<div class="prev-l">${bolinha(tipo, true)}<span class="tx"><b>${esc(nome)}</b><small>média: ${brl(M.mensal(calc))} por mês</small></span>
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
  return `${topoVoltar('previsões')}
    <p class="txt" style="padding-top:12px">O saldo previsto conta com o que você costuma gastar em diários e no cartão, sem repetições e parcelas (essas já estão lançadas). Hoje isso dá <b>${brl(totalMes)} por mês</b>, pelos últimos ${M.janela} dias. Deixe realista: marque gastos que não se repetem e, se preferir, defina um valor fixo.</p>
    <form data-form="previsoes" class="fs">
      <label class="check"><input type="checkbox" name="previsao_diario"${c.previsao_diario !== 'nenhuma' ? ' checked' : ''}> Prever diários</label>
      <label class="check"><input type="checkbox" name="previsao_cartao"${c.previsao_cartao !== false ? ' checked' : ''}> Prever compras no cartão</label>
      <label class="check"><input type="checkbox" name="orcamento_na_projecao"${c.orcamento_na_projecao !== false ? ' checked' : ''}> Mês com orçamento: usar o que falta gastar no lugar da média</label>
      <div class="sec" style="padding-left:0">quanto prever por mês</div>
      <div class="prev-lista">${linha('diario', 'Diários', 'diario', Mc.calcD)}${cartoes.map((k) => linha(k.id, k.nome, 'cartao', Mc.calcC[k.id] || 0)).join('')}</div>
      ${catsOrd.length ? `<div class="sec" style="padding-left:0">categorias fora da média</div><p class="mut" style="margin:0">Gastos que não são seus ou não se repetem (ex.: compras para a família reembolsadas).</p>
        <div class="chips">${catsOrd.map(([k, v]) => `<label class="chip chk${M.excl.includes(k) ? ' on' : ''}"><input type="checkbox" name="excl" value="${esc(k)}"${M.excl.includes(k) ? ' checked' : ''} hidden>${esc(k)} <small>${curto(v)}</small></label>`).join('')}</div>` : ''}
      <button class="btn pri largo">Salvar previsões</button></form>
    ${cands.length ? `<div class="sec">maiores gastos dos últimos ${M.janela} dias</div><p class="txt">Tire da média o que não vai se repetir (<b>pontual</b>) ou o que não é gasto seu, como compras para a família que são devolvidas (<b>fora da média</b>).</p>
      <div class="lista">${cands.map(({ k, ls, total }) => { const l = ls[0]; const fora = M.exclD.includes(k);
        return `<div class="item">${bolinha(l.tipo)}<span class="tx"><b>${esc(l.descricao)}${ls.length > 1 ? ` <span class="mut" style="font-weight:500">× ${ls.length}</span>` : ''}</b><small>${ls.length > 1 ? `${ls.length} vezes desde ${ddmm(ls.map((x) => x.data).sort()[0])}` : `${ddmm(l.data)} · ${esc(ondeDe(l))}`}${l.categoria ? ' · ' + esc(l.categoria) : ''}</small></span><span class="vl">${brl(total)}</span>
        ${ls.length > 1 ? `<button class="btn mini${fora ? ' pri' : ''}" data-fora-desc="${esc(k)}">${fora ? 'fora da média' : 'tirar da média'}</button>` : `<button class="btn mini${l.pontual ? ' pri' : ''}" data-pontual="${esc(l.id)}">${l.pontual ? 'pontual' : 'é pontual?'}</button>`}</div>`; }).join('')}</div>` : ''}`;
}

// ------------------------------------------------------------------ configurações
function telaConfig() {
  const c = A.E.config;
  return `${topoVoltar('configurações')}
    <form data-form="config" class="fs" style="padding-top:12px">
      <a class="btn largo" href="../config/" style="text-decoration:none;color:var(--txt);display:flex;justify-content:center;gap:8px">${ic('config')} Tema, cores e conta</a>
      <div class="lado"><label>Dia do adiantamento<input name="dia_adiantamento" type="number" min="1" max="31" value="${c.dia_adiantamento}"></label><label>Dia do salário<input name="dia_salario" type="number" min="1" max="31" value="${c.dia_salario}"></label></div>
      <label class="check"><input type="checkbox" name="ajustar_dia_util"${c.ajustar_dia_util ? ' checked' : ''}> Salário em fim de semana: antecipar para sexta</label>
      <a class="btn largo" href="#previsoes" style="text-decoration:none;color:var(--txt);display:flex;justify-content:center;gap:8px">${ic('fluxo')} Ajustar previsões de gastos</a>
      <label>Repetições geradas para os próximos (meses)<input name="horizonte_meses" type="number" min="3" max="36" value="${c.horizonte_meses || 12}"></label>
      <h3 style="margin:10px 0 0;font-size:15px">Respiro (avisar quando sobra para guardar)</h3>
      <label class="check"><input type="checkbox" name="r_ativo"${c.respiro.ativo ? ' checked' : ''}> Ativo</label>
      <div class="lado"><label>Avisar a partir de (R$)<input name="r_minimo" inputmode="decimal" value="${fmtNum.format(c.respiro.minimo || 0)}"></label><label>Colchão na conta (R$)<input name="r_colchao" inputmode="decimal" value="${fmtNum.format(c.respiro.colchao || 0)}"></label></div>
      <label>Olhar os próximos (meses)<input name="r_meses" type="number" min="1" max="12" value="${c.respiro.meses || 3}"></label>
      <h3 style="margin:10px 0 0;font-size:15px">Socorro (quando o saldo fica negativo)</h3>
      <label class="check"><input type="checkbox" name="s_ativo"${c.socorro.ativo ? ' checked' : ''}> Sugerir retirar dos porquinhos e devolver depois</label>
      <label class="check"><input type="checkbox" name="s_auto"${c.socorro.auto ? ' checked' : ''}> <span><b>Automático:</b> quando o saldo <b>lançado</b> (sem previsões) ficar abaixo do mínimo, já planejar a retirada dos porquinhos no dia e a devolução no primeiro dia em que der. O plano não entra no saldo; para ver como fica, toque em "ver com o socorro"</span></label>
      <label>Dividir a retirada<select name="s_dividir"><option value="proporcional"${c.socorro.dividir !== 'igual' ? ' selected' : ''}>pelo saldo de cada porquinho</option><option value="igual"${c.socorro.dividir === 'igual' ? ' selected' : ''}>igual entre os porquinhos</option></select></label>
      <div class="lado"><label>Manter na conta no mínimo (R$)<input name="s_folga" inputmode="decimal" value="${fmtNum.format(c.socorro.folga || 0)}"></label>
        <label>Devolver<select name="s_devolver"><option value="fim_mes"${c.socorro.devolver !== 'cedo' ? ' selected' : ''}>no fim do mês</option><option value="cedo"${c.socorro.devolver === 'cedo' ? ' selected' : ''}>assim que der</option></select></label></div>
      ${A.E.porquinhos.filter((p) => !p.arquivado).length ? `<p>Porquinhos que nunca entram no socorro:</p>${A.E.porquinhos.filter((p) => !p.arquivado).map((p) => `<label class="check"><input type="checkbox" name="s_excl" value="${esc(p.id)}"${(c.socorro.excluir || []).includes(p.id) ? ' checked' : ''}> ${esc(p.nome)}</label>`).join('')}` : ''}
      <button class="btn pri largo">Salvar</button></form>
    <p class="txt">Versão ${VERSAO} · funciona sem internet depois de aberto uma vez.</p>`;
}
