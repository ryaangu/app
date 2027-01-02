// =====================================================================================
//  Economias: deck de porquinhos, linha do tempo do que está guardado e o porquinho escolhido na própria tela
//  A.ui.pq: id ou '*' (todos). A.ui.pqRef: mês escolhido.
// =====================================================================================
const pqAtivos = () => A.E.porquinhos.filter((p) => !p.arquivado).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
/** Cor pelo banco no nome; se dois forem do mesmo banco, o segundo ganha a próxima cor livre. */
function coresPq() {
  const usadas = new Set(); const m = {}; const livres = ['#2F9F94', '#C46A9A', '#4FA37A', '#B0903A', '#6C7FD0', '#C77487', '#A97C5B'];
  pqAtivos().forEach((p) => { const banco = corCartao({ nome: `${p.nome} ${p.instituicao || ''}` }, -1); let c = banco && !usadas.has(banco) ? banco : livres.find((x) => !usadas.has(x)) || '#2F9F94'; if (!c) c = '#2F9F94'; usadas.add(c); m[p.id] = c; });
  return m;
}
const MOV_PQ = ['economia', 'resgate', 'rendimento', 'ajuste'];
const movsPq = (ids, ym) => A.C.todos.filter((l) => MOV_PQ.includes(l.tipo) && ids.includes(l.porquinho_id) && !l.auto && ymDe(l._dia || l.data) === ym).sort((a, b) => b.data.localeCompare(a.data));
function mesesPq(ids) {
  const h = ymDe(A.hoje); const L = A.C.todos.filter((l) => MOV_PQ.includes(l.tipo) && ids.includes(l.porquinho_id) && !l.auto); if (!L.length) return [];
  let de = L.filter((l) => l._pago).map((l) => ymDe(l._dia)).sort()[0] || h; if (de > h) de = h; if (de < somaMes(h, -12)) de = somaMes(h, -12); let ate = L.filter((l) => !l._pago).map((l) => ymDe(l.data)).sort().pop() || h; if (ate < h) ate = h; if (ate > somaMes(h, 6)) ate = somaMes(h, 6);
  const soma = (ym, real) => arred(ids.reduce((a, id) => a + A.C.saldoPorquinho(id, fimDoMes(ym), real), 0)); const hoje = soma(h, true); const out = [];
  for (let r = de; r <= ate; r = somaMes(r, 1)) out.push(r <= h ? { ref: r, total: soma(r, true), real: soma(r, true), sit: r < h ? 'paga' : 'aberta' } : { ref: r, total: soma(r, false), real: Math.min(hoje, soma(r, false) - 0.01), sit: '' });
  return out;
}
const barraMeta = (p, m) => `<span class="trilho"><i style="width:${m.pct}%"></i></span>`;
const textoMeta = (p, m) => (m.falta <= 0 ? 'meta batida' : m.porMes ? `guardar ${brl(m.porMes)} por mês até ${ddmmaa(p.data_meta)}` : m.atrasada ? `prazo passou, faltam ${brl(m.falta)}` : `faltam ${brl(m.falta)}`);

