// Movimento curto (sóbrio): ao concluir algo, a linha sai marcada e as de baixo sobem para o lugar dela. Só desenho: os dados mudam na hora, sem esperar a animação. Respeita "reduzir movimento".
const Mov = {
  parado: () => !sobrio() || matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate,
  chave: (e) => e.dataset.editar || e.dataset.cartao || e.querySelector('.tx[data-id]')?.dataset.id || (e.classList.contains('sec') ? `s:${e.textContent.replace(/[\d·]/g, '').trim()}` : ''),
  onde() { const m = new Map(); for (const e of document.querySelectorAll('#raiz :is(.item, .cartao, .sec)')) { const r = e.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 200 || !r.width) continue; const k = Mov.chave(e); if (k && !m.has(k)) m.set(k, [e, r]); } return m; },
  /** id: o que está sendo concluído (sai marcado); fn: a mudança, que redesenha a tela. */
  troca(id, fn) {
    if (Mov.parado()) return fn(); const antes = Mov.onde(); const x = antes.get(id); const fan = x && x[0].cloneNode(true); const r = fn();
    if (pilha.length) return r;
    const depois = Mov.onde();
    for (const [k, [e, n]] of depois) { const a = antes.get(k)?.[1]; if (!a) continue; const dx = a.left - n.left; const dy = a.top - n.top; if ((Math.abs(dx) < 2 && Math.abs(dy) < 2) || Math.hypot(dx, dy) > 700) continue; e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2, .7, .3, 1)' }); }
    if (fan && !depois.has(id)) { const b = x[1]; fan.classList.add('feito', 'mov-f'); fan.setAttribute('aria-hidden', 'true'); fan.inert = true; fan.querySelector('.cx')?.classList.add('on'); Object.assign(fan.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` }); document.body.appendChild(fan); const fim = () => fan.remove(); fan.animate([{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0, transform: 'translateX(14px)' }], { duration: 260, easing: 'ease-in' }).onfinish = fim; setTimeout(fim, 500); }
    return r;
  },
};
