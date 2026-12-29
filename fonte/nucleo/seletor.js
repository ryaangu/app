// Deck de módulos: abre ao passar o mouse; no toque e no teclado, ao acionar o botão.
(() => {
  if (window.NA_CASCA) return; try { sessionStorage.setItem('hub:abriu', '1'); } catch { /* */ } // o app já abriu: ir ao Início não redireciona
  if (!location.pathname.includes('/financas/')) { const solta = () => { try { sessionStorage.removeItem('hub:veio'); } catch { /* */ } }; solta(); window.addEventListener('pageshow', solta); } // saiu do Finanças: o voltar da ligação não vale mais
  const nav = document.querySelector('.hub'); const b = nav.querySelector('.hub-b'); const itens = [...nav.querySelectorAll('.hub-deck a')]; let t = null;
  const abrir = (sim) => { clearTimeout(t); nav.classList.toggle('aberto', sim); b.setAttribute('aria-expanded', String(sim)); };
  const aberto = () => nav.classList.contains('aberto');
  nav.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => abrir(true), 60); } });
  nav.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => abrir(false), 220); } });
  let tipo = ''; b.addEventListener('pointerdown', (e) => { tipo = e.pointerType; });
  b.addEventListener('click', (e) => { e.stopPropagation(); abrir(tipo === 'mouse' && e.detail ? true : !aberto()); tipo = ''; });
  document.addEventListener('pointerdown', (e) => { if (aberto() && !nav.contains(e.target)) abrir(false); }, true);
  nav.addEventListener('focusout', (e) => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) abrir(false); });
  nav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberto()) { e.stopPropagation(); abrir(false); b.focus(); }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); e.stopPropagation();
    const i = itens.indexOf(document.activeElement); abrir(true); itens[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + itens.length) % itens.length].focus();
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) abrir(false); });
})();
