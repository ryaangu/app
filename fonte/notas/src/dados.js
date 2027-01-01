// =====================================================================================
//  Notas: dados, modelos de quadro, junção entre aparelhos e contas (sem tela)
// =====================================================================================
const VERSAO = 4; // 2: currículo · 3: vision board (blocos) e ligações · 4: página e as peças dela
const COLECOES = ['itens', 'quadros', 'habitos', 'checks', 'exercicios', 'sessoes', 'curriculo', 'blocos', 'comentarios', 'modelos', 'arquivo'];
const COM_COMENTARIO = ['itens', 'blocos', 'quadros', 'exercicios', 'habitos']; // quem pode receber comentário (ver comentarios.js)
/* itens: cartões e notas {nome, txt, lista:[{t,ok}], d (data), q (quadro), c (coluna), ok, feito, tags:[nome], liga:[ligação], rep e capa (ver repetir.js), dep (ver dependencias.js), ordOk (ver ordem.js), naoLiga (ver mencao.js), ord}
   blocos (vision board) e o formato das ligações: ver visao.js
   quadros: {nome, m (modelo), pasta (nome, ver pastas.js), cols:[{id,nome,fim,foco e dias (treino, ver corpo.js e agenda.js)}], tags:[nome], ord}
   habitos: {q, nome, ic, cor, un (unidade; vazio = sim/não), meta (por dia), passo (por toque), vezes (dias por semana), dias (dias certos), niv (nível de 1 a 5 por dia: junta por média), leva (nível: quadro sugerido quando está alto), treino, qt (quadro de treino), ord, ver agenda.js
    
     freq: 'sem' | 'mes' = meta do período inteiro (vezes ou, com unidade, alvoP); sem freq = todo dia}
   checks: id fixo por hábito e dia, para dois aparelhos caírem no mesmo registro {h, d, v}
   exercicios: {q, c (divisão), nome, series, reps, carga, ord}
   curriculo: ver cv.js
   sessoes: {q, c, div, d, ex:[{e, nome, s:[[reps, kg]]}]} */
