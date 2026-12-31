// =====================================================================================
//  Estilo sóbrio: grupos que abrem ao tocar, número com uma linha curta e "por quê", e só as ações principais à vista
//  O que fica aberto é de cada aparelho (fin:abre)
// =====================================================================================
const Abre = { xs: new Set((() => { try { return JSON.parse(localStorage.getItem('fin:abre')) || []; } catch { return []; } })()), tem: (k) => Abre.xs.has(k),
  troca(k) { if (!Abre.xs.delete(k)) Abre.xs.add(k); try { localStorage.setItem('fin:abre', JSON.stringify([...Abre.xs])); } catch { /* */ } Abre.agora = k; render(); Abre.agora = null; }, abr: (k) => (Abre.agora === k ? ' abr' : '') }; // abr: só o que acabou de abrir se anima, não cada desenho da tela
/** Grupo que começa fechado, com o número que o resume no próprio título. */
const dobra = (k, titulo, valor, corpo) => { const on = Abre.tem(k); return `<button class="dob" data-abre="${k}" aria-expanded="${on}"><span>${titulo}</span><b>${valor}</b>${ic('baixo', 'mini')}</button>${on ? `<div class="dob-c${Abre.abr(k)}">${corpo}</div>` : ''}`; };
/** Título, número, uma linha e, se houver explicação, o "por quê". */
const numero = (k, titulo, v, cls, linha, porque = '') => { const on = Abre.tem(`p:${k}`); return `<div class="sec">${titulo}</div><div class="nr"><b class="${cls}">${v}</b><span>${linha}</span>${porque ? `<button class="nr-q" data-abre="p:${k}" aria-expanded="${on}">${on ? 'fechar' : 'por quê'}</button>` : ''}</div>${porque && on ? `<p class="txt nr-p${Abre.abr(`p:${k}`)}">${porque}</p>` : ''}`; };
/** As `n` primeiras linhas; o resto, ao tocar. */
const primeiras = (k, xs, n) => { const on = Abre.tem(`l:${k}`); return xs.length <= n + 1 ? xs.join('') : `${(on ? xs : xs.slice(0, n)).join('')}<button class="item lc-mais" data-abre="l:${k}">${on ? 'mostrar menos' : `ver mais ${xs.length - n}`}</button>`; };
/** Com quatro ações ou mais, ficam duas à vista (nucleo/sobrio.css) e o resto vai para "mais". */
const acoesCurtas = (h) => (sobrio() ? h.replace(/<div class="ct-a">([\s\S]*?)<\/div>/, (t, d) => (d.split('<button').length > 4 ? `<div class="ct-a curta">${d}<button class="btn ct-mais" data-mais-acoes aria-label="Mais ações" aria-haspopup="menu">${ic('pontos')}</button></div>` : t)) : h);
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('[data-abre]'); if (a) { Abre.troca(a.dataset.abre); return; }
  const b = e.target.closest?.('[data-mais-acoes]'); if (!b) return; const r = b.getBoundingClientRect(); const xs = [...b.parentElement.querySelectorAll('.btn:not(.ct-mais)')].slice(2);
  menuHub(xs.map((x) => [x.textContent.trim(), x.querySelector('svg')?.innerHTML || '', () => x.click()]), r.right - 200, r.bottom + 6);
});
