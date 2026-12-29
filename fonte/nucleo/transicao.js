// Troca de módulo: a tela antiga fica parada até a nova ter conteúdo; aí uma sai e a outra entra, no sentido da ordem dos módulos.
(() => {
  if (window.NA_CASCA) return; const raiz = document.documentElement; const ORDEM = [__ORDEM__]; const TELA = '#raiz, #cfg';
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
// O "voltar" fica dentro do módulo. Trocar de módulo volta antes ao primeiro passo do histórico e põe o módulo novo no lugar dele:
// da primeira tela de um módulo, voltar sai do app em vez de abrir o módulo anterior.
(() => {
  const ORDEM = [__ORDEM__]; const pasta = location.href.split(/[?#]/)[0].replace(/[^/]*$/, ''); const base = ORDEM.reduce((b, m) => (b.endsWith(`/${m}/`) ? b.slice(0, -m.length - 1) : b), pasta);
  let indo = null; const chegar = () => { const u = indo; if (!u) return; try { sessionStorage.removeItem('hub:ir'); } catch { /* */ } location.replace(u); };
  // durante a troca, as telas do módulo que sai não reagem ao histórico
  window.addEventListener('popstate', (e) => { if (indo) { e.stopImmediatePropagation(); chegar(); } }); window.addEventListener('hashchange', (e) => { if (indo) e.stopImmediatePropagation(); });
  if (!window.NA_CASCA) window.irModulo = (url) => {
    if (indo) return; indo = new URL(url, location.href).href; const n = window.navigation?.currentEntry?.index || 0; const meus = window.navigation?.entries?.() || []; let k = n; while (k > 0 && meus[k - 1]?.url?.startsWith(base)) k--;
    if (k === n) { chegar(); return; }
    try { sessionStorage.setItem('hub:ir', JSON.stringify([indo, Date.now()])); } catch { /* */ } // se o primeiro passo for outra página, é ela que termina a troca
    history.go(k - n); setTimeout(chegar, 500);
  };
  const terminar = () => { try { const [u, q] = JSON.parse(sessionStorage.getItem('hub:ir') || '[]'); if (!u) return; sessionStorage.removeItem('hub:ir'); if (Date.now() - q < 4000 && u.startsWith(base)) location.replace(u); } catch { /* */ } };
  if (!window.NA_CASCA) terminar(); window.addEventListener('pageshow', (e) => { if (e.persisted) { indo = null; terminar(); } });
  window.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]'); if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || !a.href.startsWith(base)) return;
    if (a.href.split(/[?#]/)[0] !== location.href.split(/[?#]/)[0]) { e.preventDefault(); window.irModulo(a.href); }
  }, true);
  // Ctrl, Shift ou o botão do meio não abrem outra aba nem outra janela: dentro do app o clique vale como um clique comum (ou é a seleção de cada módulo, que vem antes)
  const deDentro = (e) => { const a = e.target.closest?.('a[href]'); return a && !a.target && !a.hasAttribute('download') && a.href.startsWith(base) ? a : null; };
  document.addEventListener('click', (e) => { if (e.defaultPrevented || !(e.ctrlKey || e.metaKey || e.shiftKey)) return; const a = deDentro(e); if (!a) return; e.preventDefault(); if (a.dataset.a || a.getAttribute('href') === '#') return; const u = new URL(a.href); if (u.pathname === location.pathname && u.hash) location.hash = u.hash; else window.irModulo(a.href); });
  document.addEventListener('auxclick', (e) => { if (e.button === 1 && deDentro(e)) e.preventDefault(); });
})();
