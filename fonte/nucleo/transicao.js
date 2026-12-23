// Troca de módulo: a tela antiga fica parada até a nova ter conteúdo; aí uma sai e a outra entra, no sentido da ordem dos módulos.
(() => {
  const raiz = document.documentElement; const ORDEM = [__ORDEM__]; const TELA = '#raiz, #casa, #cfg';
  const lugar = (u) => { try { const p = new URL(u).pathname; const i = ORDEM.findIndex((m) => p.includes(`/${m}/`)); return i + 1; } catch { return 0; } }; // 0 = Início
  const sentido = (de, para) => (de === 0 ? 'abre' : para === 0 ? 'fecha' : para > de ? 'dir' : 'esq');
  const limpar = () => { delete raiz.dataset.vt; delete raiz.dataset.sentido; document.querySelectorAll('[data-vt-icone]').forEach((x) => { x.style.viewTransitionName = ''; x.removeAttribute('data-vt-icone'); }); };
  window.addEventListener('pageswap', (e) => {
    if (!e.viewTransition) return; const para = lugar(e.activation?.entry?.url); raiz.dataset.vt = 'sai'; raiz.dataset.sentido = sentido(lugar(location.href), para);
    const x = [...document.querySelectorAll('.mod')].find((a) => lugar(a.href) === para)?.querySelector('svg'); if (x) { x.style.viewTransitionName = 'icone'; x.dataset.vtIcone = ''; } // o ícone do cartão vira o do topo
  });
  window.addEventListener('pagereveal', (e) => {
    limpar(); const vt = e.viewTransition; if (!vt) return;
    raiz.dataset.vt = 'entra'; raiz.dataset.sentido = sentido(lugar(window.navigation?.activation?.from?.url || location.href), lugar(location.href));
    const cheia = () => document.querySelector(TELA)?.childElementCount > 0;
    const pronta = new Promise((ok) => { if (cheia()) { ok(); return; } const o = new MutationObserver(() => { if (cheia()) { o.disconnect(); ok(); } }); o.observe(document, { childList: true, subtree: true }); setTimeout(() => { o.disconnect(); ok(); }, 600); });
    vt.ready.then(() => { const an = document.getAnimations().filter((a) => a.effect?.pseudoElement?.startsWith('::view-transition')); an.forEach((a) => a.pause()); pronta.then(() => requestAnimationFrame(() => an.forEach((a) => a.play()))); }).catch(() => {});
    vt.finished.then(limpar, limpar);
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted && !document.activeViewTransition) setTimeout(() => { if (raiz.dataset.vt === 'sai') limpar(); }, 0); });
})();
