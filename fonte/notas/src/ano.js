// =====================================================================================
//  Notas: o ano numa tela (#ano): os cartões por mês, para ver os meses cheios. Arrastar para outro mês muda a data (regra em mover.js); sem arrastar, a data muda no próprio cartão
// =====================================================================================
const Ano = { y: null, abertos: new Set() };
const ultimoDia = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const somaMesN = (ym, n) => isoDe(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).slice(0, 7);
const noMes = (ym, dia) => `${ym}-${pad2(Math.min(dia, ultimoDia(ym)))}`;
const nomeMes = (ym) => MESES_LONGOS[+ym.slice(5, 7) - 1]; const maiuscula = (s) => s[0].toUpperCase() + s.slice(1);
/** Doze meses com [{t, d, n (quantas vezes se repete no mês), vira}]. Cada cartão conta uma vez por mês, mesmo que se repita todo dia. */
function dadosAno(y) {
  const E = A.E; const ms = Array.from({ length: 12 }, (_, i) => ({ ym: `${y}-${pad2(i + 1)}`, xs: [], alvos: [] })); const em = (d) => (d && d.slice(0, 4) === String(y) ? ms[+d.slice(5, 7) - 1] : null);
  for (const t of E.itens.filter(naTag)) {
    const m0 = em(t.d || (t.ok && t.feito)); if (m0) m0.xs.push({ t, d: t.d || t.feito, n: 1 });
    if (t.rep && !t.ok && t.d) { let x = depoisDe(t.rep, t.d); for (let i = 0; x.slice(0, 4) <= String(y) && i < 800; i++) { const m = em(x); if (m) { const v = m.xs.find((z) => z.t === t); if (v) v.n++; else m.xs.push({ t, d: x, n: 1, vira: true }); } x = depoisDe(t.rep, x); } }
  }
  if (!A.tag) for (const b of E.blocos) { const m = b.prazo && quadroDe(E, b.q) && em(b.prazo); if (m) m.alvos.push(b); }
  for (const m of ms) { m.xs.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : porOrd(a.t, b.t))); m.n = m.xs.length; m.feitos = m.xs.filter((x) => x.t.ok).length; }
  const usados = ms.filter((m) => m.n); const media = usados.reduce((a, m) => a + m.n, 0) / (usados.length || 1); for (const m of ms) m.cheio = m.n >= 6 && m.n >= media * 1.5;
  return { ms, semData: E.itens.filter((t) => !t.ok && !t.d && ehTarefa(E, t) && naTag(t)).sort(porOrd) };
}
function telaAno() {
  const h = hojeISO(); const y = Ano.y || (Ano.y = +h.slice(0, 4)); const { ms, semData } = dadosAno(y); const max = Math.max(1, ...ms.map((m) => m.n)); const cabe = pc() ? 8 : 5;
  const linha = (x) => { const q = quadroDe(A.E, x.t.q); const atras = !x.t.ok && x.d && x.d < h; return `<button class="an-e${x.t.ok ? ' feito' : ''}${x.vira ? ' vira' : ''}${atras ? ' atras' : ''}" style="--c:${cor(q?.icor || x.t.icor || CORES_CAT[0])}" data-a="abrir" data-id="${esc(x.t.id)}" data-cartao="${esc(x.t.id)}">${ic(x.t.ic || (x.t.rep ? 'repete' : q ? iconeQuadro(q) : 'nota'))}<span>${esc(x.t.nome)}</span><small>${x.d ? `${x.n > 1 ? `${x.n}x` : +x.d.slice(8)}` : ''}</small></button>`; };
  const quadro = (ym, titulo, xs, extra, pe = '') => { const ab = Ano.abertos.has(ym); const mostra = ab ? xs : xs.slice(0, xs.length > cabe + 1 ? cabe : cabe + 1); return `<section class="an-m${ym === h.slice(0, 7) ? ' agora' : ''}${xs.length ? '' : ' vz'}" data-mes="${ym}"><h2>${titulo}${extra}</h2><div class="an-xs">${mostra.map(linha).join('')}</div>${xs.length > mostra.length || ab ? `<button class="cl-m" data-a="ano-mais" data-v="${ym}">${ab ? 'mostrar menos' : `mais ${xs.length - mostra.length}`}</button>` : ''}${pe}</section>`; };
  const meses = ms.map((m) => { const f = fechoDe(m.ym); const pe = `${m.alvos.map((b) => `<button class="an-a" data-a="ir" data-v="q-${esc(b.q)}">${ic('alvo')}<span>Prazo: ${esc(b.nome || (b.ref && verRef(b.ref)?.nome) || 'meta')}</span><small>${+b.prazo.slice(8)}</small></button>`).join('')}${f ? `<button class="an-a" data-a="abrir" data-id="${esc(f.id)}">${ic('ok')}<span>Mês fechado</span></button>` : m.ym === mesDoFecho() ? `<button class="an-a" data-a="fechar_mes" data-v="${m.ym}">${ic('lua')}<span>Fechar ${nomeMes(m.ym)}</span></button>` : ''}`;
    return quadro(m.ym, maiuscula(nomeMes(m.ym)), m.xs, m.n ? `<small${m.cheio ? ' class="cheio"' : ''}>${m.cheio ? 'mês cheio · ' : ''}${m.feitos} de ${m.n}</small>` : '', pe); });
  const barras = `<div class="an-g" role="group" aria-label="Cartões por mês">${ms.map((m) => `<button data-a="ano-mes" data-v="${m.ym}" class="${m.cheio ? 'cheio' : ''}${m.ym === h.slice(0, 7) ? ' agora' : ''}" aria-label="${nomeMes(m.ym)}: ${plural(m.n, 'cartão', 'cartões')}, ${m.feitos} de ${m.n} feitos"><b>${m.n || ''}</b><i style="height:${Math.round((m.n / max) * 100)}%"><u style="height:${m.n ? Math.round((m.feitos / m.n) * 100) : 0}%"></u></i><small>${nomeMes(m.ym).slice(0, 3)}</small></button>`).join('')}</div>`;
  return `<header class="topo"><button class="ib so-cel seta" data-a="voltar" aria-label="Voltar">${ic('voltar')}</button><h1>${y}</h1>${y === +h.slice(0, 4) ? '' : '<button class="btn" data-a="ano-hoje">Este ano</button>'}<button class="ib" data-a="ir" data-v="calendario" aria-label="Ver por dia">${ic('cal')}</button><button class="ib" data-a="ano" data-v="-1" aria-label="Ano anterior">${ic('esq')}</button><button class="ib" data-a="ano" data-v="1" aria-label="Próximo ano">${ic('dir')}</button></header><div id="sinc" class="sinc"></div>${filtro()}${avisoFecho()}${barras}<div class="an-b"><button class="btn" data-a="evolucao">${ic('kpi')} Comparar meses</button>${y <= +h.slice(0, 4) ? `<button class="btn" data-a="fechar_ano" data-v="${y}">${ic('lua')} Resumo de ${y}</button>` : ''}</div><div class="an-ms">${meses.join('')}${semData.length ? quadro('sem', 'Sem data', semData.map((t) => ({ t, d: null, n: 1 })), `<small>${semData.length}</small>`) : ''}</div>`;
}
/** Soltou em outro mês: mantém o dia (ou o último do mês). ym 'sem' tira a data. */
function mudarDeMes(id, ym) {
  const t = A.E.itens.find((x) => x.id === id); const h = hojeISO(); if (!t || (t.d || '').slice(0, 7) === ym || (ym === 'sem' && !t.d)) { render(); return; } if (ym === 'sem' && t.rep) { toast('Cartão que se repete precisa de data'); render(); return; }
  const d = ym === 'sem' ? null : t.d ? noMes(ym, +t.d.slice(8)) : ym === h.slice(0, 7) ? h : `${ym}-01`; alterar((E) => { const x = E.itens.find((y) => y.id === id); x.d = d; }, d ? `Data: ${diaCurto(d)}` : 'Sem data');
}
const AC_ANO = {
  ano: (d) => { Ano.y += +d.v; Ano.abertos.clear(); render(); }, 'ano-hoje': () => { Ano.y = null; render(); }, 'ano-mais': (d) => { if (Ano.abertos.has(d.v)) Ano.abertos.delete(d.v); else Ano.abertos.add(d.v); render(); },
  evolucao: () => verEvolucao(), fechar_ano: (d) => verFechoAno(+d.v || undefined),
  'ano-mes': (d) => { const el = document.querySelector(`.an-m[data-mes="${d.v}"]`); if (!el) return; const topo = document.querySelector('.topo')?.getBoundingClientRect(); scrollTo({ top: el.getBoundingClientRect().top + scrollY - (topo && topo.top >= -1 ? topo.height : 0) - 60, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.classList.remove('foco'); void el.offsetWidth; el.classList.add('foco'); }, fechar_mes: (d) => verFecho(d.v || undefined),
};
