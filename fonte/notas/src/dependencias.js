// =====================================================================================
//  Notas: dependências. item.dep = [ids]: o cartão só conclui quando todos estiverem concluídos
//  A trava fica em concluir e moverCartao (dados.js), então vale para toque, arrasto, regra, vários e IA. Quem foi excluído ou arquivado não trava
// =====================================================================================
IC.cadeado = '<rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>';
const depsDe = (E, t) => (t.dep || []).map((id) => E.itens.find((x) => x.id === id)).filter(Boolean);
/** O que ainda falta concluir antes deste. */
const travas = (E, t) => (t.dep?.length ? depsDe(E, t).filter((x) => !x.ok) : []);
const liberaDe = (E, id) => E.itens.filter((x) => x.dep?.includes(id));
/** a depende de b, direta ou indiretamente? (evita dar a volta) */
function dependeDe(E, a, b, visto = new Set()) { if (visto.has(a)) return false; visto.add(a); const x = E.itens.find((y) => y.id === a); return !!x?.dep?.some((d) => d === b || dependeDe(E, d, b, visto)); }
const nomesE = (xs) => { const n = xs.slice(0, 2).map((x) => `"${x.nome}"`); const m = xs.length - n.length; return m ? `${n.join(', ')} e mais ${m}` : n.join(' e '); };
/** Está travado? Então avisa o que falta e devolve true. */
function avisarTrava(t) { const xs = travas(A.E, t); if (!xs.length) return false; toast(`Antes, conclua ${nomesE(xs)}`, null, '', () => { const abre = () => AC.abrir({ id: xs[0].id }); if (pilha.length) { fecharCamada(); setTimeout(abre, 80); } else abre(); }); return true; }
/** "Concluído" conta o que ficou livre. */
const msgConcluiu = (t) => { const xs = liberaDe(A.E, t.id).filter((x) => !x.ok && travas(A.E, x).every((y) => y.id === t.id)); return xs.length ? `Concluído. Liberou ${nomesE(xs)}` : 'Concluído'; };
const seloDep = (t) => { const n = t.ok ? 0 : travas(A.E, t).length; return n ? `<span class="lgs trv">${ic('cadeado')} espera ${n}</span>` : ''; };
/** Escolher um cartão: os do mesmo quadro vêm primeiro. Devolve o id ou null. */
function escolherCartao(titulo, { fora = () => false, q = null } = {}) {
  return new Promise((ok) => { let r = null; const el = abrirCamada('<input class="inp" data-b placeholder="Buscar" aria-label="Buscar" autocomplete="off"><div class="lg-r"></div>', { titulo, aoFechar: () => setTimeout(() => ok(r), 0) }); const c = el.querySelector('.fcorpo'); let b = '';
    const pinta = () => { const xs = A.E.itens.filter((t) => !t.ok && !fora(t) && (!b || norm(t.nome).includes(norm(b)))).sort((x, y) => (y.q === q) - (x.q === q) || porOrd(x, y)); const g = (n, ys) => (ys.length ? `<div class="gr"><span class="rot">${n}</span><div class="lg-l">${ys.slice(0, 40).map((t) => `<button type="button" class="item sozinho" data-id="${esc(t.id)}"><span class="bol">${ic(t.ic || 'nota')}</span><span class="tx"><b>${esc(t.nome)}</b><small>${esc(quadroDe(A.E, t.q)?.nome || 'Nota solta')}</small></span></button>`).join('')}</div></div>` : ''); const meu = q ? xs.filter((t) => t.q === q) : []; c.querySelector('.lg-r').innerHTML = g('Neste quadro', meu) + g(meu.length ? 'Outros' : 'Cartões abertos', xs.filter((t) => !meu.includes(t))) || '<p class="txt">Nenhum cartão aberto.</p>'; };
    pinta(); c.addEventListener('input', (e) => { b = e.target.value; pinta(); }); c.addEventListener('click', (e) => { const x = e.target.closest('[data-id]'); if (x) { r = x.dataset.id; fecharCamada(); } }); });
}
const campoDeps = (ed) => { const xs = depsDe(A.E, ed); const ls = liberaDe(A.E, ed.id).filter((x) => !x.ok); const linha = (t, i) => `<div class="li-ed lg${t.ok ? ' feito' : ''}"><button type="button" class="lg-b" data-f="dpAbre" data-v="${esc(t.id)}">${ic(t.ok ? 'ok' : 'cadeado')}<span>${esc(t.nome)}</span></button>${i ? `<button type="button" class="ib" data-f="dpTira" data-v="${esc(t.id)}" aria-label="Não depende mais de ${esc(t.nome)}">${ic('fechar')}</button>` : ''}</div>`;
  return `<div class="gr" role="group" aria-label="Dependências"><span class="rot">Só conclui depois de</span>${xs.map((t) => linha(t, 1)).join('')}<button type="button" class="link" data-f="dpMais">${ic('cadeado')} Escolher um cartão</button>${ls.length ? `<span class="rot">Libera</span>${ls.map((t) => linha(t, 0)).join('')}` : ''}</div>`; };
const mudarDeps = (ed, f) => ({
  dpTira: (id) => { ed.dep = ed.dep.filter((x) => x !== id); }, dpAbre: (id) => { fecharCamada(); setTimeout(() => AC.abrir({ id }), 80); return false; },
  dpMais: () => { escolherCartao('Só conclui depois de', { q: ed.q, fora: (t) => t.id === ed.id || ed.dep.includes(t.id) || dependeDe(A.E, t.id, ed.id) }).then((id) => { if (id) { f().ler(); ed.dep.push(id); f().desenhar(); } }); return false; },
});
