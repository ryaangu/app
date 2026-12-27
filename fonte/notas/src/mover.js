// =====================================================================================
//  Notas: arrastar em todos os quadros, redimensionar blocos e atalhos ao passar o mouse
//  PC: arrasta segurando o botão do mouse. Toque: pressiona, abre o menu; sem soltar, move o dedo e o menu vira arrasto. Esc desiste.
//  Tudo aqui é atalho: menu, formulários e o modo Organizar fazem o mesmo.
// =====================================================================================
/** Grava a ordem nova de ids, sem mexer no lugar dos que não estão na tela (filtro). */
function reordenar(col, ids, grupo = () => true) {
  alterar((E) => { const g = new Set(ids); let i = 0; const nova = E[col].filter(grupo).sort(porOrd).map((x) => (g.has(x.id) ? ids[i++] : x.id)); nova.forEach((id, k) => { E[col].find((x) => x.id === id).ord = k + 1; }); }, 'Ordem mudada');
}
/** Ordem e pasta dos quadros que estão na tela: [[id, pasta]]. */
function guardarPastas(xs) {
  const ids = xs.map((x) => x[0]); const mudou = xs.find(([id, p]) => (quadroDe(A.E, id).pasta || '') !== p);
  alterar((E) => { const g = new Set(ids); let i = 0; const nova = E.quadros.slice().sort(porOrd).map((q) => (g.has(q.id) ? ids[i++] : q.id)); nova.forEach((id, k) => { quadroDe(E, id).ord = k + 1; }); for (const [id, p] of xs) { const q = quadroDe(E, id); if (p) q.pasta = p; else delete q.pasta; } }, mudou ? (mudou[1] ? `Movido para ${mudou[1]}` : 'Tirado da pasta') : 'Ordem mudada');
}
const idsDe = (z, sel, f) => [...z.querySelectorAll(sel)].map(f).filter(Boolean);
/** Cada regra: elemento tocado → {el, zona (onde pode cair), item (os vizinhos), modo: 'lista' | 'linha' | 'grade', salvar(zona)} ou nada. */
const REGRAS = [
  (t, q) => { const el = !t.closest('.bl .cartao') && t.closest('.visao > .bl[data-bloco]'); return el && { el, zona: '.visao', item: '.bl[data-bloco]', modo: 'grade', salvar: (z) => reordenar('blocos', idsDe(z, '.bl[data-bloco]', (x) => x.dataset.bloco), (b) => b.q === q.id) }; },
  (t, q0) => { const el = t.closest('[data-col] > .cartao'); return el && { el, zona: '[data-col]', item: '.cartao', modo: 'lista', rolar: '.colunas', salvar: (z) => {
    const id = el.dataset.cartao; const c = z.dataset.col; let p = el.nextElementSibling; while (p && !p.dataset.cartao) p = p.nextElementSibling; const prox = p?.dataset.cartao; const q = quadroDe(A.E, z.closest('[data-q]')?.dataset.q) || q0; const t0 = A.E.itens.find((x) => x.id === id); const mudou = t0.q !== q.id || colDe(q, t0) !== c; if (mudou && colFim(q)?.id === c && !t0.ok && avisarTrava(t0)) { render(); return; }
    alterar((E) => { const x = E.itens.find((y) => y.id === id); const xs = E.itens.filter((y) => y !== x && y.q === q.id && colDe(q, y) === c).sort(porOrd); if (x.c !== c || x.q !== q.id) moverCartao(E, x, q.id, c); const i = prox ? xs.findIndex((y) => y.id === prox) : xs.length; xs.splice(i < 0 ? xs.length : i, 0, x); xs.forEach((y, k) => { y.ord = k + 1; }); }, mudou ? `Movido para ${t0.q === q.id ? '' : `${q.nome}, `}${q.cols.find((x) => x.id === c)?.nome}` : 'Ordem mudada'); } }; },
  (t, q) => { const h = !t.closest('.bl') && t.closest('.colunas > .col > h2'); return h && { el: h.parentElement, zona: '.colunas', item: '.col', modo: 'linha', rolar: '.colunas', salvar: (z) => { const ids = idsDe(z, '.col', (x) => x.dataset.col); alterar((E) => { const x = quadroDe(E, q.id); x.cols = ids.map((id) => x.cols.find((c) => c.id === id)); }, 'Coluna movida'); } }; },
  (t, q) => { const el = q?.m === 'checkins' && t.closest('.habs > .hab'); return el && { el, zona: '.habs', item: '.hab', modo: 'grade', salvar: (z) => reordenar('habitos', idsDe(z, '.hab', (x) => x.dataset.id), (h) => h.q === q.id) }; },
  (t, q) => { const el = q?.m === 'checkins' && t.closest('.cabh')?.closest('.semana'); return el && { el, zona: '.lista', item: '.semana', modo: 'grade', salvar: (z) => reordenar('habitos', idsDe(z, '.cabh', (x) => x.dataset.id), (h) => h.q === q.id) }; },
  (t, q) => { const el = q && t.closest('[data-a=exercicio]'); const x = el && A.E.exercicios.find((y) => y.id === el.dataset.id); return x && { el, zona: '.lista', item: '[data-a=exercicio]', modo: 'lista', salvar: (z) => reordenar('exercicios', idsDe(z, '[data-a=exercicio]', (y) => y.dataset.id), (y) => y.q === x.q && y.c === x.c) }; },
  (t, q) => { const el = q?.m === 'cv' && t.closest('.item')?.querySelector('[data-a=cv-abrir]')?.closest('.item'); const de = (n) => A.E.curriculo.find((y) => y.id === n.querySelector('[data-a=cv-abrir]')?.dataset.id); const r = el && de(el); return r && !['exp', 'form'].includes(r.s) && { el, zona: '.lista', item: '.item', serve: (n) => de(n)?.c === r.c, modo: 'lista', salvar: (z) => reordenar('curriculo', idsDe(z, '.item', (n) => (de(n)?.c === r.c ? de(n).id : null)), (y) => y.q === q.id && y.c === r.c) }; },
  (t, q) => { const el = q?.m === 'treino' && t.closest('.chip[data-a=div]'); return el && { el, zona: '.chips', item: '.chip[data-a=div]', modo: 'grade', salvar: (z) => { const ids = idsDe(z, '.chip[data-a=div]', (x) => x.dataset.v); alterar((E) => { const x = quadroDe(E, q.id); x.cols = ids.map((id) => x.cols.find((c) => c.id === id)); }, 'Ordem mudada'); } }; },
  // calendário: soltar em outro dia muda a data
  (t) => { const el = t.closest('.cl-xs > .cl-e[data-cartao]:not(.vira)'); return el && { el, zona: '.cl-d', destino: '.cl-xs', outra: true, item: '.cl-e', modo: 'lista', salvar: (z) => { const d = z.dataset.dia; const id = el.dataset.cartao; if (A.E.itens.find((x) => x.id === id)?.d === d) { render(); return; } alterar((E) => { E.itens.find((x) => x.id === id).d = d; }, `Data: ${diaCurto(d)}`); } }; },
  // ano: soltar em outro mês
  (t) => { const el = t.closest('.an-xs > .an-e[data-cartao]:not(.vira):not(.feito)'); return el && { el, zona: '.an-m', destino: '.an-xs', outra: true, item: '.an-e', modo: 'lista', salvar: (z) => mudarDeMes(el.dataset.cartao, z.dataset.mes) }; },
  // quadro: na grade ou na lateral, também muda de pasta
  (t) => { const el = t.closest('#raiz .grade > .qd[data-v^="q-"]'); return el && { el, zona: el.closest('.pst') ? '.pst' : '.grade', destino: '.grade', outra: !!el.closest('.pst'), item: '.qd[data-v^="q-"]', modo: 'grade', salvar: () => guardarPastas([...document.querySelectorAll('#raiz .qd[data-v^="q-"]')].map((x) => [x.dataset.v.slice(2), x.closest('[data-pasta]')?.dataset.pasta || ''])) }; },
  (t) => { const el = t.closest('.lateral a[href^="#q-"]'); return el && { el, zona: 'nav', item: 'a[href^="#q-"], .pst-w', modo: 'lista', salvar: (z) => { let p = z.querySelector('.pst-w')?.dataset.p || ''; const xs = []; const tem = !!z.querySelector('.pst-w'); for (const n of z.children) { if (n.matches('.pst-w')) p = n.dataset.p; else if (n.matches('a[href^="#q-"]')) { const id = n.getAttribute('href').slice(3); xs.push([id, tem ? p : quadroDe(A.E, id).pasta || '']); } } guardarPastas(xs); } }; },
];
const regraDe = (t) => { if (!t?.closest || pilha.length || A.sel || t.closest('.cx, .ob, .alca, .add, .d7, .atalhos, .veu, input, textarea')) return null; const q = quadroAberto(); for (const f of REGRAS) { const r = f(t, q); if (r) return r; } return null; };
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
/** Muda o DOM e desliza quem saiu do lugar. */
function deslizar(sel, fn) {
  const xs = [...document.querySelectorAll(sel)].slice(0, 120); const antes = xs.map((x) => x.getBoundingClientRect()); fn(); if (calmo.matches) return;
  xs.forEach((x, i) => { const r = x.getBoundingClientRect(); const dx = antes[i].left - r.left; const dy = antes[i].top - r.top; if (dx || dy) x.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
}
let arrasto = null;
function pegar(R, x, y) {
  const { el } = R; const r = el.getBoundingClientRect(); const fan = el.cloneNode(true); fan.classList.add('fan'); Object.assign(fan.style, { width: `${r.width}px`, height: `${r.height}px` }); fan.setAttribute('aria-hidden', 'true'); document.body.appendChild(fan); Fotos.mostrar(fan.parentElement); el.classList.add('pego'); A.pegando = true; atalhos.sumir(); navigator.vibrate?.(8);
  const rol = R.rolar && el.closest(R.rolar); rol?.classList.add('rolando'); let trocou = 0; const serve = (n) => n !== el && n !== fan && n.matches(R.item) && (!R.serve || R.serve(n)); const viz = (z) => [...z.querySelectorAll(R.item)].filter(serve);
  const g = arrasto = { x, y, zona: el.closest(R.zona), vivo: true };
  const por = (z, prox, ult) => { trocou = Date.now(); deslizar(R.zona === 'nav' ? '.lateral nav > *' : `#raiz ${R.item}`, () => { if (prox) prox.before(el); else if (ult) ult.after(el); else { const h = z.querySelector('h2'); if (h) h.after(el); else z.prepend(el); } }); g.zona = z; };
  const passo = () => {
    if (!g.vivo) return; fan.style.transform = `translate(${g.x - (x - r.left)}px, ${g.y - (y - r.top)}px)${R.modo === 'lista' ? ' rotate(1.2deg)' : ''}`;
    const topo = 110; const pe = innerHeight - (pc() ? 50 : 120); const v = g.y < topo ? g.y - topo : g.y > pe ? g.y - pe : 0; if (v && R.modo !== 'linha') scrollBy(0, v / 7);
    if (rol) { const b = rol.getBoundingClientRect(); const m = Math.min(70, b.width * 0.16); const hx = g.x < b.left + m ? g.x - b.left - m : g.x > b.right - m ? g.x - b.right + m : 0; if (hx) rol.scrollLeft += hx / 5; }
    if (Date.now() - trocou > 190) {
      const sob = document.elementsFromPoint(g.x, g.y); const z = sob.map((n) => n.closest(R.zona)).find((n) => n && (R.zona === '[data-col]' || R.outra || n === g.zona)) || (R.modo === 'grade' ? null : g.zona);
      if (z && R.outra && z !== g.zona && !sob.some((k) => k !== el && z.contains(k.closest(R.item)))) { z.classList.remove('fechada'); por(z.querySelector(R.destino), null, viz(z).at(-1)); g.zona = z; } else if (z && R.modo === 'grade') { const n = sob.map((k) => k.closest(R.item)).find((k) => k && z.contains(k)); if (n && serve(n)) { const xs = [...z.querySelectorAll(R.item)]; if (xs.includes(el) && xs.indexOf(n) > xs.indexOf(el)) por(z, n.nextElementSibling === el ? null : n.nextElementSibling, n); else por(z, n); } } else if (z) {
        const xs = viz(z); const prox = xs.find((n) => { const b = n.getBoundingClientRect(); return R.modo === 'linha' ? g.x < b.left + b.width / 2 : g.y < b.top + b.height / 2; }); const todos = [...z.querySelectorAll(R.item)].filter((n) => n === el || serve(n)); const i = todos.indexOf(el);
        if (i < 0 || todos[i + 1] !== prox) por(z, prox, xs.at(-1)); document.querySelectorAll('.col.alvo').forEach((c) => c !== z && c.classList.remove('alvo')); if (R.zona === '[data-col]') z.classList.add('alvo');
      }
    }
    requestAnimationFrame(passo);
  };
  g.soltar = (valeu) => { if (!g.vivo) return; g.vivo = false; arrasto = null; A.pegando = false; fan.remove(); el.classList.remove('pego'); rol?.classList.remove('rolando'); document.querySelectorAll('.col.alvo').forEach((c) => c.classList.remove('alvo')); if (valeu) R.salvar(g.zona); else render(); };
  passo(); return g;
}
/** Puxar o canto do bloco: muda largura e altura, uma casa por vez. Só tocar troca entre os tamanhos prontos. */
function puxarCanto(e, el) {
  const gr = el.parentElement; const b = A.E.blocos.find((x) => x.id === el.dataset.bloco); const s = getComputedStyle(gr); const n = s.gridTemplateColumns.split(' ').length; const gap = parseFloat(s.columnGap) || 10; const r = el.getBoundingClientRect(); const [w00, h0] = tamDe(b); const w0 = ehSolta(b) && n === 4 ? EM4[w00] : w00; const cw = (gr.clientWidth - gap * (n - 1)) / n; const ch = (r.height - gap * (h0 - 1)) / h0; const topo = r.top + scrollY;
  let w = Math.min(w0, n); let h = h0; let andou = false; A.pegando = true; el.classList.add('puxando'); const mostra = () => { el.dataset.tam = `${w} × ${h}`; }; mostra();
  const mover = (ev) => { if (ev.pointerId !== e.pointerId) return; if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 6) andou = true; if (!andou) return; if (ev.clientY > innerHeight - 24) scrollBy(0, 10); const lim = (v, m) => Math.max(1, Math.min(m, v)); const w2 = lim(Math.round((ev.clientX - r.left + gap) / (cw + gap)), n); const h2 = ehSolta(b) ? 1 : lim(Math.round((ev.clientY + scrollY - topo + gap) / (ch + gap)), 4); if (w2 === w && h2 === h) return; w = w2; h = h2; navigator.vibrate?.(6); deslizar('.visao > .bl:not(.puxando)', () => { el.style.setProperty('--w', w); el.style.setProperty('--w4', w); el.style.setProperty('--h', h); }); mostra(); };
  const soltar = (ev) => { if (ev.pointerId !== e.pointerId) return; for (const [k, f] of [['pointermove', mover], ['pointerup', soltar], ['pointercancel', soltar]]) window.removeEventListener(k, f); A.pegando = false; engolirClique(); if (ev.type === 'pointercancel') { render(); return; } if (!andou) { mudarTam(b.id); return; } if (ehSolta(b)) { const f = (w * 6) / n; mudarTam(b.id, `${[2, 3, 4, 6].reduce((m, x) => (Math.abs(x - f) < Math.abs(m - f) ? x : m))}x1`); return; } if (w === Math.min(w0, n)) w = w0; mudarTam(b.id, `${w}x${h}`); };
  for (const [k, f] of [['pointermove', mover], ['pointerup', soltar], ['pointercancel', soltar]]) window.addEventListener(k, f);
}
let semClique = 0; const engolirClique = () => { semClique = Date.now() + 120; };
document.addEventListener('click', (e) => { if (Date.now() < semClique) { semClique = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
document.addEventListener('pointerdown', (e) => {
  if (e.button || !e.target.closest) return; const canto = e.target.closest('.alca'); if (canto) { e.preventDefault(); puxarCanto(e, canto.closest('.bl')); return; }
  const pega = e.target.closest('[data-pega]'); if (!pega && e.pointerType !== 'mouse') return; const R = pega ? { ...REGRAS[0](pega, quadroAberto()) } : regraDe(e.target); if (!R) return; if (pega) e.preventDefault(); let g = pega ? pegar(R, e.clientX, e.clientY) : null;
  const mover = (ev) => { if (ev.pointerId !== e.pointerId) return; if (!g) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return; if (!R.el.isConnected) { fim(); return; } g = pegar(R, e.clientX, e.clientY); } g.x = ev.clientX; g.y = ev.clientY; };
  const soltar = (ev) => { if (ev.pointerId !== e.pointerId) return; fim(); if (g?.vivo) { engolirClique(); g.soltar(ev.type === 'pointerup'); } }; const fim = () => { for (const [k, f] of [['pointermove', mover], ['pointerup', soltar], ['pointercancel', soltar]]) window.removeEventListener(k, f); };
  for (const [k, f] of [['pointermove', mover], ['pointerup', soltar], ['pointercancel', soltar]]) window.addEventListener(k, f);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && arrasto) { e.stopImmediatePropagation(); arrasto.soltar(false); engolirClique(); } }, true);
// toque: o menu já abriu e o dedo não soltou; andou, vira arrasto
let dedo = null;
document.addEventListener('touchmove', (e) => {
  if (dedo) { e.preventDefault(); e.stopImmediatePropagation(); const p = e.touches[0]; dedo.x = p.clientX; dedo.y = p.clientY; return; }
  if (!seg || menuEm <= seg.em || e.touches.length !== 1) return; e.stopImmediatePropagation(); if (!e.cancelable) return; e.preventDefault(); const p = e.touches[0]; if (Math.hypot(p.clientX - seg.x, p.clientY - seg.y) < 9) return; const R = regraDe(seg.alvo); if (!R || !R.el.isConnected) return; window.fecharMenu(); dedo = pegar(R, seg.x, seg.y); dedo.x = p.clientX; dedo.y = p.clientY;
}, { passive: false, capture: true });
for (const ev of ['touchend', 'touchcancel']) document.addEventListener(ev, () => { const g = dedo; dedo = null; if (g) setTimeout(() => g.soltar(ev === 'touchend'), 0); }, true);

// ------------------------------------------------------------------ PC: atalhos no canto do cartão, da nota e do quadro ao passar o mouse
const atalhos = (() => {
  const el = document.createElement('div'); el.className = 'atalhos'; el.hidden = true; let dono = null; document.body.appendChild(el);
  const sumir = () => { el.hidden = true; dono = null; };
  document.addEventListener('mouseover', (e) => {
    if (!pc() || A.pegando || A.sel || el.contains(e.target)) return; const x = e.target.closest?.('#raiz .cartao, #raiz .nota, #raiz .qd[data-v^="q-"]'); if (x === dono) return; if (!x || pilha.length) { sumir(); return; }
    const itens = itensMenu(x); const lixo = itens?.find((i) => i?.[3] === 'perigo'); if (!itens) { sumir(); return; } dono = x; const r = x.getBoundingClientRect(); el.innerHTML = `<button type="button" data-m aria-label="Mais opções">${ic('pontos')}</button>${lixo ? `<button type="button" data-x aria-label="${esc(lixo[0])}">${ic('lixo')}</button>` : ''}`; el.hidden = false; el.style.left = `${r.right - el.offsetWidth - 5}px`; el.style.top = `${r.top + 5}px`;
    el.querySelector('[data-m]').onclick = (ev) => { const b = ev.currentTarget.getBoundingClientRect(); sumir(); menuHub(itens, b.left, b.bottom + 4); }; if (lixo) el.querySelector('[data-x]').onclick = () => { sumir(); lixo[2](); };
  });
  document.addEventListener('scroll', sumir, true); new MutationObserver(sumir).observe(document.getElementById('raiz'), { childList: true }); return { sumir };
})();
