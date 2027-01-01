// =====================================================================================
//  Notas: dias dos hábitos e dos treinos
//  Treino por dia da semana: coluna.dias = [0 a 6, domingo = 0]. Sem dias em nenhuma, vale a sequência (o seguinte ao último feito).
//  Hábito com dias certos: habito.dias. Hábito de treino (treino: true) pode dizer de qual quadro (qt); os dias dele vêm do quadro.
// =====================================================================================
const SEMANA_ORD = [1, 2, 3, 4, 5, 6, 0]; const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const treinoDoHabito = (E, h) => { if (!h?.treino) return null; const q = h.qt && quadroDe(E, h.qt); return q?.m === 'treino' ? q : quadroTreino(E); };
const temAgenda = (q) => !!q && colsDe(q).some((c) => c.dias?.length);
const divisaoDoDia = (q, d) => colsDe(q).find((c) => c.dias?.includes(diaSemana(d)));
/** Próxima divisão com dia marcado, a partir de d (inclusive): {c, d}. */
function proximaMarcada(q, d) { for (let i = 0; i < 8; i++) { const x = addDias(d, i); const c = divisaoDoDia(q, x); if (c) return { c, d: x }; } return null; }
/** Dias da semana do hábito, em ordem; [] = qualquer dia. */
function diasDo(E, h) { if (h.freq) return []; const q = treinoDoHabito(E, h); const xs = temAgenda(q) ? [...new Set(colsDe(q).flatMap((c) => c.dias || []))] : h.dias || []; return SEMANA_ORD.filter((d) => xs.includes(d)); }
/** Quantos dias por semana valem como meta. */
const metaDias = (E, h) => diasDo(E, h).length || h.vezes || 7;
const ehFolga = (E, h, d) => { const xs = diasDo(E, h); return !!xs.length && !xs.includes(diaSemana(d)); };
const botoesDias = (xs, acao) => `<div class="dds" role="group" aria-label="Dias da semana">${SEMANA_ORD.map((d) => `<button type="button" class="${xs.includes(d) ? 'on' : ''}" aria-pressed="${xs.includes(d)}" aria-label="${DIAS_LONGOS[d]}" data-f="${acao}" data-v="${d}">${SEMANA[d]}</button>`).join('')}</div>`;
const trocarDia = (xs, d) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]);
const txtDias = (xs) => (xs.length === 7 ? 'todo dia' : xs.map((d) => SEMANA[d]).join(', '));

/** Uma janela para o quadro de treino: como escolher o treino do dia, em que dias e qual check-in ele marca. Grava ao fechar. */
function programarTreino(q, fi = fichaAtiva(q)) {
  const E = A.E; const cs = colsDe(q, fi); const hs = E.habitos.filter((h) => !h.freq && !h.un && !h.niv && quadroDe(E, h.q)).sort(porOrd); const liga = hs.find((h) => h.treino && treinoDoHabito(E, h)?.id === q.id); const por = {}; for (const c of cs) for (const d of c.dias || []) por[d] = c.id;
  const ed = { modo: cs.some((c) => c.dias?.length) ? 'dias' : 'seq', por, h: liga?.id || '', vezes: liga?.vezes || 3 }; const era = JSON.stringify(ed);
  /** Primeira vez por dia da semana: distribui os treinos como ponto de partida. */
  const sugerir = () => { const n = cs.length; const base = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] }[Math.min(6, n)]; base.forEach((d, i) => { ed.por[d] = cs[i % n].id; }); };
  const gravar = () => {
    if (JSON.stringify(ed) === era) return; const criar = ed.h === '+'; const nid = criar ? uid('H') : ed.h;
    alterar((E2) => {
      const Q = quadroDe(E2, q.id); if (!Q) return; for (const c of colsDe(Q, fi)) { const xs = ed.modo === 'dias' ? SEMANA_ORD.filter((d) => ed.por[d] === c.id) : []; if (xs.length) c.dias = xs; else delete c.dias; }
      if (criar) { let ci = E2.quadros.find((x) => x.m === 'checkins'); if (!ci) { ci = { id: uid('Q'), nome: 'Check-ins', m: 'checkins', tags: [], ord: proxOrd(E2.quadros), cols: [] }; E2.quadros.push(ci); } E2.habitos.push({ id: nid, q: ci.id, nome: q.nome, ic: 'halter', cor: 'cartao', un: '', meta: null, passo: null, vezes: ed.vezes, ord: proxOrd(E2.habitos.filter((x) => x.q === ci.id)) }); }
      for (const h of E2.habitos) { const meu = h.treino && treinoDoHabito(E2, h)?.id === q.id; if (h.id === nid && nid) { h.treino = true; h.qt = q.id; h.vezes = +ed.vezes || 3; } else if (meu) { h.treino = false; delete h.qt; } }
    }, 'Dias de treino atualizados');
  };
  const f = formulario(fichasDe(q).length > 1 ? `Dias de treino: ${nomeFicha(fi)}` : 'Dias de treino', ed, () => { const n = Object.values(ed.por).filter(Boolean).length; return `${chipsDe('Treino do dia', [['dias', 'Por dia da semana'], ['seq', 'Em sequência']], ed.modo, 'modo')}
    ${ed.modo === 'dias' ? `<div class="ag">${SEMANA_ORD.map((d) => { const c = cs.find((x) => x.id === ed.por[d]); return `<div class="ag-l" role="group" aria-label="${DIAS_LONGOS[d]}"><b>${SEMANA[d]}</b><div class="ag-c"><button type="button" class="chip${c ? '' : ' on'}" aria-pressed="${!c}" data-f="dia" data-v="${d}|">folga</button>${cs.map((x) => `<button type="button" class="chip${c === x ? ' on' : ''}" aria-pressed="${c === x}" data-f="dia" data-v="${d}|${esc(x.id)}">${corpo(focoDe(A.E, q, x), 'm')}${esc(x.nome.replace(/^treino /i, ''))}</button>`).join('')}</div></div>`; }).join('')}</div><p class="dica">${n ? `${n} ${n === 1 ? 'dia' : 'dias'} por semana. Você ainda pode fazer outro treino em qualquer dia.` : 'Escolha pelo menos um dia.'}</p>`
      : `<p class="dica">Vale o seguinte ao último feito, em qualquer dia: ${cs.map((c) => esc(c.nome)).join(', ')}.</p>${chipsDe('Meta de dias por semana', [1, 2, 3, 4, 5, 6, 7].map((k) => [k, String(k)]), +ed.vezes, 'vezes')}`}
    ${chipsDe('Check-in que ele marca', [[null, 'Nenhum'], ...hs.map((h) => [h.id, h.nome]), ['+', 'Criar um novo']], ed.h || null, 'h')}<p class="dica">Ao concluir um treino, esse check-in é marcado no dia, e tocar nele mostra o treino.</p><div class="pe"><button type="button" class="btn pri largo" data-a="fechar">Pronto</button></div>`; },
  { larga: true, aoFechar: gravar, mudar: { modo: (v) => { ed.modo = v; if (v === 'dias' && !Object.values(ed.por).some(Boolean)) sugerir(); }, dia: (v) => { const [d, id] = v.split('|'); if (id) ed.por[d] = id; else delete ed.por[d]; }, h: (v) => { ed.h = v || ''; } } });
}
