// Só no Finanças: levar um lançamento, porquinho, categoria ou cartão para o Notas. Com a tela dividida, arrastando (no toque, segurar e andar); sem ela, "Ligar a um quadro", no menu de cada um.
// O Notas guarda só a ligação e o nome, nunca o valor. Quem mostra o que está embaixo e recebe é Receber (notas/src/frase.js); a moldura leva a posição de um quadro para o outro.
window.Ligar = (() => {
  let C = null; try { C = window.NA_CASCA ? window.parent.Casca : null; } catch { /* */ } let d = null; const nome = (xs, id) => xs.find((x) => x.id === id)?.nome;
  /** O que há embaixo do ponto que pode virar ligação: {ref, nome}. */
  const de = (t) => {
    if (typeof A !== 'object' || !A.E || !t?.closest || t.closest('input, textarea, .leque, .teclado')) return null; const p = (s) => t.closest(s); let e;
    if ((e = p('[data-editar]'))) { const l = A.E.lancamentos.find((x) => x.id === e.dataset.editar); return l && !l.cancelado ? { ref: `f:lan:${l.id}`, nome: l.descricao || l.categoria || 'Lançamento' } : null; }
    if ((e = p('[data-gasto]')) && e.dataset.gasto !== 'Sem categoria') return { ref: `f:cat:${e.dataset.gasto}`, nome: e.dataset.gasto };
    const pq = (e = p('[data-ct="pq"], [data-pqm], [data-pq]')) && (e.dataset.pqm || e.dataset.pq || e.dataset.v); if (pq && nome(A.E.porquinhos, pq)) return { ref: `f:pq:${pq}`, nome: nome(A.E.porquinhos, pq) };
    const k = (e = p('[data-ct="cartao"], .ct-det[data-cid], [data-ver-fatura]')) && (e.dataset.cid || e.dataset.verFatura?.split('|')[0] || e.dataset.v); if (k && nome(A.E.cartoes, k)) return { ref: `f:fat:${k}`, nome: `Fatura ${nome(A.E.cartoes, k)}` }; return null;
  };
  const comecar = (t) => { if (!C?.recebe(window)) return false; d = de(t); return !!d; }; const mover = (x, y) => { if (d) C.levar(window, 'mover', x, y, d); }; const soltar = (vale) => { if (!d) return; const v = d; d = null; C.levar(window, vale ? 'soltar' : 'sair', 0, 0, v); };
  const escolher = (v) => { try { sessionStorage.setItem('hub:ligar', JSON.stringify(v)); } catch { /* */ } window.irModulo(new URL('../notas/#ligar', location.href).href); };
  if (C) {
    let m = null; window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || !C.recebe(window) || !de(e.target)) return; m = { x: e.clientX, y: e.clientY, t: e.target, id: e.pointerId }; }, true);
    window.addEventListener('pointermove', (e) => { if (!m || e.pointerId !== m.id) return; if (!m.on) { if (Math.hypot(e.clientX - m.x, e.clientY - m.y) < 8) return; if (!comecar(m.t)) { m = null; return; } m.on = true; try { document.documentElement.setPointerCapture(m.id); } catch { /* */ } document.documentElement.style.cursor = 'grabbing'; } mover(e.clientX, e.clientY); }, true);
    const fim = (vale) => (e) => { if (!m || (e.pointerId !== undefined && e.pointerId !== m.id)) return; const on = m.on; m = null; if (!on) return; document.documentElement.style.cursor = ''; soltar(vale); const x = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', x, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', x, true), 80); }; window.addEventListener('pointerup', fim(true), true); window.addEventListener('pointercancel', fim(false), true); window.addEventListener('keydown', (e) => { if (e.key === 'Escape') fim(false)(e); }, true);
  }
  return { de, comecar, mover, soltar, escolher };
})();
