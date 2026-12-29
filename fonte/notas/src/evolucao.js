// =====================================================================================
//  Notas: comparar os meses (aberto pelo Ano e pelo fechamento; nada é gravado). Tudo é medido na hora, inclusive o dinheiro, que nunca vai para a nota do fechamento
//  O mês de referência é o último completo; o mês em curso aparece mais claro e fica fora da comparação
// =====================================================================================
/** Um número por mês para cada medida: [{k, nome, un, cor, ic, bom: 1 (mais é melhor) | -1 | 0, vs: [valor ou null]}] e os meses, do mais antigo ao atual. */
function dadosEvolucao(n = 6) {
  const h = hojeISO(); const agora = h.slice(0, 7); const E = A.E; const F = Fin.pronto() ? Fin : null;
  const iniN = [...E.checks.filter((c) => c.v).map((c) => c.d), ...E.sessoes.map((s) => s.d), ...E.itens.filter((t) => t.feito).map((t) => t.feito)].filter(Boolean).sort()[0] || h; const ini = iniN.slice(0, 7); const iniD = F ? F.C.todos.filter((l) => !l.virtual && !l.prevista && l._pago && ['entrada', 'saida', 'diario', 'cartao'].includes(l.tipo)).reduce((a, l) => (l.data < a ? l.data : a), h) : h; const iniF = iniD.slice(0, 7);
  const de = [ini, iniF].sort()[0]; const ms = []; for (let i = n - 1; i >= 0; i--) { const m = somaMesN(agora, -i); if (m >= de) ms.push(m); }
  const D = ms.map((m) => (m >= ini ? dadosMes(m) : null)); const DF = ms.map((m) => (F && m >= iniF ? finMes(m) : null)); const parcial = (d) => (+d.slice(8) > 5 ? d.slice(0, 7) : null); const fimDe = (m) => (m === agora ? h : noMes(m, 31));
  const xs = [
    { k: 'entrou', nome: 'Entrou', un: 'R$', cor: 'entrada', ic: 'cifrao', bom: 1, vs: DF.map((d) => (d ? d.entrou : null)) }, { k: 'gastou', nome: 'Gastou', un: 'R$', cor: 'saida', ic: 'cifrao', bom: -1, vs: DF.map((d) => (d ? d.gastou : null)) },
    { k: 'guardou', nome: 'Guardou', un: 'R$', cor: 'economia', ic: 'porco', bom: 1, vs: DF.map((d) => (d ? d.guardou : null)) },
    { k: 'saldo', nome: 'Saldo no fim do mês', un: 'R$', est: true, cor: 'pri', ic: 'cifrao', bom: 1, vs: ms.map((m, i) => (DF[i] ? F.C.contas.reduce((a, c) => a + F.C.saldoConta(c.id, fimDe(m), true), 0) : null)) }, { k: 'guardado', nome: 'Total guardado', un: 'R$', est: true, cor: 'economia', ic: 'porco', bom: 1, vs: ms.map((m, i) => (DF[i] ? F.E.porquinhos.filter((p) => !p.arquivado).reduce((a, p) => a + F.C.saldoPorquinho(p.id, fimDe(m)), 0) : null)) },
    { k: 'feitos', nome: 'Cartões concluídos', un: '', cor: 'cartao', ic: 'ok', bom: 1, vs: D.map((d) => (d ? d.feitos.length : null)) }, { k: 'prazo', nome: 'Feitos no prazo', un: '%', cor: 'cartao', ic: 'cal', bom: 1, vs: D.map((d) => (d ? d.prazo : null)) }, { k: 'treinos', nome: 'Treinos', un: '', cor: 'saida', ic: 'halter', bom: 1, vs: D.map((d) => (d ? d.treinos : null)) },
    ...E.habitos.filter((x) => quadroDe(E, x.q)).sort(porOrd).map((x) => ({ k: x.id, nome: x.nome, un: x.un || '', cor: x.cor, ic: x.ic, bom: x.menos || x.max ? -1 : 1, hab: true, vs: ms.map((m, i) => (D[i] ? E.checks.filter((c) => c.h === x.id && c.v && c.d.slice(0, 7) === m).reduce((a, c) => a + (somaVezes(x) ? c.v : 1), 0) : null)) })),
  ].filter((x) => x.vs.some((v) => v)).map((x) => { const p = x.vs.findIndex((v) => v); const d0 = x.hab ? E.checks.filter((c) => c.h === x.k && c.v).map((c) => c.d).sort()[0] : x.un === 'R$' ? iniD : iniN; return { ...x, vs: x.vs.map((v, i) => (i < p ? null : v)), fora: x.est ? null : parcial(d0) }; }); // antes do primeiro valor não havia o que medir; o mês em que o registro começou, se foi depois do dia 5, é incompleto (fora)
  return { ms, agora, xs };
}
/** O último mês completo contra a média dos anteriores (saldo e guardado, contra o mês anterior). null = ainda não há dois meses completos. */
function comparaMes(x, ms, agora) {
  const ps = x.vs.map((v, i) => [ms[i], v]).filter(([m, v]) => m !== agora && m !== x.fora && v !== null); if (ps.length < 2) return null; const [m, v] = ps.at(-1); const ant = ps.slice(x.est ? -2 : 0, -1); const media = ant.reduce((a, [, y]) => a + y, 0) / ant.length; const d = v - media;
  const pouco = Math.abs(d) < Math.max(x.un === 'R$' ? 1 : 0.5, Math.abs(media) * 0.03); return { m, v, media, d, n: ant.length, pouco, cls: pouco ? '' : d * x.bom > 0 ? 'pos' : 'neg', com: ant.length === 1 ? nomeMes(ant[0][0]) : `a média de ${ant.length} meses` };
}
function verEvolucao() {
  let n = 6; const el = abrirCamada('<div class="sm ev"></div>', { titulo: 'Comparar meses', larga: true, aoFechar: () => clearInterval(tm) }); el.querySelector('.folha').classList.add('ev-w'); const c = el.querySelector('.ev'); let era = Fin.estado; const tm = setInterval(() => { if (Fin.estado !== era) { era = Fin.estado; pinta(); } }, 300);
  const val = (v, un) => valorCom(un === 'R$' ? v : Math.round(v * 10) / 10, un);
  const linha = (x, ms, agora) => { const k = comparaMes(x, ms, agora); const xs = x.vs.map((v, i) => ({ v: v === null ? 0 : v, t: v === null ? '' : vCurto(v, x.un === '%' ? '%' : x.un), r: `${nomeMes(ms[i]).slice(0, 3)}${fechoDe(ms[i]) ? '<em class="ev-f" role="img" aria-label="mês fechado"></em>' : ''}`, cls: ms[i] === agora || ms[i] === x.fora ? 'curso' : '', vz: v === null })).filter((y) => !y.vz); const u = x.vs.at(-1);
    return `<section class="ev-c" style="--c:${cor(x.cor)}"><div class="ev-h">${ic(x.ic)}<b>${esc(x.nome)}</b><strong>${k ? val(k.v, x.un) : u === null ? '' : val(u, x.un)}<small>${k ? nomeMes(k.m) : `até ${ddmm(hojeISO())}`}</small></strong></div>${xs.length > 1 ? barras(xs, cor(x.cor)) : ''}<p class="${k?.cls || ''}">${!k ? 'A comparação começa com dois meses completos.' : k.pouco ? `Igual ${k.n === 1 ? `a ${k.com}` : `à ${k.com.slice(2)}`}.` : `${val(Math.abs(k.d), x.un)} ${k.d > 0 ? 'a mais' : 'a menos'} que ${k.com}.`}</p></section>`; };
  const pinta = () => {
    const { ms, agora, xs } = dadosEvolucao(n); const g = (t, ys) => (ys.length ? `<h3>${t}</h3><div class="ev-g">${ys.map((x) => linha(x, ms, agora)).join('')}</div>` : ''); const fechados = ms.filter((m) => fechoDe(m)).length; const espera = Fin.estado === 'trab' && !Fin.C;
    c.innerHTML = `<div class="chips" role="group" aria-label="Período">${[3, 6, 12].map((k) => `<button type="button" class="chip${n === k ? ' on' : ''}" aria-pressed="${n === k}" data-n="${k}">${k} meses</button>`).join('')}</div><p class="txt">${nomeMes(agora)[0].toUpperCase() + nomeMes(agora).slice(1)} ainda está em curso. Mês incompleto aparece mais claro e não entra na comparação.${fechados ? ' O ponto marca os meses que você fechou.' : ''}</p>${espera ? '<p class="txt">Carregando o Finanças…</p>' : ''}${g('Dinheiro', xs.filter((x) => x.un === 'R$' && !x.hab))}${g('Tarefas e treinos', xs.filter((x) => x.un !== 'R$' && !x.hab))}${g('Hábitos', xs.filter((x) => x.hab))}${xs.length ? '' : '<p class="txt">Ainda não há nada para comparar.</p>'}`;
  };
  c.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { n = +b.dataset.n; pinta(); } }); pinta();
}
