// Encaixe: a tela fica preenchida do mesmo jeito em qualquer aparelho. Roda sozinho depois de cada desenho, antes de aparecer.
// 1) Grade: as linhas dividem os itens por igual (5 em 3 colunas = 3 + 2) e cada linha vai até a borda. 2) Mural de blocos: o vão ao lado de um bloco é preenchido por ele (só na tela; o tamanho gravado não muda).
// 3) Colunas (.duas, .cols): um grupo (título e o que vem debaixo) passa da coluna mais alta para a mais baixa; três colunas viram duas se sobrar muito vazio. Nada a fazer na tela nova: basta usar emColunas, principalELado, .lista.larga ou .grade.
(() => {
  const GRADES = '.lista.larga, .grade, .habs, .fq, .an-ms, .mods, [data-encaixe]'; const COLS = '.duas, .cols'; const FIXO = '.dias-cab, .lc-duas'; const guardado = new Map();
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).position !== 'absolute' && getComputedStyle(e).position !== 'fixed'; };
  const mexendo = () => document.querySelector('.pego, .puxando'); let obs = null; let raiz = null;
  const limparG = (g) => { if (!g._enc) return; g._enc = null; g.style.gridTemplateColumns = ''; for (const k of g.children) { k.style.gridColumn = ''; k.style.gridRow = ''; } };
  /** Quantos em cada linha: linhas quase iguais, as maiores primeiro. */
  const linhas = (k, max) => { const n = Math.ceil(k / max); const b = Math.floor(k / n); const e = k % n; return Array.from({ length: n }, (_, i) => b + (i < e ? 1 : 0)); };
  function grade(g) {
    limparG(g); const s = getComputedStyle(g); if (s.display !== 'grid') return; const ks = [...g.children].filter(vis); const max = s.gridTemplateColumns.split(' ').length; if (max < 2 || ks.length < 2) return;
    const inteiro = (k) => { const c = getComputedStyle(k); return c.gridColumnStart === '1' && c.gridColumnEnd === '-1'; }; if (ks.some((k) => { const c = getComputedStyle(k); return (c.gridColumnStart !== 'auto' || c.gridRowStart !== 'auto') && !inteiro(k); })) return;
    const partes = [[]]; for (const k of ks) { if (inteiro(k)) partes.push([]); else partes.at(-1).push(k); } const ls = partes.map((p) => (p.length ? linhas(p.length, max) : [])); const todos = ls.flat(); if (!todos.length || todos.every((x) => x === max)) return;
    const mdc = (a, b) => (b ? mdc(b, a % b) : a); const T = todos.reduce((a, b) => (a * b) / mdc(a, b), 1); if (T > 90 || T * (parseFloat(s.columnGap) || 0) > g.clientWidth * .7) return;
    g._enc = 1; g.style.gridTemplateColumns = `repeat(${T}, minmax(0, 1fr))`; partes.forEach((p, i) => { let j = 0; for (const n of ls[i]) for (let c = 0; c < n; c++) p[j++].style.gridColumn = `span ${T / n}`; });
  }
  function mural(g) {
    limparG(g); if (g.classList.contains('org') || mexendo()) return; const s = getComputedStyle(g); const ks = [...g.children].filter(vis); const cw = s.gridTemplateColumns.split(' ').map(parseFloat); const rh = s.gridTemplateRows.split(' ').map(parseFloat); if (cw.length < 2 || !ks.length) return;
    const G = g.getBoundingClientRect(); const marca = (ts, gap) => { let x = 0; return ts.map((t) => { const a = x; x += t + gap; return [a, a + t]; }); }; const C = marca(cw, parseFloat(s.columnGap) || 0); const L = marca(rh, parseFloat(s.rowGap) || 0); const perto = (M, v, k) => { let m = 0; M.forEach((x, i) => { if (Math.abs(x[k] - v) < Math.abs(M[m][k] - v)) m = i; }); return m; };
    const bs = ks.map((k) => { const r = k.getBoundingClientRect(); return { k, c0: perto(C, r.left - G.left, 0), c1: perto(C, r.right - G.left, 1), l0: perto(L, r.top - G.top, 0), l1: perto(L, r.bottom - G.top, 1) }; }); let mudou = false;
    const cruza = (a, b) => a.l0 <= b.l1 && b.l0 <= a.l1; const livre = (b, c) => !bs.some((o) => o !== b && cruza(b, o) && o.c0 <= c && o.c1 >= c);
    for (const b of [...bs].sort((x, y) => x.l0 - y.l0 || y.c1 - x.c1)) {
      let n = 0; while (b.c1 + n + 1 < C.length && livre(b, b.c1 + n + 1)) n++; if (!n) continue;
      // divide a sobra entre os vizinhos da mesma faixa, quando todos têm a mesma altura e estão encostados
      const faixa = [b]; for (;;) { const a = faixa[0]; const v = bs.find((o) => o !== a && o.c1 === a.c0 - 1 && o.l0 === b.l0 && o.l1 === b.l1); if (!v) break; faixa.unshift(v); } const larg = faixa.map((f) => f.c1 - f.c0 + 1); while (n--) larg[larg.map((x, i) => [x, -i]).reduce((m, x, i, t) => (x[0] < t[m][0] || (x[0] === t[m][0] && i > m) ? i : m), 0)]++;
      let c = faixa[0].c0; faixa.forEach((f, i) => { f.c0 = c; f.c1 = c + larg[i] - 1; c += larg[i]; }); mudou = true;
    }
    for (const b of bs) if (b.k.matches('.novo') && b.c0 === 0 && b.c1 === C.length - 1 && b.l1 - b.l0 > 1) { b.l1 = b.l0 + 1; mudou = true; } // só o "Adicionar" na linha: baixo
    if (!mudou) return; g._enc = 1; for (const b of bs) { b.k.style.gridColumn = `${b.c0 + 1} / ${b.c1 + 2}`; b.k.style.gridRow = `${b.l0 + 1} / ${b.l1 + 2}`; }
  }
  const TIT = '.sec, h2, h3, section, .cl-sec'; const nome = (g) => (g[0].textContent || '').replace(/[\d.,%·R$]+/g, '').trim().slice(0, 24) + g[0].className;
  const grupos = (c) => { const out = []; for (const k of c.children) { if (!out.length || k.matches(TIT)) out.push([k]); else out.at(-1).push(k); } return out; };
  const alto = (c) => { const t = c.getBoundingClientRect().top; let b = t; for (const k of c.children) if (vis(k)) b = Math.max(b, k.getBoundingClientRect().bottom); return b - t; };
  function por(w, cs, plano) { cs.forEach((c, i) => { for (const g of plano[i] || []) c.append(...g); }); cs.forEach((c, i) => { c.style.display = plano[i]?.length ? '' : 'none'; }); if (cs.length > 2) w.classList.toggle('tres', !!plano[2]?.length); }
  const medir = (cs) => cs.map((c) => (c.style.display === 'none' ? 0 : alto(c))); const vazio = (hs) => { const m = Math.max(...hs); return hs.filter((h) => h).reduce((a, h) => a + m - h, 0); };
  /** Leva grupos da coluna mais alta para a mais baixa enquanto a altura da tela diminuir. */
  function nivelar(w, cs, plano, ordem) {
    for (let v = 0; v < 12; v++) {
      const hs = medir(cs); const on = hs.map((_, i) => i).filter((i) => plano[i].length); const a = on.reduce((m, i) => (hs[i] > hs[m] ? i : m), on[0]); const b = on.reduce((m, i) => (hs[i] < hs[m] ? i : m), on[0]); if (hs[a] - hs[b] < 120) return; let foi = false;
      const alt = (g) => g.at(-1).getBoundingClientRect().bottom - g[0].getBoundingClientRect().top; const cand = plano[a].slice(1).map((g) => [Math.max(hs[a] - alt(g), hs[b] + alt(g)), g]).filter((x) => x[0] < hs[a] - 40).sort((x, y) => x[0] - y[0]);
      for (const [, g] of cand.slice(0, 2)) { const era = plano.map((p) => [...p]); plano[a] = plano[a].filter((x) => x !== g); plano[b] = [plano[b][0], ...[...plano[b].slice(1), g].sort((x, y) => ordem.get(x) - ordem.get(y))]; /* o primeiro de cada coluna continua em cima */ por(w, cs, plano); if (Math.max(...medir(cs)) < hs[a] - 30) { foi = true; break; } era.forEach((p, i) => { plano[i] = p; }); por(w, cs, plano); }
      if (!foi) return;
    }
  }
  function colunas(w) {
    if (w._enc || w.matches(FIXO)) return; w._enc = 1; const s = getComputedStyle(w); if (s.display !== 'grid') return; const cs = [...w.children]; if (cs.length < 2 || cs.length > 3) return;
    const orig = cs.map(grupos); const ordem = new Map(orig.flat().map((g, i) => [g, i])); const chave = `${location.pathname}${location.hash}|${cs.length}|${Math.round(w.clientWidth / 40)}|${[...ordem.keys()].map(nome).join('|')}`;
    const lembra = guardado.get(chave); if (lembra) { const gs = [...ordem.keys()]; por(w, cs, lembra.map((p) => p.map((i) => gs[i]))); return; } // mesma tela, mesmos grupos: nada pula de lugar ao tocar
    if (Math.max(...medir(cs)) - Math.min(...medir(cs)) < 120) return; let plano = orig.map((p) => [...p]); nivelar(w, cs, plano, ordem);
    if (cs.length === 3 && w.matches('.iguais, .cols')) { const hs = medir(cs); const v3 = vazio(hs) / (Math.max(...hs) * 3); if (v3 > .22) { const tres = plano.map((p) => [...p]); const [x, y, z] = plano; const op = [[[...x, ...y], z], [x, [...y, ...z]]].map((p) => p.map((c) => [...c].sort((m, n) => ordem.get(m) - ordem.get(n)))); let melhor = null; for (const o of op) { const p2 = [o[0], o[1], []]; por(w, cs, p2); nivelar(w, cs, p2, ordem); const h2 = medir(cs).slice(0, 2); const v2 = vazio(h2) / (Math.max(...h2) * 2); if (!melhor || v2 < melhor[0]) melhor = [v2, p2.map((c) => [...c]), Math.max(...h2)]; } plano = melhor[0] < v3 * .6 && melhor[2] < Math.max(innerHeight * 1.3, Math.max(...hs) * 1.6) ? melhor[1] : tres; por(w, cs, plano); } }
    if (guardado.size > 80) guardado.clear(); guardado.set(chave, plano.map((p) => p.map((g) => ordem.get(g))));
  }
  function tudo(tamanho) {
    if (!raiz) return; const m = mexendo(); if (m) { raiz.querySelectorAll('.visao').forEach(limparG); obs.takeRecords(); return; }
    try { if (tamanho) raiz.querySelectorAll(COLS).forEach((w) => { w._enc = 0; }); raiz.querySelectorAll(COLS).forEach(colunas); raiz.querySelectorAll(GRADES).forEach(grade); raiz.querySelectorAll('.visao').forEach(mural); } catch (e) { console.error(e); } obs.takeRecords();
  }
  function iniciar() {
    raiz = document.getElementById('cfg') || document.getElementById('raiz'); if (!raiz) return; obs = new MutationObserver(() => tudo()); obs.observe(raiz, { childList: true, subtree: true }); let q = 0; let larg = innerWidth; window.addEventListener('resize', () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { const l = innerWidth !== larg; larg = innerWidth; if (l) tudo(true); }); });
    document.addEventListener('pointerdown', (e) => { const g = e.target.closest?.('.alca') && e.target.closest('.visao'); if (g) limparG(g); }, true); document.addEventListener('pointerup', () => setTimeout(() => { if (!mexendo()) raiz.querySelectorAll('.visao').forEach((g) => { if (!g._enc) mural(g); }); obs.takeRecords(); }, 60), true); tudo();
  }
  window.Encaixe = { tudo, linhas }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
