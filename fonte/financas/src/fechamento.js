// =====================================================================================
//  Fechamento do mês, conferência com o banco e as opções dos lançamentos frequentes
//  E.config.fechados: { 'aaaa-mm': dia } · E.config.conferido: dia · E.config.frequentes: { nome: { f: posição entre os fixos, o: escondido, n: apelido } }
// =====================================================================================
const mesFechar = () => (+A.hoje.slice(8) <= 10 ? somaMes(ymDe(A.hoje), -1) : ymDe(A.hoje));
const temGasto = (ym) => A.E.lancamentos.some((l) => ymDe(l.data) === ym && !l.cancelado);
function telaFechamento() {
  if (!A.ui.fecMes) A.ui.fecMes = mesFechar(); const C = A.C; const ym = A.ui.fecMes; const h = ymDe(A.hoje); const t = totaisMes(C, ym); const L = gastosDoMes(ym); const gastou = somaV(L); const ant = somaMes(ym, -1); const nx = somaMes(ym, 1); const parcial = ym >= h; const res = arred(t.recebido - gastou); const feito = (A.E.config.fechados || {})[ym];
  const topo = topoVoltar('fechamento', pc() ? navMes('fecMes', ym) : ''); if (!temGasto(ym) || ym > h) return `${topo}<div class="vazio"><div class="ic">${ic('cal')}</div>${ym > h ? `${mesNome(ym)} ainda não começou.` : `Nada lançado em ${mesNome(ym)}.`}</div>`;
  const lin = (r, v, cls = '', n = '') => `<div><span>${r}${n ? ` <small>${n}</small>` : ''}</span><b class="${cls}">${v}</b></div>`; const gAnt = temGasto(ant) ? somaV(gastosDoMes(ant).filter((l) => !parcial || +l.data.slice(8) <= +A.hoje.slice(8))) : 0; const gAte = parcial ? somaV(L.filter((l) => l.data <= A.hoje)) : gastou; const dif = gAnt ? arred(gAte - gAnt) : 0;
  // categorias que mais fugiram do costume
  const cats = new Set(L.map(catDe)); const an = [1, 2, 3].map((i) => somaMes(ym, -i)).filter((m) => gastosDoMes(m).length); for (const m of an) for (const l of gastosDoMes(m)) cats.add(catDe(l));
  const desv = an.length ? [...cats].filter((c) => c !== SEM_CAT).map((c) => { const dia = parcial ? +A.hoje.slice(8) : 31; const v = somaV(L.filter((l) => catDe(l) === c && +l.data.slice(8) <= dia)); const med = arred(an.reduce((a, m) => a + somaV(gastosDoMes(m).filter((l) => catDe(l) === c && +l.data.slice(8) <= dia)), 0) / an.length); return { c, v, med, d: arred(v - med) }; }).filter((x) => Math.abs(x.d) >= Math.max(30, x.med * 0.15)) : [];
  const mais = desv.filter((x) => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 3); const menos = desv.filter((x) => x.d < 0).sort((a, b) => a.d - b.d).slice(0, 3);
  const linD = (x) => { const v = visualCat(x.c); return `<button class="item" data-gasto="${esc(x.c)}" data-ym="${ym}"><span class="cat-ic" style="--c:${v.cor}">${ic(v.ic)}</span><span class="tx"><b>${esc(x.c)}</b><small>${brl(x.v)}, o costume é ${brl(x.med)}</small></span><span class="vl ${x.d > 0 ? 'fe-mais' : 'pos'}">${x.d > 0 ? '+' : '−'}${brl(Math.abs(x.d))}</span></button>`; };
  const lims = A.E.orcamento.filter((o) => o.mes === ym).map((o) => ({ ...o, g: somaV(L.filter((l) => catDe(l) === o.categoria)) })); const passou = lims.filter((o) => o.g > o.valor + 0.004);
  const pend = C.todos.filter((l) => !l._pago && l.tipo !== 'cartao' && l.tipo !== 'ajuste' && !l.prevista && !l.auto && ymDe(l.data) === ym && l.data <= A.hoje).sort((a, b) => a.data.localeCompare(b.data));
  // limites do mês seguinte: as maiores categorias, com o costume como ponto de partida
  const prox = A.E.orcamento.filter((o) => o.mes === nx); const cand = [...cats].filter((c) => c !== SEM_CAT).map((c) => ({ c, med: arred([ym, ...an].slice(0, 3).reduce((a, m) => a + somaV(gastosDoMes(m).filter((l) => catDe(l) === c)), 0) / Math.min(3, an.length + 1)) })).filter((x) => x.med >= 50).sort((a, b) => b.med - a.med); const mostrar = [...prox.map((o) => ({ c: o.categoria, med: cand.find((x) => x.c === o.categoria)?.med || 0, o })), ...cand.filter((x) => !prox.some((o) => o.categoria === x.c))].slice(0, Math.max(4, prox.length));
  const copiar = lims.filter((o) => !prox.some((p) => p.categoria === o.categoria));
  const resumo = `<section class="ct-det fe-t"><div class="ct-h"><span>${mesNome(ym)}${parcial ? ' até agora' : ''}</span></div><strong class="fe-r ${res < 0 ? 'neg' : 'pos'}">${brl(Math.abs(res))}</strong><p class="fe-s">${res >= 0 ? 'sobraram do que entrou' : 'gastos a mais do que entrou'}</p><div class="ct-l">${lin('entrou', brl(t.recebido))}${lin('gastou', brl(gastou), '', dif && Math.abs(dif) > gAnt * 0.03 ? `${brl(Math.abs(dif))} a ${dif > 0 ? 'mais' : 'menos'} que em ${mesNome(ant)}` : '')}${lin(t.guardado < 0 ? 'tirou dos porquinhos' : 'guardou', brl(Math.abs(t.guardado)), '', t.guardado > 0 && t.recebido ? `${Math.round(t.economizado * 100)}% do que entrou` : '')}</div></section>`;
  const pendente = `${pend.length ? `<div class="sec">ficou pendente</div><div class="lista px">${pend.slice(0, 8).map(linhaProximo).join('')}</div>` : ''}`;
  const costume = `${mais.length ? `<div class="sec">passou do costume</div><div class="lista">${mais.map(linD).join('')}</div>` : ''}${menos.length ? `<div class="sec">gastou menos</div><div class="lista">${menos.map(linD).join('')}</div>` : ''}`;
  const limites = `${lims.length ? `<div class="sec">limites de ${mesNome(ym)}</div><p class="txt">${passou.length ? `Passou em ${passou.map((o) => `<b>${esc(o.categoria)}</b> (${brl(o.g)} de ${brl(o.valor)})`).join(', ')}.` : `Você ficou dentro ${lims.length > 1 ? `dos ${lims.length} limites` : 'do limite'}.`}</p>` : ''}`;
  const proximo = `<div class="sec">limites para ${mesNome(nx)}</div><div class="lista">${mostrar.map(({ c, med, o }) => { const v = visualCat(c); return `<button class="item" data-fe="limite" data-v="${esc(c)}" data-m="${med}"><span class="cat-ic" style="--c:${v.cor}">${ic(v.ic)}</span><span class="tx"><b>${esc(c)}</b><small>costuma dar ${brl(med)}</small></span>${o ? `<span class="vl">${brl(o.valor)}<small>limite</small></span>` : '<span class="btn mini">definir</span>'}</button>`; }).join('')}</div>${copiar.length ? `<div class="acoes"><button class="btn" data-fe="copiar">${ic('repete')} repetir ${copiar.length > 1 ? `os ${copiar.length} limites` : 'o limite'} de ${mesNome(ym)}</button></div>` : ''}
    ${ym < h ? `<div class="pl-pe">${feito ? `<p class="txt">${ic('ok')} Mês fechado em ${ddmm(feito)}.</p>` : '<button type="button" class="btn pri largo" data-fe="fechar">Concluir o fechamento</button>'}</div>` : ''}`;
  const n = colunas(); if (n === 1) return topo + resumo + pendente + costume + limites + proximo; return topo + (n === 3 ? emColunas(resumo + pendente, costume + limites, proximo) : emColunas(resumo + pendente + limites, costume + proximo));
}
/** Avisos de rotina em Saldos: fechamento (até o dia 10) e conferência (a cada 7 dias). */
function avisosRotina() {
  const out = [avisoReajuste(), avisoDevem()].filter(Boolean); const ant = somaMes(ymDe(A.hoje), -1); const cfg = A.E.config;
  if (+A.hoje.slice(8) <= 10 && temGasto(ant) && !(cfg.fechados || {})[ant]) out.push(`<button class="aviso" data-fe="abrir" data-v="${ant}"><span class="ico">${ic('cal')}</span><span><b>Fechamento de ${mesNome(ant)}</b><br>Veja como foi o mês e deixe os limites prontos.</span></button>`);
  const d = cfg.conferido ? -diasAte(cfg.conferido) : null; if (A.C.contas.length && (d === null || d >= 7)) out.push(`<button class="aviso" data-fe="conferir"><span class="ico">${ic('banco')}</span><span><b>Conferir com o banco</b><br>${d === null ? 'Confirme se os saldos do app são os de verdade.' : `A última vez foi há ${d} dias.`}</span></button>`);
  return out.length ? `<div class="avisos">${out.join('')}</div>` : '';
}