function telaEconomias() {
  const C = A.C; const pqs = pqAtivos(); const topo = `<header class="topo"><h1 style="padding-left:6px">economias</h1><button class="ib" data-a="novo-pq" aria-label="Novo porquinho">${ic('mais')}</button></header><div id="sinc" class="sinc"></div>`;
  if (!pqs.length) return `${topo}<div class="vazio"><div class="ic">${ic('porco')}</div>Crie um porquinho para guardar dinheiro: reserva, viagem, CDB…<br><br><button class="btn pri" data-a="novo-pq">Criar porquinho</button></div>`;
  const cores = coresPq(); if (pqs.length === 1) A.ui.pq = pqs[0].id; else if (!A.ui.pq || (A.ui.pq !== '*' && !cores[A.ui.pq])) A.ui.pq = '*';
  const todos = A.ui.pq === '*'; const ids = todos ? pqs.map((p) => p.id) : [A.ui.pq]; const ms = mesesPq(ids); if (!ms.some((x) => x.ref === A.ui.pqRef)) A.ui.pqRef = ymDe(A.hoje);
  const total = arred(pqs.reduce((a, p) => a + C.saldoPorquinho(p.id), 0));
  const deck = pqs.length > 1 ? `<div class="ct-deck" data-deck="pq"><button class="ct-c tudo${todos ? ' on' : ''}" data-ct="pq" data-v="*" aria-pressed="${todos}">${ic('porco')}<b>todos</b><strong>${brl(total)}</strong><small>${pqs.length} porquinhos</small></button>${pqs.map((p) => { const m = planoMeta(C, p); return `<button class="ct-c${A.ui.pq === p.id ? ' on' : ''}" style="--c:${cores[p.id]}" data-ct="pq" data-v="${esc(p.id)}" data-pqm="${esc(p.id)}" aria-pressed="${A.ui.pq === p.id}">${ic('porco')}<b>${esc(p.nome)}</b><strong>${brl(C.saldoPorquinho(p.id))}</strong><small>${m ? (m.falta <= 0 ? 'meta batida' : `${Math.round(m.pct)}% da meta`) : esc(p.rentabilidade || p.instituicao || 'sem meta')}</small>${m ? `<i class="fq-l"><i style="width:${m.pct}%"></i></i>` : ''}</button>`; }).join('')}</div>` : '';
  const atras = C.todos.filter((l) => l._atrasado && l.tipo === 'economia' && !l.virtual && ids.includes(l.porquinho_id)); const totAtras = somaV(atras);
  const aviso = atras.length ? `<div class="avisos"><button class="aviso av" data-ir="#lancamentos?f=atrasados&tipo=economia"><span class="ico">${ic('relogio')}</span><span><b>${brl(totAtras)} ainda não guardados</b>, de ${atras.length} economia${atras.length > 1 ? 's' : ''} atrasada${atras.length > 1 ? 's' : ''}. Só entram no total quando você marcar como pagas.</span></button></div>` : '';
  const linha = ms.length > 1 ? linhaTempo(ms, A.ui.pqRef, todos ? '#2F9F94' : cores[A.ui.pq], { attr: 'pqref', chave: `pq:${A.ui.pq}|${A.ui.pqRef}`, oque: 'guardado' }) : '';
  const [num, corpo] = destaque(acoesCurtas(montar())); return `${topo}${num}${deck}${linha}${aviso}${corpo}`;
  function montar() { const p = todos ? resumoPqs(pqs, cores, total) : detalhePq(pqs.find((x) => x.id === A.ui.pq), cores[A.ui.pq]); const [avisos, ano] = blocosEconomias(); const n = colunas(); return n === 3 ? (pc() ? principalELado : emColunas)(p, avisos, ano) : pc() ? principalELado(p, avisos + ano) : emColunas(p, avisos + ano); }
}
/** "Com valores a guardar": quanto fica com o que já está agendado no próximo mês que tem algo. */
function linhaAgendado(ids, guardado) { const g = agendadoPorquinhos(A.C, ids)[0]; return g ? `<div><span>com o agendado de ${mesNome(g.ym)}</span><b class="vs-ag">${brl(arred(guardado + g.v))}</b></div>` : ''; }
function linhasMes(ids, ym) {
  const L = movsPq(ids, ym); const s = (t, pago) => somaV(L.filter((l) => l.tipo === t && !!l._pago === pago)); const lin = (r, v, cls = '') => `<div><span>${r}</span><b class="${cls}">${v}</b></div>`;
  const g = s('economia', true); const r = s('resgate', true); const j = arred(s('rendimento', true) + L.filter((l) => l.tipo === 'ajuste' && l._pago && !l.inicial).reduce((a, l) => a + (l._efeito || 0), 0)); const falta = s('economia', false);
  const h = `${g ? lin(sobrio() ? 'guardado no mês' : 'guardado', brl(g)) : ''}${r ? lin('resgatado', brl(r)) : ''}${Math.abs(j) > 0.004 ? lin('rendimentos e ajustes', brlSinal(j), j > 0 ? 'pos' : '') : ''}${falta ? lin('a guardar', brl(falta)) : ''}`;
  return h || lin('movimentos', 'nenhum');
}
function resumoPqs(pqs, cores, total) {
  const C = A.C; const ref = A.ui.pqRef; const atual = ref === ymDe(A.hoje); const ids = pqs.map((p) => p.id); const ano = ref.slice(0, 4); const tm = Array.from({ length: 12 }, (_, i) => totaisMes(C, `${ano}-${pad2(i + 1)}`)); const eco = arred(tm.reduce((a, t) => a + t.guardado, 0)); const ent = arred(tm.reduce((a, t) => a + t.recebido, 0));
  const comMeta = pqs.map((p) => [p, planoMeta(C, p)]).filter(([, m]) => m); const porMes = comMeta.reduce((a, [, m]) => a + (m.falta > 0 && m.porMes ? m.porMes : 0), 0);
  return `<section class="ct-det" style="--c:#2F9F94"><div class="ct-h"><span>${atual ? 'total guardado' : `em ${mesNome(ref)}`}</span><strong>${brl(atual ? total : ids.reduce((a, id) => a + C.saldoPorquinho(id, fimDoMes(ref), ref < ymDe(A.hoje)), 0))}</strong></div><div class="ct-l">${atual ? linhaAgendado(ids, total) : ''}${linhasMes(ids, ref)}<div><span>economizado em ${ano}</span><b>${ent ? `${Math.round((eco / ent) * 100)}% · ` : ''}${brl(eco)}</b></div></div></section>
    ${comMeta.length ? `<div class="sec">Metas${porMes ? ` · ${brl(porMes)} por mês` : ''}</div><div class="lista">${comMeta.map(([p, m]) => `<button class="item meta-i" data-ct="pq" data-v="${esc(p.id)}" style="--c:${cores[p.id]}"><span class="cat-ic">${ic(m.falta <= 0 ? 'ok' : 'porco')}</span><span class="tx"><b>${esc(p.nome)}</b><small>${textoMeta(p, m)}</small>${barraMeta(p, m)}</span><span class="vl">${Math.round(m.pct)}%<small>de ${brl(p.meta)}</small></span></button>`).join('')}</div>` : ''}`;
}
function detalhePq(p, cor) {
  const C = A.C; const ref = A.ui.pqRef; const h = ymDe(A.hoje); const atual = ref === h; const m = planoMeta(C, p); const r = rendeuPorquinho(C, p.id); const L = movsPq([p.id], ref); const ac = (t, i, rot, cls = '') => `<button class="btn ${cls}" data-a="pq-acao" data-tipo="${t}" data-id="${esc(p.id)}">${ic(i)} ${rot}</button>`;
  return `<section class="ct-det" data-pqm="${esc(p.id)}" style="--c:${cor}"><div class="ct-h"><span>${atual ? 'guardado' : `em ${mesNome(ref)}`}</span><strong>${brl(atual ? C.saldoPorquinho(p.id) : C.saldoPorquinho(p.id, fimDoMes(ref), ref < h))}</strong></div>
      <div class="ct-l">${atual ? linhaAgendado([p.id], C.saldoPorquinho(p.id)) : ''}${linhasMes([p.id], ref)}${Math.abs(r) >= 0.01 ? `<div><span>rendimentos até hoje</span><b class="${r > 0 ? 'pos' : ''}">${brlSinal(r)}</b></div>` : ''}${p.rentabilidade ? `<div><span>rentabilidade</span><b>${esc(p.rentabilidade)}</b></div>` : ''}</div>
      ${m ? `<div class="cc-lim">${barraMeta(p, m)}<div><span>${textoMeta(p, m)}</span><span><b>${Math.round(m.pct)}%</b> de ${brl(p.meta)}</span></div></div>` : ''}
      <div class="ct-a">${ac('economia', 'mais', 'guardar', 'pri')}${ac('resgate', 'saida', 'resgatar')}${ac('rendimento', 'porcento', 'rendimento')}${ac('ajuste', 'alvo', 'ajustar saldo')}<button class="btn" data-pq="${esc(p.id)}">${ic('lapis')} ${m ? 'editar' : 'definir meta'}</button></div></section>
    <div class="sec">${L.length ? `${L.length} movimento${L.length > 1 ? 's' : ''} em ${mesNome(ref)}` : mesNome(ref)}</div>${L.length ? `<div class="lista">${L.map((l) => linhaLanc(l, { mostrarData: true, doPq: true })).join('')}</div>` : '<p class="txt">Nenhum movimento neste mês.</p>'}`;
}
/** Socorro, economias programadas, respiro e o economizado de cada mês. */
function blocosEconomias() {
  const C = A.C; const ano = A.hoje.slice(0, 4); const mesesAno = Array.from({ length: 12 }, (_, i) => `${ano}-${pad2(i + 1)}`); const tm = mesesAno.map((m) => totaisMes(C, m));
  const so = A.E.config.socorro?.auto ? { precisa: false } : socorro(C); const rs = respiro(C);
  if (sobrio()) return [blocosCurtos(C, so, rs) + blocoReserva(), anoEconomias(ano, mesesAno, tm)];
  const bloco = [];
  if (A.E.config.socorro?.auto) {
    const ap = A.socorroAuto || [];
    bloco.push(`<div class="sec">Socorro automático</div>${ap.length ? `<div class="lista">${ap.map((l) => linhaLanc(l, { mostrarData: true, doPq: true })).join('')}</div><p class="txt">${A.ui.soReal ? 'Planejado só sobre o que está <b>lançado</b>, sem as previsões.' : 'Planejado sobre o saldo <b>com previsões</b>: antecipa também o que você costuma gastar.'} No dia, toque em "Fiz no banco" no aviso da tela de Saldos.</p>${A.socorroSem ? `<p class="txt">${textoSemVoltar()}</p>` : ''}${A.atrapalha ? `<button class="btn largo" data-a="atrapalha">${ic('porco')} Ver o que impede a devolução</button>` : ''}` : A.socorroFalta ? '' : `<p class="txt">Ligado: nenhum aperto ${A.ui.soReal ? 'no que está lançado' : 'no saldo com previsões'} nos próximos 3 meses.</p>`}${A.socorroFalta ? `<p class="txt">${ap.length ? 'Mesmo com o plano, o' : 'Os porquinhos não têm saldo para cobrir: o'} saldo chega a <b class="neg">${brl(A.socorroFalta.pior.saldo)}</b> em ${ddmm(A.socorroFalta.pior.data)}. Faltam <b class="neg">${brl(A.socorroFalta.falta)}</b>.</p>` : ''}`);
  }
  const rdE = redistribuirEconomias(C);
  if (rdE.pend.length) { const naoCabe = somaV(rdE.sobra); const aperta = rdE.menorAntes.saldo < rdE.colchao - 0.004; // sem nada para mudar e com sobra: não dizer que cabe
    bloco.push(`<div class="sec">Economias programadas</div><p class="txt"><b>${brl(rdE.totalPend)}</b> em ${rdE.pend.length} economia(s) ainda por fazer.${aperta && (rdE.mudou || naoCabe > 0.004) ? ` Do jeito que estão, o saldo das contas chega a <b class="neg">${brl(rdE.menorAntes.saldo)}</b> em ${ddmmA(rdE.menorAntes.data)}${rdE.menorAntes.prev ? ', com as previsões' : ''}.` : ' Cabem no saldo.'}</p>
    ${aperta && (rdE.mudou || naoCabe > 0.004) ? `<button class="btn ${rdE.mudou ? 'pri ' : ''}largo" data-a="redistribuir">${ic('porco')} ${rdE.mudou ? 'Redistribuir sem ficar negativo' : 'Ver o que não cabe'}</button>` : ''}`); }
  if (so.precisa) {
    bloco.push(`<div class="sec">Socorro dos porquinhos</div><p class="txt">O saldo das contas ${so.limite ? `passa do limite (${brl(so.folga)})` : `fica abaixo de ${brl(so.folga)}`} em <b>${ddmm(so.retirada)}</b> (pior: <b class="neg">${brl(so.pior.saldo)}</b> em ${ddmm(so.pior.data)}).
      ${so.coberto ? `Retirando dos porquinhos só quando e quanto falta — ${so.etapas.filter((e) => e.coberto > 0).map((e) => `<b>${brl(e.coberto)}</b> em ${ddmm(e.data)}`).join(' + ')}, proporcional ao saldo de cada um — ${so.falta ? 'o buraco diminui, mas não fecha' : 'o caixa não fica negativo'}${so.devolucao ? `; tudo volta em <b>${ddmm(so.devolucao)}</b>${so.devolver === 'fim_mes' ? ' (fim do mês)' : ''}` : '. <b>Não há data para devolver</b> nos próximos meses: vale rever entradas e saídas'}.` : 'Os porquinhos não têm saldo para ajudar.'}
      ${so.falta ? `<br><b class="neg">Ainda faltam ${brl(so.falta)}.</b>` : ''}</p>
      ${so.coberto ? `<div class="acoes"><button class="btn pri" data-a="socorro">Programar socorro</button></div>` : ''}`);
  }
  if (rs.valor > 0) bloco.push(`<div class="sec">Respiro para guardar</div><p class="txt">Dá para guardar <b class="pos">${brl(rs.valor)}</b> ${rs.ehHoje ? 'hoje' : `a partir de ${ddmm(rs.data)}`} sem o saldo ficar abaixo de ${brl(rs.colchao)} nos próximos ${rs.meses} meses (menor saldo previsto: ${brl(rs.menor)} em ${ddmm(rs.quando)}).${partesRespiro(C, rs.valor).length > 1 ? ` ${textoPartes(partesRespiro(C, rs.valor)).replace(' Toque para guardar.', '')}` : ''}</p>
    <div class="acoes"><button class="btn pri" data-a="guardar-respiro">Guardar ${brl(rs.valor)}</button></div>`);
  return [bloco.join('') + blocoReserva(), anoEconomias(ano, mesesAno, tm)];
}
const anoEconomias = (ano, mesesAno, tm) => `<div class="sec">Economizado por mês em ${ano}</div>
    <div class="barras">${mesesAno.map((m, i) => { const t = tm[i]; const p = Math.round(t.economizado * 100); return t.recebido || t.guardado ? `<div class="barra-h"><span>${MESES_LONGOS[i]}</span><b>${p}% · ${brl(t.guardado)}</b><div class="bt"><i class="ok" style="width:${Math.max(0, Math.min(100, p))}%"></i></div></div>` : ''; }).join('') || '<p class="txt">Sem entradas neste ano ainda.</p>'}</div>`;


