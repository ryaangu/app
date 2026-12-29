// =====================================================================================
//  Saldo previsto: uma barra por semana com o menor saldo dela (para cima, azul; para baixo, falta dinheiro).
//  Tocar ou deslizar o dedo mostra a semana e o que mais mexe nela.
// =====================================================================================
const PREV = new Map(); // id → dados do gráfico na tela
function semanasDe(dias) {
  const out = []; for (let i = 0; i < dias.length; i += 7) { const s = dias.slice(i, i + 7); if (s.length < 3 && out.length) { out[out.length - 1].ate = s[s.length - 1].data; for (const d of s) if (d.saldo < out[out.length - 1].menor.saldo) out[out.length - 1].menor = d; } else out.push({ de: s[0].data, ate: s[s.length - 1].data, menor: s.reduce((m, d) => (d.saldo < m.saldo ? d : m)) }); }
  return out;
}
/** id: um por lugar da tela. movimentos: false quando a série é uma simulação. */
function graficoPrevisto(id, dias, { sel = null, movimentos = true } = {}) {
  if (!dias.length) return ''; PREV.set(id, { dias, sel, movimentos, sem: semanasDe(dias), on: null }); return `<div class="pv" data-pv="${id}">${miolo(id)}</div>`;
}
function miolo(id) {
  const { dias, sel, sem } = PREV.get(id); const lim = limiteContas(A.E, sel); const cor = (v) => (v < -lim - 0.004 ? 'neg' : v < -0.004 ? 'lim' : '');
  const menor = dias.reduce((m, d) => (d.saldo < m.saldo ? d : m)); const passa = menor.saldo < -lim - 0.004; const corte = passa ? -lim - 0.004 : -0.004; const prim = dias.find((d) => d.saldo < corte); const nNeg = sem.filter((s) => s.menor.saldo < corte).length; // dentro do limite da conta é aviso, não falta de dinheiro
  const max = Math.max(0, ...sem.map((s) => s.menor.saldo)); const min = Math.min(0, ...sem.map((s) => s.menor.saldo)); const vao = max - min || 1; const z = (max / vao) * 100; // altura do zero, em %
  const iMenor = sem.findIndex((s) => s.menor.data === menor.data); const iMaior = sem.reduce((m, s, i) => (s.menor.saldo > sem[m].menor.saldo ? i : m), 0); const borda = (i) => (i < sem.length * 0.16 ? 'pe' : i > sem.length * 0.84 ? 'pd' : '');
  const cols = sem.map((s, i) => { const v = s.menor.saldo; const h = Math.max(1.5, (Math.abs(v) / vao) * 100); const m = ymDe(s.de); const novo = i === 0 || ymDe(sem[i - 1].de) !== m; const rot = (i === iMenor && v < -0.004) || (i === iMaior && v > 0.004); // a mais alta e a mais baixa, que nunca ficam atrás de outra barra; o valor da semana tocada aparece embaixo, por extenso
    return `<button type="button" class="pv-c ${cor(v)}" data-i="${i}" aria-label="Semana de ${ddmm(s.de)}: menor saldo ${brl(v)}"><span class="pv-a"><i style="${v < 0 ? `top:${z}%` : `bottom:${100 - z}%`};height:${h}%"></i>${rot ? `<b class="${borda(i)}" style="${v < 0 ? `top:calc(${z + h}% + 3px)` : `bottom:calc(${100 - z + h}% + 3px)`}">${curto(v)}</b>` : ''}</span><small>${novo ? MESES[+m.slice(5) - 1] : ''}</small></button>`; }).join('');
  const resumo = !prim ? `<b>No azul o tempo todo</b><span>o menor saldo é ${brl(menor.saldo)}, em ${ddmm(menor.data)}</span>` : `<b>${!passa ? (prim.data === dias[0].data ? 'Já começa usando o limite da conta' : `Usa o limite da conta a partir de ${ddmm(prim.data)}`) : prim.data === dias[0].data ? `Já começa ${lim ? 'além do limite da conta' : 'no vermelho'}` : `Falta dinheiro a partir de ${ddmm(prim.data)}`}</b><span>o pior é ${brl(menor.saldo)}, em ${ddmm(menor.data)}${lim ? `, ${passa ? 'além' : 'dentro'} do limite de ${brl(lim)}` : ''} · ${nNeg} de ${sem.length} semanas ${passa ? 'no vermelho' : 'usando o limite'}</span>${id === 'saldos' || id === 'horizonte' ? `<button type="button" class="btn mini" data-ir="#plano">${ic('boia')} montar um plano</button>` : ''}`;
  return `<div class="pv-r ${!prim ? '' : passa ? 'mal' : 'lim'}">${resumo}</div><div class="pv-cols">${cols}</div><div class="pv-d">${detalhePv(id)}</div>`;
}
function detalhePv(id) {
  const { sel, movimentos, sem, on } = PREV.get(id); const lim = limiteContas(A.E, sel); const cor = (v) => (v < -lim - 0.004 ? 'neg' : v < -0.004 ? 'lim' : '');
  let det = '<p class="pv-dica">Cada barra é o menor saldo da semana. Toque ou deslize para ver.</p>';
  if (on !== null) { const s = sem[on]; const ls = !movimentos ? [] : A.C.todos.filter((l) => !l._deles && l.tipo !== 'cartao' && TIPOS[l.tipo].sinal && (l._dia || l.data) >= s.de && (l._dia || l.data) <= s.ate && daConta(l, sel)).sort((a, b) => b.valor - a.valor).slice(0, 3);
    det = `<div class="pv-det"><div class="pv-dt"><span><small>${ddmm(s.de)} a ${ddmm(s.ate)}</small><b class="${cor(s.menor.saldo)}">${brl(s.menor.saldo)}</b><small>no dia ${ddmm(s.menor.data)}</small></span>${movimentos ? `<button type="button" class="btn mini" data-dia="${s.menor.data}">ver o dia</button>` : ''}</div>${ls.map((l) => `<div class="pv-m"><span>${esc(l.descricao || TIPOS[l.tipo].nome)}</span><b class="${TIPOS[l.tipo].sinal > 0 ? 'pos' : ''}">${TIPOS[l.tipo].sinal > 0 ? '+' : '−'}${brl(l.valor)}</b></div>`).join('')}</div>`; }
  return det;
}
(() => {
  let g = null;
  const mostrar = (pv, i) => { const p = PREV.get(pv.dataset.pv); if (!p || p.on === i) return; p.on = i; pv.querySelectorAll('.pv-c').forEach((c, j) => c.classList.toggle('on', j === i)); pv.querySelector('.pv-d').innerHTML = detalhePv(pv.dataset.pv); } // as barras ficam: trocar o que está sob o dedo interrompe o gesto;
  const qual = (pv, x) => { const cs = [...pv.querySelectorAll('.pv-c')]; const r0 = cs[0].getBoundingClientRect(); const r1 = cs[cs.length - 1].getBoundingClientRect(); return Math.max(0, Math.min(cs.length - 1, Math.floor(((x - r0.left) / (r1.right - r0.left)) * cs.length))); };
  document.addEventListener('pointerdown', (e) => { const c = e.target.closest?.('.pv-cols'); if (c) g = { id: e.pointerId, pv: c.closest('.pv'), x: e.clientX, andou: false }; });
  document.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; if (!g.andou && Math.abs(e.clientX - g.x) < 8) return; g.andou = true; mostrar(g.pv, qual(g.pv, e.clientX)); });
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { if (g?.andou) { const f = Date.now(); g = { fim: f }; setTimeout(() => { if (g?.fim === f) g = null; }, 60); } else g = null; });
  document.addEventListener('click', (e) => { const b = e.target.closest?.('.pv-c'); if (!b || g?.fim) return; e.preventDefault(); const pv = b.closest('.pv'); const i = +b.dataset.i; mostrar(pv, PREV.get(pv.dataset.pv).on === i ? null : i); });
})();