// ------------------------------------------------------------------ conferir com o banco
function abrirConferir() {
  const linhas = [...A.C.contas.map((c) => ({ id: c.id, k: 'c', nome: c.nome, v: arred(A.C.saldoConta(c.id, A.hoje, true) + A.C.guardadoConta(c.id)), g: A.C.guardadoConta(c.id), ico: 'banco' })), ...pqAtivos().map((p) => ({ id: p.id, k: 'p', nome: p.nome, v: A.C.saldoPorquinho(p.id), ico: 'porco' }))];
  const el = abrirCamada(`<p class="txt" style="padding-top:12px">Digite o saldo que aparece no banco agora. Pode deixar em branco o que não quiser conferir.</p><form class="cf">${linhas.map((l, i) => `<div class="cf-i"><span class="cat-ic" style="--c:${l.k === 'c' ? '#4E86B8' : '#2F9F94'}">${ic(l.ico)}</span><span class="tx"><b>${esc(l.nome)}</b><small>no app: ${brl(l.v)}${l.g > 0.004 ? `, com ${brl(l.g)} de colchão` : ''}</small></span><input inputmode="decimal" data-i="${i}" placeholder="no banco" aria-label="Saldo no banco, ${esc(l.nome)}"><p class="cf-d" data-d="${i}"></p></div>`).join('')}<div class="pl-pe"><button class="btn pri largo">Está tudo certo</button></div></form>`, { titulo: 'conferir com o banco' });
  const ler = (i) => { const x = el.querySelector(`[data-i="${i}"]`).value.trim(); if (!x) return null; const v = lerNumero(x.replace('−', '-')); return Number.isNaN(v) ? null : arred(v); }; const difs = () => linhas.map((l, i) => ({ l, b: ler(i) })).filter((x) => x.b !== null).map((x) => ({ ...x, d: arred(x.b - x.l.v) }));
  el.addEventListener('input', () => { const D = difs(); linhas.forEach((l, i) => { const x = D.find((y) => y.l === l); const p = el.querySelector(`[data-d="${i}"]`); p.className = `cf-d ${!x ? '' : Math.abs(x.d) < 0.01 ? 'ok' : 'dif'}`; p.textContent = !x ? '' : Math.abs(x.d) < 0.01 ? 'igual' : `${brl(Math.abs(x.d))} a ${x.d > 0 ? 'mais' : 'menos'} no banco`; }); const n = D.filter((x) => Math.abs(x.d) >= 0.01).length; el.querySelector('.pl-pe button').textContent = n ? `Acertar ${n} saldo${n > 1 ? 's' : ''}` : 'Está tudo certo'; });
  el.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); const D = difs().filter((x) => Math.abs(x.d) >= 0.01);
    await alterar((E) => { const out = [E.config]; E.config.conferido = A.hoje;
      for (const { l, b, d } of D) { const x = l.k === 'p' && d > 0 ? { id: uid('L'), tipo: 'rendimento', porquinho_id: l.id, conta_id: null, valor: d, data: A.hoje, pago: true, descricao: `Rendimento ${l.nome}`, tags: [] } : { id: uid('L'), tipo: 'ajuste', porquinho_id: l.k === 'p' ? l.id : null, conta_id: l.k === 'c' ? l.id : null, valor: b, data: A.hoje, pago: true, descricao: `Saldo do banco (${l.nome})`, tags: [] }; E.lancamentos.push(x); out.push(x); }
      return out; }, D.length ? `${D.length} saldo${D.length > 1 ? 's' : ''} acertado${D.length > 1 ? 's' : ''}` : 'Conferido'); fecharCamada();
  };
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest?.('[data-fe]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.fe; const ym = A.ui.fecMes; const nx = ym && somaMes(ym, 1);
  if (k === 'abrir') { A.ui.fecMes = b.dataset.v || mesFechar(); irPara('#fechamento'); } else if (k === 'conferir') abrirConferir(); else if (k === 'limite') formLimite(b.dataset.v, nx, +b.dataset.m);
  else if (k === 'copiar') await alterar((E) => { const out = []; for (const o of E.orcamento.filter((x) => x.mes === ym)) if (!E.orcamento.some((x) => x.mes === nx && x.categoria === o.categoria)) { const x = { id: `O-${nx}-${norm(o.categoria).replace(/ /g, '-')}`, mes: nx, categoria: o.categoria, valor: o.valor }; delete E.excluidos[x.id]; E.orcamento.push(x); out.push(x); } return out; }, `Limites repetidos em ${mesNome(nx)}`);
  else if (k === 'fechar') { await alterar((E) => { E.config.fechados = { ...(E.config.fechados || {}), [ym]: A.hoje }; return [E.config]; }, `${mesNome(ym)[0].toUpperCase()}${mesNome(ym).slice(1)} fechado`); window.scrollTo(0, 0); }
}, true);