/** Os mesmos blocos no sóbrio: um número, uma linha e o "por quê". O que falta cobrir e o que não tem data para voltar ficam sempre à vista. */
function blocosCurtos(C, so, rs) {
  const out = []; const auto = A.E.config.socorro?.auto; const neg = (v) => `<b class="neg">${brl(v)}</b>`;
  if (auto) {
    const ap = A.socorroAuto || []; const tira = ap.filter((l) => l.tipo === 'resgate'); const volta = ap.filter((l) => l.tipo !== 'resgate'); const f = A.socorroFalta;
    const como = `${A.ui.soReal ? 'Planejado só sobre o que está <b>lançado</b>, sem as previsões.' : 'Planejado sobre o saldo <b>com previsões</b>: antecipa também o que você costuma gastar.'} No dia, toque em "Fiz no banco" no aviso da tela de Saldos.`;
    if (ap.length) out.push(`${numero('soc', 'Socorro automático', brl(somaV(tira)), '', `${tira.length ? `em ${tira.length} retirada${tira.length > 1 ? 's' : ''}, a partir de ${ddmmA(tira[0].data)}` : 'só devoluções'}${volta.length ? `; última devolução em ${ddmmA(volta[volta.length - 1].data)}` : ''}`, como)}<div class="lista">${primeiras('soc', ap.map((l) => linhaLanc(l, { mostrarData: true, doPq: true })), 3)}</div>${A.socorroSem ? `<p class="txt">${textoSemVoltar()}</p>` : ''}${A.atrapalha ? `<button class="btn largo" data-a="atrapalha">${ic('porco')} Ver o que impede a devolução</button>` : ''}`);
    else if (!f) out.push(`<div class="sec">Socorro automático</div><p class="txt">Nenhum aperto nos próximos 3 meses.</p>`);
    if (f) out.push(`${ap.length ? '' : '<div class="sec">Socorro automático</div>'}<p class="txt">${ap.length ? 'Mesmo com o plano, faltam' : 'Os porquinhos não cobrem: faltam'} ${neg(f.falta)}. O saldo chega a ${neg(f.pior.saldo)} em ${ddmm(f.pior.data)}.</p>`);
  }
  const rd = redistribuirEconomias(C);
  if (rd.pend.length) { const mal = rd.menorAntes.saldo < rd.colchao - 0.004 && (rd.mudou || somaV(rd.sobra) > 0.004); const n = rd.pend.length;
    out.push(`${numero('prog', 'Economias programadas', brl(rd.totalPend), '', mal ? `${n} por fazer; o saldo chega a ${neg(rd.menorAntes.saldo)} em ${ddmmA(rd.menorAntes.data)}` : `${n} por fazer, ${n > 1 ? 'cabem' : 'cabe'} no saldo`)}${mal ? `<button class="btn ${rd.mudou ? 'pri ' : ''}largo" data-a="redistribuir">${ic('porco')} ${rd.mudou ? 'Redistribuir sem ficar negativo' : 'Ver o que não cabe'}</button>` : ''}`); }
  if (so.precisa) {
    const et = so.etapas.filter((e) => e.coberto > 0); const pq = `O saldo das contas ${so.limite ? `passa do limite (${brl(so.folga)})` : `fica abaixo de ${brl(so.folga)}`} em <b>${ddmm(so.retirada)}</b>; o pior é ${neg(so.pior.saldo)}, em ${ddmm(so.pior.data)}.${so.coberto ? ` Retira só quando e quanto falta: ${et.map((e) => `<b>${brl(e.coberto)}</b> em ${ddmm(e.data)}`).join(', ')}, proporcional ao saldo de cada porquinho.` : ''}`;
    out.push(`${numero('ajuda', 'Socorro dos porquinhos', so.coberto ? brl(so.coberto) : brl(so.pior.saldo), so.coberto ? '' : 'neg', so.coberto ? `a retirar a partir de ${ddmm(so.retirada)}; ${so.devolucao ? `volta em ${ddmm(so.devolucao)}` : '<b>sem data para devolver</b>'}` : `em ${ddmm(so.pior.data)}, e os porquinhos não têm saldo para ajudar`, pq)}${so.falta ? `<p class="txt">Ainda faltam ${neg(so.falta)}.</p>` : ''}${so.coberto ? '<div class="acoes"><button class="btn pri" data-a="socorro">Programar socorro</button></div>' : ''}`);
  }
  if (rs.valor > 0) { const P = partesRespiro(C, rs.valor);
    out.push(`${numero('resp', 'Respiro para guardar', brl(rs.valor), 'pos', rs.ehHoje ? 'dá para guardar hoje' : `dá para guardar a partir de ${ddmm(rs.data)}`, `O saldo não fica abaixo de ${brl(rs.colchao)} nos próximos ${rs.meses} meses: o menor previsto é ${brl(rs.menor)}, em ${ddmm(rs.quando)}.${P.length > 1 ? ` ${textoPartes(P).replace(' Toque para guardar.', '')}` : ''}`)}<div class="acoes"><button class="btn pri" data-a="guardar-respiro">Guardar</button></div>`); }
  return out.join('');
}
