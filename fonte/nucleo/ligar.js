// Só no Finanças: levar um lançamento, porquinho, categoria ou cartão para o Notas. Com a tela dividida, arrastando (no toque, segurar e andar); sem ela, "Ligar a um quadro", no menu de cada um.
// O Notas guarda só a ligação e o nome, nunca o valor. Quem mostra o que está embaixo e recebe é Receber (notas/src/frase.js); a moldura leva a posição de um quadro para o outro.
window.Ligar = (() => {
  let C = null; try { C = window.NA_CASCA ? window.parent.Casca : null; } catch { /* */ } let d = null; const nome = (xs, id) => xs.find((x) => x.id === id)?.nome;
  /** O que há embaixo do ponto que pode virar ligação: {ref, nome}. */
  const de = (t) => {
    if (typeof A !== 'object' || !A.E || !t?.closest || A.previa || t.closest('input, textarea, .leque, .teclado, .ia, .ia-rv')) return null; const p = (s) => t.closest(s); let e;
    if ((e = p('[data-editar]'))) { const l = A.E.lancamentos.find((x) => x.id === e.dataset.editar); return l && !l.cancelado ? { ref: `f:lan:${l.id}`, nome: l.descricao || l.categoria || 'Lançamento' } : null; }
    if ((e = p('[data-gasto]')) && e.dataset.gasto !== 'Sem categoria') return { ref: `f:cat:${e.dataset.gasto}`, nome: e.dataset.gasto };
    const pq = (e = p('[data-ct="pq"], [data-pqm], [data-pq]')) && (e.dataset.pqm || e.dataset.pq || e.dataset.v); if (pq && nome(A.E.porquinhos, pq)) return { ref: `f:pq:${pq}`, nome: nome(A.E.porquinhos, pq) };
    const k = (e = p('[data-ct="cartao"], .ct-det[data-cid], [data-ver-fatura]')) && (e.dataset.cid || e.dataset.verFatura?.split('|')[0] || e.dataset.v); if (k && nome(A.E.cartoes, k)) return { ref: `f:fat:${k}`, nome: `Fatura ${nome(A.E.cartoes, k)}` }; return null;
  };
  // dois destinos: a IA (sempre) e o Notas do outro lado (só com a tela dividida)
  let par = false; const comecar = (t) => { d = de(t); if (!d) return false; par = !!C?.recebe(window); window.IaSolta.mostrar(d, { fantasma: !par }); return true; }; const mover = (x, y) => { if (!d) return; const naIa = window.IaSolta.mover(x, y); if (par) C.levar(window, naIa ? 'sair' : 'mover', x, y, d); };
  const soltar = (vale) => { if (!d) return; const v = d; d = null; const naIa = vale ? window.IaSolta.soltar() : (window.IaSolta.sair(), false); if (par) C.levar(window, vale && !naIa ? 'soltar' : 'sair', 0, 0, v); };
  const escolher = (v) => { try { sessionStorage.setItem('hub:ligar', JSON.stringify(v)); } catch { /* */ } window.irModulo(new URL('../notas/#ligar', location.href).href); };
  {
    let m = null; window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || !de(e.target)) return; m = { x: e.clientX, y: e.clientY, t: e.target, id: e.pointerId }; }, true);
    window.addEventListener('pointermove', (e) => { if (!m || e.pointerId !== m.id) return; if (!m.on) { if (Math.hypot(e.clientX - m.x, e.clientY - m.y) < 8) return; if (!comecar(m.t)) { m = null; return; } m.on = true; try { document.documentElement.setPointerCapture(m.id); } catch { /* */ } document.documentElement.style.cursor = 'grabbing'; } mover(e.clientX, e.clientY); }, true);
    const fim = (vale) => (e) => { if (!m || (e.pointerId !== undefined && e.pointerId !== m.id)) return; const on = m.on; m = null; if (!on) return; document.documentElement.style.cursor = ''; soltar(vale); const x = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', x, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', x, true), 80); }; window.addEventListener('pointerup', fim(true), true); window.addEventListener('pointercancel', fim(false), true); window.addEventListener('keydown', (e) => { if (e.key === 'Escape') fim(false)(e); }, true);
  }
  return { de, comecar, mover, soltar, escolher };
})();
