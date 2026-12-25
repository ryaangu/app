// Gestos do toque em todos os módulos: puxar a janela para baixo fecha, e arrastar uma linha para o lado aciona um atalho.
// Linha: cada módulo põe em window.ARRASTAR uma função (elemento tocado) => null ou { el, dir, esq }; dir e esq: [texto, cor ('pos', 'neg' ou 'neu'), ação] ou null.
// Tudo aqui é atalho: a mesma ação tem sempre um botão à vista.
(() => {
  window.ARRASTAR ||= []; let g = null;
  const CAMPO = 'input, textarea, select, [contenteditable="true"], .pop, .teclado, .leque, .rep-pega';
  /** A janela de cima, se o toque puder puxá-la. Com algo preenchido, só pelo cabeçalho: puxar sem querer não pode perder o que foi feito. */
  function janela(t) {
    const topo = typeof pilha === 'undefined' ? null : pilha[pilha.length - 1]; if (!topo || !topo.contains(t)) return null; const el = topo.querySelector('.folha, .in'); if (!el) return null;
    if (t.closest('.fcab, .fform')) return el; if (!topo.matches('.veu') || el.matches('.imp') || [...el.querySelectorAll('input:not([type=file]):not([type=checkbox]), textarea')].some((i) => i.value !== i.defaultValue || i === document.activeElement)) return null;
    for (let x = t; x && x !== topo; x = x.parentElement) if (x.scrollTop > 0) return null; return el;
  }
  const soltarLinha = (el) => { el.classList.add('dz-volta'); el.style.setProperty('--dz', '0px'); setTimeout(() => { el.classList.remove('dz', 'dz-volta', 'dz-d', 'dz-e', 'dz-pronto'); el.style.removeProperty('--dz'); delete el.dataset.dz; delete el.dataset.dzCor; }, 200); };
  document.addEventListener('touchstart', (e) => {
    if (g) cancelar(); if (e.touches.length !== 1 || e.target.closest(CAMPO)) return; const p = e.touches[0]; let linha = null; for (const f of window.ARRASTAR) if ((linha = f(e.target))) break;
    const jan = janela(e.target); if (linha || jan) g = { x: p.clientX, y: p.clientY, em: Date.now(), linha, jan, d: 0, modo: null };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!g) return; if (e.touches.length !== 1) { cancelar(); return; } const p = e.touches[0]; const dx = p.clientX - g.x; const dy = p.clientY - g.y;
    if (!g.modo) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      if (g.linha && Math.abs(dx) > Math.abs(dy) * 1.4) { g.modo = 'linha'; g.linha.el.classList.add('dz'); } else if (g.jan && dy > Math.abs(dx) * 1.2 && e.cancelable) { g.modo = 'janela'; g.jan.style.animation = 'none'; g.jan.style.transition = 'none'; } else { g = null; return; }
    }
    if (e.cancelable) e.preventDefault();
    if (g.modo === 'janela') { g.d = Math.max(0, dy); g.jan.style.transform = `translateY(${g.d}px)`; return; }
    const { el } = g.linha; const lado = dx > 0 ? g.linha.dir : g.linha.esq; g.d = lado ? dx : Math.max(-16, Math.min(16, dx * 0.4)); // sem ação deste lado: só resiste
    el.style.setProperty('--dz', `${g.d}px`); el.classList.toggle('dz-d', g.d > 0); el.classList.toggle('dz-e', g.d < 0); el.dataset.dz = lado?.[0] || ''; el.dataset.dzCor = lado?.[1] || '';
    const pronto = !!lado && Math.abs(dx) > el.offsetWidth * 0.33; if (pronto !== el.classList.contains('dz-pronto')) { el.classList.toggle('dz-pronto', pronto); if (pronto) navigator.vibrate?.(8); }
  }, { passive: false });
  const voltar = (jan) => { jan.style.transition = 'transform .2s ease'; jan.style.transform = ''; setTimeout(() => { jan.style.transition = ''; }, 220); };
  function cancelar() { const x = g; g = null; if (x?.modo === 'linha') soltarLinha(x.linha.el); else if (x?.modo === 'janela') voltar(x.jan); }
  document.addEventListener('touchend', () => {
    const x = g; g = null; if (!x?.modo) return;
    if (x.modo === 'linha') { const pronto = x.linha.el.classList.contains('dz-pronto'); const lado = x.d > 0 ? x.linha.dir : x.linha.esq; soltarLinha(x.linha.el); if (pronto) lado[2](); return; }
    const rapido = x.d > 50 && x.d / (Date.now() - x.em) > 0.6; if (!rapido && x.d < Math.min(150, x.jan.offsetHeight * 0.35)) { voltar(x.jan); return; }
    x.jan.style.transition = 'transform .16s ease-in'; x.jan.style.transform = 'translateY(100dvh)'; const topo = x.jan.parentElement; topo.style.pointerEvents = 'none'; setTimeout(() => { if (pilha[pilha.length - 1] === topo) fecharCamada(); }, 150);
  }, { passive: true });
  document.addEventListener('touchcancel', cancelar, { passive: true });
})();
