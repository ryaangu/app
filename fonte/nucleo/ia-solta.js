// Arrastar qualquer coisa até a IA: ao pegar um item aparece o alvo "Perguntar à IA"; soltar ali (ou no ícone da IA, na faixa das abas) abre a conversa com o item junto. Vale no Notas, no Início e no Finanças.
// O motor de cada módulo (mover.js, ligar.js) chama mostrar, mover e soltar. item: {ref, nome}. O que vai para a IA sai de MODULO_IA.junto(ref), só quando o dono envia a pergunta.
window.IaSolta = (() => {
  let el = null; let fan = null; let item = null; let sobre = false;
  const SV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4l1.700 5.300L18 11l-5.300 1.700L11 18l-1.700-5.300L4 11l5.300-1.700z"/><path d="M18.500 16.500v4M16.500 18.500h4"/></svg>';
  /** fantasma: desenha a etiqueta que segue o dedo, para quem não tem a própria cópia do item. */
  const mostrar = (i, { fantasma } = {}) => {
    sair(); if (!i || (typeof A === 'object' && A.previa)) return false; item = i; el = document.createElement('div'); el.className = 'ia-alvo'; el.innerHTML = `${SV}<span>Perguntar à IA</span>`; document.body.appendChild(el);
    if (fantasma) { fan = document.createElement('div'); fan.className = 'ia-leva'; fan.textContent = i.nome; document.body.appendChild(fan); } return true;
  };
  /** Devolve true com o ponto em cima do alvo ou, com a moldura, acima do quadro e perto do ícone da IA. */
  const mover = (x, y) => {
    if (!el) return false; const r = el.getBoundingClientRect(); const s = (x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 10) || (y < 0 && x > innerWidth - 130);
    if (s !== sobre) { sobre = s; el.classList.toggle('on', s); document.body.classList.toggle('na-ia', s); if (s) navigator.vibrate?.(8); } if (fan) fan.style.transform = `translate(${Math.max(6, Math.min(innerWidth - fan.offsetWidth - 6, x - fan.offsetWidth / 2))}px, ${y > 90 ? y - fan.offsetHeight - 16 : y + 34}px)`; return s;
  };
  const sair = () => { el?.remove(); fan?.remove(); document.body.classList.remove('na-ia'); el = fan = item = null; sobre = false; };
  /** Soltou: devolve true se foi na IA. */
  const soltar = () => { const i = sobre && item; sair(); if (i) setTimeout(() => usar(i), 30); return !!i; };
  /** Abre a conversa com o item. No Início, que não tem conversa própria, ela abre no Notas. */
  const usar = (i) => { if (document.querySelector('.hub-ia') && typeof IaChat === 'object') { IaChat.juntar(i); return; } try { sessionStorage.setItem('hub:ia', JSON.stringify(i)); } catch { /* */ } window.irModulo(new URL('notas/#ia', location.href).href); };
  return { mostrar, mover, soltar, sair, usar, get sobre() { return sobre; } };
})();
