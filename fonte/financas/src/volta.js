// =====================================================================================
//  Volta: quando um botão leva para outra área, um botão no canto de baixo traz de volta para o mesmo ponto
//  (mesma rolagem, mês, cartão e filtros). Com mais de uma parada, a setinha abre o caminho feito.
//  A barra de baixo (e a lateral, no PC) começa um caminho novo.
// =====================================================================================
const Volta = (() => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const LUGAR = { saldos: ['saldos', 'saldos', '#5B8FC9'], horizonte: ['horizonte', 'grade', '#6C7FD0'], totais: ['totais', 'totais', '#D9864F'], economias: ['economias', 'porco', '#2F9F94'], lancamentos: ['lançamentos', 'lista', '#5B8FC9'], cartoes: ['cartões', 'cartao', '#8A75CC'], contas: ['contas', 'banco', '#4E86B8'], devem: ['quem me deve', 'pessoas', '#C46A9A'], repeticoes: ['repetições', 'repete', '#3E9FA6'], orcamento: ['orçamento', 'alvo', '#D9864F'], analise: ['análise', 'lampada', '#B0903A'], categorias: ['categorias', 'tag', '#C46A9A'], sync: ['dados', 'sync', '#4FA37A'], config: ['configurações', 'config', '#7D92B5'], previsoes: ['previsões', 'fluxo', '#7D92B5'], dfc: ['mês a mês', 'grade', '#7D92B5'], menu: ['menu', 'menu', '#7D92B5'], plano: ['plano', 'boia', '#CC6A63'], fechamento: ['fechamento', 'cal', '#6C7FD0'] };
  const lugar = (hash) => LUGAR[(hash.slice(1) || 'saldos').split('?')[0]] || LUGAR.saldos;
  const FICA = ['soReal', 'verSocorro', 'aGuardar', 'contas', 'colTipo', 'sel', 'rolarHoje']; // escolhas gerais: não voltam ao que eram
  const pos = new Map(); let atual = history.state?.n || 0; let hash = location.hash; let trilha = []; let raiz = false; let y = 0; let alvo = null;
  const marcar = () => { if (!history.state?.camada) history.replaceState({ n: atual }, ''); }; marcar();
  window.addEventListener('scroll', () => { if (location.hash === hash && !pilha.length) y = scrollY; }, { passive: true });
  // tocar na barra de baixo ou na lateral é começar de novo, não um desvio
  document.addEventListener('click', (e) => { const a = e.target.closest?.('.barra a, .lateral nav a'); if (!a) return; if (a.getAttribute('href') === (location.hash || '#saldos')) { e.preventDefault(); trilha = []; desenhar(); window.scrollTo(0, 0); } else { raiz = true; setTimeout(() => { raiz = false; }, 700); } }, true);
  function foto() { const ui = {}; for (const [k, v] of Object.entries(A.ui)) if (!FICA.includes(k)) ui[k] = v; return { hash, y, ui: JSON.parse(JSON.stringify(ui)) }; }
  /** Chamado a cada troca de tela. Devolve a altura da rolagem (0 em tela nova). */
  function trocou() {
    pos.set(atual, foto()); const n = history.state?.n; const volta = n !== undefined && n < atual; const antes = atual;
    if (n === undefined) { atual += 1; history.replaceState({ n: atual }, ''); for (const k of [...pos.keys()]) if (k >= atual) pos.delete(k); if (raiz) trilha = []; else trilha.push(antes); } else { atual = n; trilha = volta ? trilha.filter((k) => k < n) : [...trilha, antes]; }
    raiz = false; hash = location.hash; const p = n !== undefined && pos.get(atual); if (p) { for (const k of Object.keys(A.ui)) if (!FICA.includes(k) && !(k in p.ui)) delete A.ui[k]; Object.assign(A.ui, JSON.parse(JSON.stringify(p.ui))); }
    y = p ? p.y : 0; return y;
  }
  function desenhar() {
    let el = document.querySelector('.volta'); const t = trilha.filter((n) => pos.has(n)); document.body.classList.toggle('tem-volta', t.length > 0);
    if (!t.length) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'volta'; document.body.appendChild(el); }
    const [nome] = lugar(pos.get(t[t.length - 1]).hash);
    el.innerHTML = `${t.length > 1 ? `<button type="button" class="vt-mais" aria-label="Ver o caminho feito">${ic('cima')}</button>` : ''}<button type="button" class="vt-ir" aria-label="Voltar para ${nome}">${ic('voltar')}<span>${nome}</span></button>`;
  }
  /** Vai direto para uma parada. Confere aonde chegou: se sobrou alguma entrada no meio, continua até o número certo. */
  function ir(n, t = 0) { if (history.state?.camada && t < 25) { setTimeout(() => ir(n, t + 1), 20); return; } const d = n - atual; alvo = d < 0 ? n : null; if (d) history.go(d); }
  window.addEventListener('popstate', () => {
    if (alvo === null) return; const st = history.state; if (!st || st.n === undefined) { alvo = null; return; }
    if (st.n > alvo) { setTimeout(() => history.go(-1), 0); return; }
    alvo = null; if (st.camada && !pilha.length && !A.ui.sel) { ignorarPop++; history.back(); } // parou na entrada de uma janela já fechada: desce para a tela
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.volta button'); if (!b) return; e.stopPropagation(); const t = trilha.filter((n) => pos.has(n));
    if (b.classList.contains('vt-ir')) ir(t[t.length - 1]); else Leque.telas(b.parentElement, t.slice(-6).map((n) => [`~${n}`, ...lugar(pos.get(n).hash)]), 'Caminho');
  }, true);
  return { trocou, desenhar, ir };
})();