const MODELOS = {
  kanban: { nome: 'Kanban', sub: 'A fazer, fazendo, feito', cols: ['A fazer', 'Fazendo', 'Feito'], fim: true, tarefa: true },
  pagina: { nome: 'Página', sub: 'KPIs, quadros, listas e textos juntos', cols: [] },
  visao: { nome: 'Vision board', sub: 'Fotos, frases, metas e ligações', cols: [] },
  checkins: { nome: 'Check-ins', sub: 'Água, leitura, estudos, corrida', cols: [] },
  treino: { nome: 'Treino', sub: 'Divisões, séries, cargas e evolução', cols: ['Treino A', 'Treino B', 'Treino C'] },
  cv: { nome: 'Currículo', sub: 'Conquistas com métricas, versões e PDF', cols: [] },
  swot: { nome: 'SWOT', sub: 'Forças, fraquezas, oportunidades, ameaças', cols: ['Forças', 'Fraquezas', 'Oportunidades', 'Ameaças'], mat: true },
  eisen: { nome: 'Eisenhower', sub: 'Separar o urgente do importante', cols: ['Fazer já', 'Agendar', 'Delegar', 'Descartar'], mat: true, tarefa: true },
  retro: { nome: 'Retrospectiva', sub: 'Continuar, parar, começar', cols: ['Continuar', 'Parar', 'Começar'] },
  livre: { nome: 'Em branco', sub: 'Você dá nome às colunas', cols: ['Coluna 1', 'Coluna 2'] },
};
const SEM_CARTAO = ['checkins', 'treino', 'cv', 'visao', 'pagina']; // quadros com tela própria
const HABITOS_PADRAO = [
  { nome: 'Academia', ic: 'halter', cor: 'cartao', un: '', meta: null, passo: null, vezes: 4, treino: true },
  { nome: 'Corrida', ic: 'corrida', cor: 'saida', un: 'km', meta: null, passo: null, vezes: 2 },
  { nome: 'Água', ic: 'gota', cor: 'pri', un: 'ml', meta: 2000, passo: 250, vezes: 7 },
  { nome: 'Estudos', ic: 'estudo', cor: 'economia', un: 'min', meta: 30, passo: 30, vezes: 5 },
  { nome: 'Leitura', ic: 'livro', cor: 'diario', un: 'pág.', meta: 10, passo: 10, vezes: 5 },
];
const vazio = () => ({ app: 'notas', versao: VERSAO, itens: [], quadros: [], habitos: [], checks: [], exercicios: [], sessoes: [], curriculo: [], blocos: [], comentarios: [], modelos: [], arquivo: [], excluidos: {}, atualizado: null });
function normalizar(E) {
  const out = { ...vazio(), ...(E || {}), versao: VERSAO };
  for (const c of COLECOES) out[c] = Array.isArray(E?.[c]) ? E[c].filter((r) => r && r.id) : [];
  // antes havia só o assunto Pessoal/Trabalho: Trabalho vira tag; Pessoal era o padrão de tudo e não vira nada
  for (const c of ['itens', 'quadros']) out[c] = out[c].map((r) => { if (Array.isArray(r.tags) && r.area === undefined) return r; const { area, ...x } = r; return { ...x, tags: Array.isArray(r.tags) ? r.tags : area === 't' ? ['Trabalho'] : [] }; });
  out.excluidos = { ...(E?.excluidos || {}) };
  return out;
}
/** Junta dois estados: por registro vence o "upd" mais novo; exclusões valem se forem mais novas. */
function juntar(a, b) {
  a = normalizar(a); b = normalizar(b); const out = { ...b, ...a, excluidos: { ...a.excluidos } };
  for (const [id, t] of Object.entries(b.excluidos)) if (!out.excluidos[id] || t > out.excluidos[id]) out.excluidos[id] = t;
  for (const c of COLECOES) {
    const m = new Map();
    for (const r of [...a[c], ...b[c]]) { const x = m.get(r.id); if (!x || (r.upd || '') > (x.upd || '') || ((r.upd || '') === (x.upd || '') && JSON.stringify(r) > JSON.stringify(x))) m.set(r.id, r); }
    out[c] = [...m.values()].filter((r) => !(out.excluidos[r.id] && out.excluidos[r.id] >= (r.upd || '')));
  }
  const limite = new Date(Date.now() - 400 * 864e5).toISOString();
  for (const [id, t] of Object.entries(out.excluidos)) if (t < limite) delete out.excluidos[id];
  out.atualizado = [a.atualizado, b.atualizado].filter(Boolean).sort().pop() || null;
  return out;
}
/** O mesmo cartão com textos diferentes escritos nos dois aparelhos desde a última sincronização: a versão que perde vira uma cópia, para nenhum texto sumir. */
function copiasDeConflito(local, outro, desde) {
  if (!desde) return []; const m = new Map(outro.itens.map((r) => [r.id, r])); const out = [];
  for (const a of local.itens) {
    const b = m.get(a.id); if (!b || a.upd === b.upd || a.upd <= desde || b.upd <= desde) continue;
    if ((a.txt || '') === (b.txt || '') && a.nome === b.nome) continue;
    const p = a.upd < b.upd ? a : b;
    out.push({ ...p, id: `${p.id}-C-${p.upd}`, nome: `${p.nome} (outra versão)` });
  }
  return out;
}
/** Quem foi excluído nesta mudança leva os seus comentários (e desfazer traz os dois de volta). havia: Map com os ids de antes. */
function tirarOrfaos(E, havia) { if (!E.comentarios.length) return; const ha = new Set([...COM_COMENTARIO.flatMap((c) => E[c].map((r) => r.id)), ...E.arquivo.flatMap((a) => a.junto.map(([, r]) => r.id))]); E.comentarios = E.comentarios.filter((c) => ha.has(c.de) || !havia.has(c.de)); }
const assinatura = (E) => COLECOES.map((c) => E[c].map((r) => r.id + '|' + r.upd).sort().join(',')).join(';') + JSON.stringify(Object.entries(E.excluidos).sort());