// ------------------------------------------------------------------ frequentes: fixar, renomear, ordenar, esconder
Object.assign(IC, { tacha: '<path d="M9 4h6l-1 6 3 3.5H7L10 10 9 4z"/><path d="M12 13.5V20"/>', pega: '<path d="M5 9h14M5 15h14"/>' });
/** Janela do "repetir" do "+": tudo à vista, e cada toque já vale. foco: nome em que a pessoa segurou, para abrir nele. */
function organizarFrequentes(foco = null) {
  let nomeando = null; const cabem = pc() ? 3 : 4; let arr = null; let el = null;
  const linha = (x) => { const v = visualCat(x.categoria || SEM_CAT); const icone = `<span class="cat-ic" style="--c:${v.cor}">${ic(v.ic)}</span>`; const sub = [ondeDe(x.preset), x.preset.valor && brl(x.preset.valor)].filter(Boolean).join(' · ');
    if (nomeando === x.k) return `<form class="item rep-i" data-re="${esc(x.k)}">${icone}<input class="rep-nome" value="${esc(el?.querySelector('.rep-nome')?.value ?? x.nome)}" maxlength="40" aria-label="Novo nome" enterkeyhint="done"><button class="btn mini pri">pronto</button></form>`;
    return `<div class="item rep-i${x.fixo ? ' fixo' : ''}${x.k === foco ? ' foco' : ''}" data-re="${esc(x.k)}">${x.fixo ? `<button type="button" class="rep-pega" data-rea="pega" aria-label="Mudar a ordem de ${esc(x.nome)}: arraste ou use as setas">${ic('pega')}</button>` : ''}${icone}
      <button type="button" class="tx" data-rea="nome" aria-label="Renomear ${esc(x.nome)}"><b>${esc(x.nome)}${ic('lapis')}</b><small>${esc(sub)}</small></button>${x.oculto ? '<button type="button" class="btn mini" data-rea="mostrar">mostrar</button>' : `<button type="button" class="ib${x.fixo ? ' on' : ''}" data-rea="fixar" aria-pressed="${x.fixo}" aria-label="${x.fixo ? 'Soltar' : 'Fixar'}">${ic('tacha')}</button><button type="button" class="ib" data-rea="esconder" aria-label="Esconder">${ic('olhoN')}</button>`}</div>`; };
  el = abrirViva(() => {
    const xs = frequentes(60, { todos: true }); const fixos = xs.filter((x) => x.fixo && !x.oculto); const uso = xs.filter((x) => !x.fixo && !x.oculto).slice(0, 12); const ocultos = xs.filter((x) => x.oculto); const sec = (t, ls) => (ls.length ? `<div class="sec">${t}</div><div class="lista rep-l">${ls.map(linha).join('')}</div>` : '');
    return `<p class="txt">No "+" cabem ${cabem}: primeiro os fixos, na ordem daqui, depois os que você mais usa. Toque no nome para renomear.</p>${sec('fixos', fixos)}${sec('mais usados', uso)}${sec('escondidos', ocultos)}${xs.length ? '' : '<div class="vazio">Quando você repetir um gasto, ele aparece aqui.</div>'}`;
  }, { titulo: 'repetir' });
  const corpo = el.querySelector('.fcorpo'); el.querySelector('.folha').classList.add('rep-j');
  const grava = (fn, msg) => alterar((E) => { const c = structuredClone(E.config.frequentes || {}); fn(c); const fs = Object.keys(c).filter((k) => c[k].f).sort((a, b) => c[a].f - c[b].f); fs.forEach((k, i) => { c[k].f = i + 1; }); for (const k in c) if (!Object.keys(c[k]).length) delete c[k]; E.config.frequentes = c; return [E.config]; }, msg);
  const nomear = async (f) => { const k = f.dataset.re; const n = f.querySelector('input').value.trim(); const x = frequentes(60, { todos: true }).find((y) => y.k === k); nomeando = null; if (!x || !n || n === x.nome) { atualizarVivas(); return; } await grava((c) => { c[k] = { ...c[k] }; if (n === x.original) delete c[k].n; else c[k].n = n; }, `Agora é ${n}`); };
  corpo.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); nomear(e.target); });
  corpo.addEventListener('focusout', (e) => { const f = e.target.closest('form'); if (f && !f.contains(e.relatedTarget) && nomeando) nomear(f); });
  corpo.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rea]'); if (!b) return; e.stopPropagation(); const k = b.closest('[data-re]').dataset.re; const nome = b.closest('.rep-i').querySelector('b').textContent; foco = null;
    if (b.dataset.rea === 'nome') { nomeando = k; atualizarVivas(); const i = corpo.querySelector('.rep-nome'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    else if (b.dataset.rea === 'fixar') { const ja = b.getAttribute('aria-pressed') === 'true'; grava((c) => { c[k] = { ...c[k] }; if (ja) delete c[k].f; else c[k].f = 1e6; }, ja ? `${nome} solto` : `${nome} fixado`); }
    else if (b.dataset.rea === 'esconder') grava((c) => { c[k] = { ...c[k], o: 1 }; delete c[k].f; }, `${nome} escondido`);
    else if (b.dataset.rea === 'mostrar') grava((c) => { c[k] = { ...c[k] }; delete c[k].o; }, `${nome} de volta`);
  });
  // ordem dos fixos: arrastar pela alça; quem sai do lugar são os vizinhos, então o dedo não perde a linha
  const ordem = () => [...corpo.querySelectorAll('.rep-i.fixo')].map((x) => x.dataset.re); const gravaOrdem = () => grava((c) => ordem().forEach((k, i) => { c[k] = { ...c[k], f: i + 1 }; }));
  corpo.addEventListener('pointerdown', (e) => { const p = e.target.closest('.rep-pega'); if (!p) return; e.preventDefault(); arr = { l: p.closest('.rep-i'), era: ordem().join() }; arr.l.classList.add('pego'); navigator.vibrate?.(8); });
  const mover = (e) => { if (!arr) return; const v = [...corpo.querySelectorAll('.rep-i.fixo')].find((x) => { if (x === arr.l) return false; const r = x.getBoundingClientRect(); return e.clientY > r.top && e.clientY < r.bottom; }); if (!v) return; const r = v.getBoundingClientRect(); const acima = arr.l.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_PRECEDING; if (acima ? e.clientY < r.top + r.height * 0.6 : e.clientY > r.top + r.height * 0.4) { if (acima) arr.l.after(v); else arr.l.before(v); navigator.vibrate?.(5); } };
  const largar = () => { if (!arr) return; const a = arr; arr = null; a.l.classList.remove('pego'); if (ordem().join() !== a.era) gravaOrdem(); };
  document.addEventListener('pointermove', mover); document.addEventListener('pointerup', largar); document.addEventListener('pointercancel', largar);
  corpo.addEventListener('keydown', async (e) => { const p = e.target.closest('.rep-pega'); if (!p || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const l = p.closest('.rep-i'); const k = l.dataset.re; const v = e.key === 'ArrowUp' ? l.previousElementSibling : l.nextElementSibling; if (!v) return; if (e.key === 'ArrowUp') l.after(v); else l.before(v); await gravaOrdem(); [...corpo.querySelectorAll('.rep-i')].find((x) => x.dataset.re === k)?.querySelector('.rep-pega')?.focus(); });
  el._aoFechar = () => { document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', largar); document.removeEventListener('pointercancel', largar); };
  corpo.querySelector('.foco')?.scrollIntoView({ block: 'center' });
}
