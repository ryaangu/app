// =====================================================================================
//  Mês ao alcance do polegar. Celular: "‹ mês ›" no canto de baixo, deslizar a tela troca de mês e tocar no nome
//  abre os meses com o saldo (ou o gasto) de cada um e o Horizonte. PC: tocar no nome do mês e as setas ← →.
// =====================================================================================
const Mes = (() => {
  const CHAVE = { saldos: 'mes', totais: 'totMes', orcamento: 'orcMes', dfc: 'totMes', horizonte: 'hzIni', fechamento: 'fecMes' };
  const tem = (r = rota()) => !!CHAVE[r] || r === 'lancamentos'; const passo = (r) => (r === 'horizonte' ? Math.min(3, mesesHz()) : 1);
  const ver = (r = rota()) => (r === 'lancamentos' ? filtroLanc().mes : A.ui[CHAVE[r]]);
  function rotulo(r) { const m = ver(r); return !m ? 'todos' : r === 'horizonte' ? `${MESES[+m.slice(5) - 1]} a ${mesCurto(somaMes(m, mesesHz() - 1))}` : mesCurto(m); }
  function por(m, lado = 0) {
    const r = rota(); if (r === 'lancamentos') { const f = filtroLanc(); f.mes = m; f.antes = undefined; f.limite = 0; atualizarLanc(); } else { A.ui[CHAVE[r]] = m; render(); }
    if (lado && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.getElementById(r === 'lancamentos' ? 'lc-corpo' : 'raiz').animate([{ opacity: 0.35, transform: `translateX(${lado * 22}px)` }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'ease-out' });
  }
  const mudar = (d) => { const r = rota(); const m = ver(r); por(m ? somaMes(m, d * passo(r)) : ymDe(A.hoje), d); navigator.vibrate?.(5); };
  function desenhar() {
    const r = rota(); let el = document.querySelector('.mesn'); const mostra = tem(r) && !pc(); document.body.classList.toggle('tem-mes', mostra); document.body.classList.toggle('sem-topo', !pc() && ['saldos', 'totais'].includes(r));
    if (!mostra) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'mesn'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Mês'); document.body.appendChild(el); }
    const m = ver(r); const h = ymDe(A.hoje); el.classList.toggle('larga', r === 'horizonte');
    el.innerHTML = `<button type="button" data-mn="-1" aria-label="Anterior">${ic('esq')}</button><button type="button" class="mn-n${m && m !== h && r !== 'horizonte' ? ' fora' : ''}" data-mn="0" aria-label="Escolher o mês, ${rotulo(r)}">${rotulo(r)}</button><button type="button" data-mn="1" aria-label="Próximo">${ic('dir')}</button>`;
  }
  /** Os meses lado a lado, já com o número que interessa em cada tela. */
  function escolher() {
    const r = rota(); const h = ymDe(A.hoje); const sel = ver(r); const saldo = ['saldos', 'horizonte'].includes(r);
    const prim = A.C.todos.reduce((m, l) => (l.data < m ? l.data : m), A.hoje).slice(0, 7); let de = somaMes(h, saldo ? -3 : -8); if (de < prim) de = prim; if (sel && sel < de) de = sel; let ate = somaMes(h, saldo ? 8 : 3); if (sel && sel > ate) ate = sel;
    const ms = []; for (let m = de; m <= ate; m = somaMes(m, 1)) ms.push(m); const info = new Map(ms.map((m) => [m, { v: 0, mal: false }]));
    if (saldo) for (const d of saldoDiario(A.C, `${de}-01`, fimDoMes(ate), contasSel())) { const x = info.get(ymDe(d.data)); x.v = d.saldo; if (corSaldo(d.saldo, contasSel()) === "neg") x.mal = true; } else for (const m of ms) info.get(m).v = somaV(gastosDoMes(m));
    let ano = ''; const no = r === 'horizonte' ? (m) => m >= sel && m < somaMes(sel, mesesHz()) : (m) => m === sel;
    const quadros = ms.map((m) => { const x = info.get(m); const a = m.slice(0, 4); const cab = a !== ano ? `<div class="mq-ano">${a}</div>` : ''; ano = a; return `${cab}<button type="button" class="mq${no(m) ? ' on' : ''}${x.mal ? ' mal' : ''}" data-m="${m}" aria-pressed="${no(m)}"><b>${MESES_LONGOS[+m.slice(5) - 1]}</b><span>${saldo || x.v ? curto(x.v) : '—'}</span>${m === h ? '<small>agora</small>' : ''}</button>`; }).join('');
    const outro = { saldos: ['#horizonte', 'grade', 'ver o horizonte, dia a dia'], horizonte: ['#saldos', 'saldos', 'ver um mês em Saldos'], totais: ['#dfc', 'grade', 'comparar mês a mês'], dfc: ['#totais', 'totais', 'ver um mês em Totais'] }[r];
    const el = abrirCamada(`<p class="txt mq-t">${saldo ? 'Saldo no fim de cada mês. Em vermelho, os que passam por saldo negativo.' : 'Quanto você gastou em cada mês.'}</p><div class="mq-g">${quadros}</div><div class="mq-pe">${r === 'lancamentos' ? `<button type="button" class="btn${sel ? '' : ' pri'}" data-m="">todos os meses</button>` : ''}${outro ? `<button type="button" class="btn" data-ir="${outro[0]}">${ic(outro[1])} ${outro[2]}</button>` : ''}</div>`, { titulo: r === 'horizonte' ? 'começar em' : 'mês' });
    el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { fecharCamada(); if (b.dataset.m !== sel) por(b.dataset.m); }; }); el.querySelector('.mq.on')?.scrollIntoView({ block: 'center' });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-mn]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const d = +b.dataset.mn; if (d) mudar(d); else escolher(); }, true);
  document.addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || pilha.length || popAberto || !tem() || e.target.closest?.('input, textarea, select, [contenteditable]')) return; e.preventDefault(); mudar(e.key === 'ArrowLeft' ? -1 : 1); });
  // deslizar a tela: para a esquerda, próximo mês; para a direita, anterior (fora do que já rola ou arrasta de lado)
  const FORA = '[data-editar], [data-lc="marcar"], .lc-chips, .faixa-cats, .ct-deck, .lt, .pv-cols, .tabela-wrap, .mesn, .volta, .barra, .hub, .leque, .veu, .tela, .pop, .teclado, input, textarea, select'; let g = null;
  document.addEventListener('touchstart', (e) => { const p = e.touches[0]; g = e.touches.length === 1 && !pilha.length && !A.ui.sel && tem() && !e.target.closest(FORA) ? { x: p.clientX, y: p.clientY, t: Date.now() } : null; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (!g) return; const p = e.changedTouches[0]; const dx = p.clientX - g.x; const dy = p.clientY - g.y; const rapido = Date.now() - g.t < 600; g = null; if (rapido && Math.abs(dx) > 64 && Math.abs(dy) < Math.abs(dx) * 0.5) { Gesto.menuEm = Date.now() - 400; mudar(dx < 0 ? 1 : -1); } }, { passive: true });
  document.addEventListener('touchcancel', () => { g = null; });
  return { desenhar, mudar, escolher, tem };
})();
