// Dentro da moldura (casca/casca.js), cada módulo roda num quadro que fica vivo quando sai da frente. Este arquivo, no <head>, faz o módulo se comportar como se fosse a página inteira:
//  1. histórico próprio: os passos do módulo ficam aqui e não se misturam com os dos outros quadros. A moldura guarda só a conta deles, e o "voltar" do aparelho chega ao quadro em uso
//  2. fora da frente, document.hidden é verdadeiro; ao voltar, vem o visibilitychange de sempre e o evento hub:mostrou
//  3. window.irModulo, recarregar, sairPara (troca a página) e entrarEm (login) falam com a moldura; sem ela, com a própria página
(() => {
  let C = null; try { C = (window.parent !== window && window.parent.Casca) || null; } catch { /* outra origem */ } const topo = C ? window.parent : window; window.NA_CASCA = !!C;
  window.recarregar = () => topo.location.reload(); window.sairPara = (u) => topo.location.replace(u); window.entrarEm = (u) => topo.location.assign(u); if (!C) return;
  document.documentElement.classList.add('na-casca'); const eu = C.registrar(window); let vis = eu.vis;
  const oc = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden').get; Object.defineProperty(document, 'hidden', { configurable: true, get: () => !vis || oc.call(document) }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (document.hidden ? 'hidden' : 'visible') });
  // ---- histórico
  const H = window.history; const rs = H.replaceState.bind(H); const nav = window.navigation; const abs = (u) => new URL(u ?? location.href, location.href).href; const copia = (s) => (s === undefined ? null : structuredClone(s));
  let xs = [{ s: H.state, u: location.href }]; let i = 0; let meu = false; const troca = (s, u) => { meu = true; try { rs(s, '', u); } finally { meu = false; } };
  const empurra = (s, u) => { xs.length = i + 1; xs.push({ s, u }); i++; eu.andou(1); };
  // "voltar": fecha primeiro o que estiver aberto por cima (menu, lista, teclado, janela); só depois muda de tela. Sem nada disso, devolve falso e a moldura deixa sair do app
  const ABERTO = '.mhub, .pop, .veu, .tela, .leque, .teclado, .lc-barra, .sel-barra'; const aberto = () => !!document.querySelector(ABERTO); const podeVoltar = () => i > 0 || aberto();
  const recuar = () => { if (window.fecharSolto?.()) return true; const j = i; if (vai(-1)) { eu.andou(i - j); return true; } if (document.querySelector('.veu, .tela, .leque') && typeof fecharCamada === 'function') { fecharCamada(true); return true; } return false; };
  const avisa = (de) => { window.dispatchEvent(new PopStateEvent('popstate', { state: H.state })); if (de.split('#')[1] !== location.href.split('#')[1]) setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: de, newURL: location.href })), 0); };
  const vai = (n) => { const j = Math.max(0, Math.min(xs.length - 1, i + n)); if (j === i) return false; const de = location.href; i = j; troca(xs[i].s, xs[i].u); avisa(de); return true; };
  H.pushState = (s, t, u) => { const c = copia(s); const d = abs(u); troca(c, d); empurra(c, d); }; H.replaceState = (s, t, u) => { const c = copia(s); const d = abs(u); troca(c, d); xs[i] = { s: c, u: d }; };
  H.go = (n) => { if (!n) { location.reload(); return; } setTimeout(() => { const a = i; if (vai(n)) eu.andou(i - a); }, 0); }; H.back = () => H.go(-1); H.forward = () => H.go(1);
  // location.hash = … e links com #: viram um passo daqui, com os mesmos eventos na mesma ordem
  nav.addEventListener('navigate', (e) => {
    if (meu || !e.hashChange) return; const u = e.destination.url;
    if (e.navigationType === 'replace') { xs[i] = { s: null, u }; return; } if (e.navigationType !== 'push' || !e.cancelable) return;
    e.preventDefault(); const de = location.href; troca(null, u); empurra(null, u); avisa(de);
  });
  Object.defineProperty(window, 'navigation', { configurable: true, value: { get currentEntry() { return { index: i, url: location.href }; }, entries: () => xs.map((x, k) => ({ index: k, url: x.u })), activation: null, addEventListener: () => {} } });
  // ---- conversa com a moldura
  window.irModulo = (u) => C.ir(abs(u), window); window.encostar = (fase, x, y, u, livre) => C.encostar(window, fase, x, y, u, livre);
  window.__quadro = {
    mostrar(sim) { if (vis === sim) return; vis = sim; document.dispatchEvent(new Event('visibilitychange')); if (sim) window.dispatchEvent(new Event('hub:mostrou')); }, voltar: (n) => (n < 0 && window.fecharSolto?.() ? 'solto' : vai(n)), podeVoltar, recuar, get fundo() { return i; },
    get receber() { return window.Receber; },
    ir(u) { const h = new URL(u).hash; if (!h || window.abrirEndereco?.(h) || h === location.hash) return; location.hash = h; },
  };
  const NOME = eu.nome; const titulo = () => { if (/\/config\/$|\/app\/$/.test(location.pathname) || !document.querySelector('#raiz')) return NOME; const t = document.querySelector('#raiz .topo h1')?.textContent.trim() || document.querySelector('.lateral nav a.ativo, .lateral nav a.on')?.textContent.trim() || NOME; return t[0].toUpperCase() + t.slice(1); };
  const contar = () => { const ia = document.querySelector('.hub-ia'); eu.estado(location.href, titulo(), !!ia && !ia.hidden); }; let tm; const logo = () => { clearTimeout(tm); tm = setTimeout(contar, 50); };
  window.addEventListener('hashchange', logo); window.addEventListener('focus', () => C.foco(window)); window.addEventListener('pointerdown', () => C.foco(window), true);
  document.addEventListener('DOMContentLoaded', () => {
    let podia = null; const mudou = () => { const p = podeVoltar(); if (p !== podia) { podia = p; eu.mudou(); } }; new MutationObserver(mudou).observe(document.body, { childList: true }); window.addEventListener('popstate', () => setTimeout(mudou, 0)); window.addEventListener('hashchange', () => setTimeout(mudou, 0));
    const alto = () => eu.alto(!!document.querySelector('body > :is(.veu, .tela, .teclado, .leque)')); new MutationObserver(alto).observe(document.body, { childList: true }); const cheia = () => eu.cheia(!!document.querySelector('body > .escrita')); new MutationObserver(cheia).observe(document.body, { childList: true });
    const raiz = document.querySelector('#raiz, #cfg'); new MutationObserver(logo).observe(raiz, { childList: true }); const ia = document.querySelector('.hub-ia'); if (ia) new MutationObserver(logo).observe(ia, { attributes: true, attributeFilter: ['hidden'] }); logo();
    if (eu.y) { let n = 0; const p = setInterval(() => { scrollTo(0, eu.y); if (Math.abs(scrollY - eu.y) < 3 || ++n > 25) clearInterval(p); }, 60); }
    // o menu do botão direito (ou de segurar) de qualquer link ganha outra aba e outra janela; o botão do meio abre em outra aba
    const alvoDe = (t) => { const a = t.closest?.('a[href]'); if (a && !a.target && !a.hasAttribute('download') && a.href.startsWith(C.base) && a.getAttribute('href') !== '#') return a.href; const b = t.closest?.('[data-a="ir"][data-v]'); return b && !location.pathname.includes('/financas/') ? `${C.base}notas/#${b.dataset.v}` : null; };
    let clicado = null; const base = window.menuHub; if (base) window.menuHub = (itens, ...r) => { const u = clicado; clicado = null; return base(u ? [...itens, null, ...C.opcoes(u)] : itens, ...r); };
    window.addEventListener('contextmenu', (e) => { clicado = alvoDe(e.target); const c = clicado; setTimeout(() => { if (clicado === c) clicado = null; }, 0); }, true);
    window.addEventListener('mousedown', (e) => { if (e.button === 1 && alvoDe(e.target)) e.preventDefault(); }, true); window.addEventListener('auxclick', (e) => { if (e.button !== 1) return; const u = alvoDe(e.target); if (!u) return; e.preventDefault(); e.stopPropagation(); C.abrir(u, true); }, true);
  });
  document.addEventListener('keydown', (e) => { if (C.tecla(e)) e.preventDefault(); });
})();