// ------------------------------------------------------------------ consultas
const porOrd = (a, b) => (a.ord || 0) - (b.ord || 0) || (a.id < b.id ? -1 : 1);
const proxOrd = (xs) => xs.reduce((m, x) => Math.max(m, x.ord || 0), 0) + 1;
const quadroDe = (E, id) => E.quadros.find((q) => q.id === id);
const colFim = (q) => q && q.cols.find((c) => c.fim);
/** Coluna em que o cartão aparece (se a dele sumiu, a primeira). */
const colDe = (q, t) => (q.cols.some((c) => c.id === t.c) ? t.c : q.cols[0]?.id);
/** Tags do cartão mais as do quadro dele. */
const tagsDe = (E, x) => [...new Set([...(x.tags || []), ...((x.q && quadroDe(E, x.q)?.tags) || [])])];
const todasTags = (E) => [...new Set([...E.quadros, ...E.itens].flatMap((x) => x.tags || []))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
/** Troca o nome de uma tag em tudo (novo vazio = remove; nome que já existe = junta as duas). */
function trocarTag(E, de, para) { for (const x of [...E.itens, ...E.quadros]) if (x.tags?.includes(de)) x.tags = [...new Set(x.tags.map((t) => (t === de ? para : t)).filter(Boolean))]; }
const ehTarefa = (E, t) => !!t.d || !!t.ok || !!MODELOS[quadroDe(E, t.q)?.m]?.tarefa || !!colFim(quadroDe(E, t.q));
/** Concluir e a coluna final andam juntos. */
function concluir(E, t, ok) {
  if (ok && !t.ok && travas(E, t).length) return false;
  const q = quadroDe(E, t.q); const f = colFim(q); const era = !!t.ok; const de = t.c;
  t.ok = ok; t.feito = ok ? hojeISO() : null;
  if (f) { if (ok && t.c !== f.id) { t.c = f.id; t.ord = proxOrd(E.itens.filter((x) => x.q === t.q && x.c === f.id)); } else if (!ok && t.c === f.id) t.c = q.cols.find((c) => !c.fim)?.id || t.c; }
  if (ok && !era) repetirCartao(E, t, de); else if (!ok && era) desrepetir(E, t);
  return true;
}
function moverCartao(E, t, q, c) {
  if (q && !t.ok && colFim(quadroDe(E, q))?.id === c && travas(E, t).length) return false;
  const antes = colFim(quadroDe(E, t.q))?.id === t.c && !!t.q; const era = !!t.ok; const de = t.c; t.q = q || null; t.c = q ? c : null;
  const f = colFim(quadroDe(E, q));
  if (f && c === f.id) { if (!t.ok) { t.ok = true; t.feito = hojeISO(); } } else if (f || antes) { t.ok = false; t.feito = null; }
  if (t.ok && !era) repetirCartao(E, t, de); else if (!t.ok && era) desrepetir(E, t);
  return true;
}
// check-ins
const idCheck = (h, d) => `CK-${h}-${d}`;
const valorDia = (E, h, d) => E.checks.find((x) => x.id === idCheck(h.id, d))?.v || 0;
/** O valor do dia é uma soma: quantidade com unidade, ou limite, em que cada toque conta mais uma vez. Nos outros, o dia vale 1. */
const somaVezes = (h) => !!(h.un || h.max);
/** Nível do dia, de 1 a 5: nunca soma, sempre média dos dias marcados. */
const NIVEIS = ['bem baixo', 'baixo', 'médio', 'alto', 'bem alto']; const NIVEL_ALTO = 4;
/** O valor de um período, a partir dos registros dele (com v > 0): média no nível, soma na quantidade e no limite, dias nos outros. Conta nova sobre hábito passa por aqui. */
const juntaChecks = (h, cs) => (h.niv ? (cs.length ? Math.round((cs.reduce((a, c) => a + c.v, 0) / cs.length) * 10) / 10 : 0) : somaVezes(h) ? cs.reduce((a, c) => a + c.v, 0) : cs.length);
const cumpriu = (h, v) => (h.un && h.meta ? v >= h.meta : v > 0);
function gravarCheck(E, h, d, v) { const id = idCheck(h.id, d); const x = E.checks.find((y) => y.id === id); if (x) x.v = v; else if (v) E.checks.push({ id, h: h.id, d, v }); }
function semanaDe(E, h, seg) {
  const v = Array.from({ length: 7 }, (_, i) => { const d = addDias(seg, i); return { d, v: valorDia(E, h, d) }; });
  return { dias: v, feitos: v.filter((x) => cumpriu(h, x.v)).length, media: h.niv ? juntaChecks(h, v.filter((x) => x.v)) : null, soma: v.reduce((a, x) => a + x.v, 0) };
}
// hábito com meta por semana ou por mês: conta o período inteiro
const iniPeriodo = (h, d) => (h.freq === 'mes' ? `${d.slice(0, 7)}-01` : h.freq === 'sem' ? inicioSemana(d) : d);
const antesPeriodo = (h, ini) => (h.freq === 'mes' ? iniPeriodo(h, addDias(ini, -1)) : addDias(ini, -7));
/** Quanto já foi no período do dia d: {v, alvo, ok, p}. */
function progresso(E, h, d) {
  if (h.niv) { const v = valorDia(E, h, d); return { v, alvo: 5, ok: v > 0, p: v / 5 }; }
  if (!h.freq) { const v = valorDia(E, h, d); return { v, alvo: h.un ? h.meta : 1, ok: cumpriu(h, v), p: h.un && h.meta ? Math.min(1, v / h.meta) : v ? 1 : 0 }; }
  const ini = iniPeriodo(h, d); const cs = E.checks.filter((c) => c.h === h.id && c.v && iniPeriodo(h, c.d) === ini); const v = somaVezes(h) ? cs.reduce((a, c) => a + c.v, 0) : cs.length; const alvo = h.un ? h.alvoP || null : h.vezes || 1; return { v, alvo, ok: h.max && alvo !== null ? v <= alvo : alvo ? v >= alvo : v > 0, p: alvo ? Math.min(1, v / alvo) : v ? 1 : 0, ...(h.max && alvo !== null ? { max: true, passou: v > alvo } : {}) };
}
/** Desde quando o hábito existe: o primeiro registro ou o dia em que foi criado (está no id). Um "no máximo" sem registro só conta a partir daí. */
const nasceuHabito = (E, h) => { const ts = parseInt(String(h.id).split('-')[1]?.slice(0, 8), 36); const c = ts > 1.6e12 && ts < Date.now() + 864e5 ? isoDe(new Date(ts)) : null; return E.checks.reduce((m, x) => (x.h === h.id && x.v && (!m || x.d < m) ? x.d : m), c) || hojeISO(); };
const NOME_PER = { sem: 'semana', mes: 'mês' };
/** Semanas seguidas na meta (a semana atual só conta quando já bateu). */
function semanasSeguidas(E, h, hoje = hojeISO()) {
  if (h.freq && h.max) { let ini = iniPeriodo(h, hoje); if (progresso(E, h, ini).passou) return 0; const de = iniPeriodo(h, nasceuHabito(E, h)); let n = 0; for (let i = 0; i < 260; i++) { ini = antesPeriodo(h, ini); if (ini < de || !progresso(E, h, ini).ok) break; n++; } return n; } // o período de agora só conta quando acabar
  if (h.freq) { let ini = iniPeriodo(h, hoje); let n = progresso(E, h, ini).ok ? 1 : 0; for (let i = 0; i < 260; i++) { ini = antesPeriodo(h, ini); if (!progresso(E, h, ini).ok) break; n++; } return n; }
  let seg = inicioSemana(hoje); const alvo = metaDias(E, h); let n = semanaDe(E, h, seg).feitos >= alvo ? 1 : 0;
  for (let i = 0; i < 260; i++) { seg = addDias(seg, -7); if (semanaDe(E, h, seg).feitos < alvo) break; n++; }
  return n;
}
// treino
const sessoesDe = (E, q) => E.sessoes.filter((s) => s.q === q).sort((a, b) => (a.d === b.d ? (a.id < b.id ? 1 : -1) : a.d < b.d ? 1 : -1));
/** Próxima divisão: a do próximo dia marcado ou, sem dias, a seguinte à última treinada. */
function proximaDivisao(E, q) {
  if (temAgenda(q)) { const h = hojeISO(); return proximaMarcada(q, E.sessoes.some((s) => s.q === q.id && s.d === h) ? addDias(h, 1) : h).c.id; }
  const cs = colsDe(q); const u = sessoesDe(E, q.id).find((s) => cs.some((c) => c.id === s.c)); if (!u) return cs[0]?.id;
  return cs[(cs.findIndex((c) => c.id === u.c) + 1) % cs.length].id;
}
/** Melhor série: maior carga; empate, mais repetições. */
const melhorSerie = (s) => s.reduce((m, x) => (!m || x[1] > m[1] || (x[1] === m[1] && x[0] > m[0]) ? x : m), null);
/** O mesmo exercício em outra ficha conta junto: o copiado (raiz) ou o de nome igual. Na mesma ficha, cada um tem o seu. */
function mesmoExercicio(E, id, q) {
  const x = E.exercicios.find((y) => y.id === id); const Q = quadroDe(E, q); if (!x || !Q) return () => false; const fi = new Map(Q.cols.map((c) => [c.id, c.ficha || ''])); const minha = fi.get(x.c); const ex = new Map(E.exercicios.map((y) => [y.id, y])); const raiz = x.raiz || x.id; const n = norm(x.nome);
  return (s, y) => { const z = ex.get(y.e); if (z ? fi.get(z.c) === minha : fi.has(s.c)) return false; return y.e === raiz || (z?.raiz || '') === raiz || norm(y.nome || z?.nome || '') === n; };
}
const historico = (E, id, q, igual = mesmoExercicio(E, id, q)) => sessoesDe(E, q).map((s) => ({ s, x: s.ex.find((y) => y.e === id) || s.ex.find((y) => igual(s, y)) })).filter((y) => y.x && y.x.s.length).map(({ s, x }) => ({ d: s.d, id: s.id, s: x.s, m: melhorSerie(x.s), vol: x.s.reduce((a, y) => a + y[0] * y[1], 0) }));
const txtSerie = (x) => (x[1] ? `${num(x[0])} × ${num(x[1])} kg` : `${num(x[0])} rep.`);
const txtSeries = (s) => (s.every((x) => x[1] === s[0][1]) ? `${s.map((x) => num(x[0])).join(', ')}${s[0][1] ? ` × ${num(s[0][1])} kg` : ' rep.'}` : s.map((x) => (x[1] ? `${num(x[0])}×${num(x[1])}` : num(x[0]))).join(' · '));
const planoEx = (x) => `${num(x.series)} × ${x.reps || '—'}${x.carga ? ` · ${num(x.carga)} kg` : ''}`;
