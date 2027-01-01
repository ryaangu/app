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
/** O Finanças nasceu com rótulos em minúsculas; no sóbrio eles seguem o resto do Hub. Só rótulo do app: nome dado pelo dono (cartão, conta, porquinho, categoria, pessoa) fica como ele escreveu. */
const Maius = {
  SEL: '.btn, .link-p, .chip, .ini-at small, .ini-t, .ini-2 small, .ini-2 span, .ini-n, .barra a span, .lq > small, .lq span, .lq-op b, .lq-fecha span, .lq-deck b, .calc .tx > b, .lista a.item .tx > b, .item.lc-mais, .ct-ls span, .ct-topo span, .f-tipo span, .fcab h2, .fform h2, .topo h1, .sec, .mhub span, .vs-l, .volta span, .pr-m button, .opc b, .ct-c.tudo b, .ct-det span, .ad-t b, .fase span, .nr-q, .barra-h span, .lc-bt, .lc-bt span, .lc-chip, .lc-res span, .dias-cab button, .dias-cab span, .prev-fixo span, .fq-n small, .vs-bt span, .pl-topo small, .pl-topo span, .pv-r span, .tx > small, .pil > span, .f-parc span, .rp .rot, .rp .gr-nome b, .rp .gr-nome small',
  nomes() { const E = A?.E; if (!E) return new Set(); if (Maius.de !== E.lancamentos || Maius.n !== E.lancamentos.length) { Maius.de = E.lancamentos; Maius.n = E.lancamentos.length; Maius.x = new Set([...E.contas, ...E.cartoes, ...E.porquinhos, ...(E.categorias || [])].flatMap((c) => [c?.nome || c, c?.nome && nomeCurtoCartao(c.id)]).concat(E.lancamentos.flatMap((l) => [l.categoria, l.reembolso, ...(l.tags || [])])).filter((v) => typeof v === 'string').map((v) => v.trim())); } return Maius.x; },
  um(e) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim() && n.parentElement.closest('svg, input, select, textarea, [data-nome]') === null ? 1 : 3) }); const n = w.nextNode(); if (!n) return; const v = n.nodeValue; const m = v.match(/^\s*(\p{Ll})/u); if (!m) return; const t = v.trim(); const xs = Maius.nomes(); Maius.tipos ||= new Set(Object.values(TIPOS).flatMap((x) => [x.nome, x.plural]).concat(Object.values(TIPO_CURTO))); if (!Maius.tipos.has(t) && !e.matches('.rot') && (xs.has(t) || xs.has(e.textContent.trim()) || xs.has(t.split(' · ')[0]))) return; n.nodeValue = v.replace(m[1], m[1].toUpperCase()); },
  passa(el) { if (el.nodeType === 3) el = el.parentElement; if (!el?.isConnected) return; const p = el.closest(Maius.SEL); if (p) Maius.um(p); el.querySelectorAll(Maius.SEL).forEach(Maius.um); },
};
new MutationObserver((ms) => { if (!sobrio()) return; for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) Maius.passa(n); }).observe(document.body, { childList: true, subtree: true });
