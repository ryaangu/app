// =====================================================================================
//  Notas: vários quadros de uma vez (e a pasta inteira). A seleção é a mesma dos cartões (A.sel), com A.sel.q = true quando é de quadros
//  PC: Ctrl+clique escolhe um a um, Shift+clique pega o intervalo, também nos cartões. Toque e PC: botão "selecionar vários" e o menu do quadro
// =====================================================================================
const quadroDoAlvo = (t) => { const el = t.closest?.('#raiz .qd[data-v^="q-"], .lateral a[href^="#q-"]'); return el ? [(el.dataset.v || el.getAttribute('href').slice(1)).slice(2), el] : null; };
const quadrosNaTela = (el) => (el.closest('.lateral') ? [...document.querySelectorAll('.lateral a[href^="#q-"]')].map((x) => x.getAttribute('href').slice(3)) : [...document.querySelectorAll('#raiz .pst:not(.fechada) .qd[data-v^="q-"], #raiz > .grade .qd[data-v^="q-"]')].map((x) => x.dataset.v.slice(2)));
const daPasta = (n) => A.E.quadros.filter((q) => q.pasta === n).map((q) => q.id);
const Massa = {
  ancora: null,
  entrar(ids = []) { Varios.entrar(); A.sel.q = true; for (const id of ids) A.sel.add(id); this.ancora = ids.at(-1) || null; render(); },
  tocar(id, el, shift) { if (shift && this.ancora) { const xs = quadrosNaTela(el); const [a, b] = [xs.indexOf(this.ancora), xs.indexOf(id)].sort((x, y) => x - y); if (a >= 0) { for (const x of xs.slice(a, b + 1)) A.sel.add(x); render(); return; } } if (A.sel.has(id)) A.sel.delete(id); else A.sel.add(id); this.ancora = id; render(); },
  marcar() { for (const x of document.querySelectorAll('#raiz .qd[data-v^="q-"], .lateral a[href^="#q-"]')) { const on = !!A.sel?.q && A.sel.has((x.dataset.v || x.getAttribute('href').slice(1)).slice(2)); x.classList.toggle('sel', on); if (A.sel?.q) x.setAttribute('aria-pressed', on); } },
  barra() {
    const n = [...A.sel].filter((id) => quadroDe(A.E, id)).length; const b = (k, i, r, cls = '') => `<button type="button" data-s="${k}" class="${cls}" ${n ? '' : 'disabled'}>${ic(i)}<span>${r}</span></button>`;
    return `<div class="sel-t"><b>${n ? `${plural(n, 'quadro selecionado', 'quadros selecionados')}` : 'Toque nos quadros'}</b><button type="button" class="link" data-s="todos">Todos</button><button type="button" class="ib" data-s="sair" aria-label="Sair da seleção">${ic('fechar')}</button></div><div class="sel-a">${b('pasta', 'pasta', 'pasta')}${b('tag', 'etiqueta', 'tag')}${b('arquivar', 'guardar', 'arquivar')}${b('excluir', 'lixo', 'excluir', 'neg')}</div>`;
  },
  fazer(k) {
    const ids = [...A.sel].filter((id) => quadroDe(A.E, id)); const S = new Set(ids); if (k === 'sair') { Varios.sair(); return; }
    if (k === 'todos') { const xs = soltos(quadrosVisiveis()).map((q) => q.id); const tudo = xs.every((i) => A.sel.has(i)); A.sel = new Set(tudo ? [] : xs); A.sel.q = true; render(); return; } if (!ids.length) return;
    if (k === 'arquivar') { Varios.sair(); arquivarQuadros(ids); } else if (k === 'excluir') excluirQuadros(ids, null, () => Varios.sair());
    else if (k === 'pasta') { const ed = { pasta: null }; const f = formulario(`Mover ${plural(ids.length, 'quadro', 'quadros')}`, ed, () => `${campoPasta(ed)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Mover</button></div>`, { salvar: () => vai(), mudar: { ...mudarPasta(ed, () => f), ok: () => { vai(); return false; } } }); const vai = () => { f.ler(); juntarPasta(ed); fecharCamada(); setTimeout(() => { Varios.sair(); Pastas.por(ids, ed.pasta, ed.pasta ? `Movidos para ${ed.pasta}` : 'Tirados da pasta'); }, 60); }; }
    else if (k === 'tag') { const ed = { tags: [] }; const f = formulario('Pôr tag', ed, () => `${campoTags(ed)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Pôr em ${plural(ids.length, 'quadro', 'quadros')}</button></div>`, { mudar: { ...mudarTags(ed, () => f), ok: () => { juntarTag(ed); const ts = [...ed.tags]; fecharCamada(); if (ts.length) setTimeout(() => { Varios.sair(); alterar((E) => { for (const q of E.quadros) if (S.has(q.id)) q.tags = [...new Set([...(q.tags || []), ...ts])]; }, 'Tag adicionada'); }, 60); return false; } } }); }
  },
};
/** Sai do quadro aberto antes, se ele for um dos que vão sair. */
const foraDeles = (ids, fn) => { const dentro = ids.includes(quadroAberto()?.id); if (dentro) location.hash = 'quadros'; setTimeout(fn, dentro ? 60 : 0); };
const arquivarQuadros = (ids, pasta) => foraDeles(ids, () => alterar((E) => { for (const id of ids) arquivarQuadro(E, id); }, pasta ? `Pasta ${pasta} arquivada` : plural(ids.length, 'quadro arquivado', 'quadros arquivados')));
function excluirQuadros(ids, pasta, antes) {
  const S = new Set(ids); const c = A.E.itens.filter((t) => S.has(t.q)).length; const um = ids.length === 1; confirmar(pasta ? 'Excluir a pasta e os quadros' : um ? 'Excluir quadro' : `Excluir ${ids.length} quadros`, `${pasta ? `Excluir a pasta "${pasta}" com ${um ? 'o quadro dela' : `os ${ids.length} quadros dela`}` : `Excluir ${um ? `"${quadroDe(A.E, ids[0]).nome}"` : ids.map((i) => quadroDe(A.E, i).nome).slice(0, 4).join(', ') + (ids.length > 4 ? ` e mais ${ids.length - 4}` : '')}`} e tudo o que está dentro${c ? ` (${plural(c, 'cartão', 'cartões')})` : ''}?`, 'Excluir').then((sim) => { if (!sim) return; setTimeout(() => { antes?.(); foraDeles(ids, () => alterar((E) => { for (const id of ids) tirarQuadro(E, id); }, pasta ? `Pasta ${pasta} excluída` : plural(ids.length, 'quadro excluído', 'quadros excluídos'))); }, 60); });
}
// clique com Ctrl ou Shift, e cliques durante a seleção de quadros. Vem antes do navegador, que abriria outra aba ou janela
let ancoraCartao = null;
document.addEventListener('click', (e) => {
  if (pilha.length || e.button) return; const mod = e.ctrlKey || e.metaKey || e.shiftKey; const alvo = quadroDoAlvo(e.target); const pas = e.target.closest?.('.pst-b, .pst-l'); const para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (alvo && (A.sel?.q || (mod && !A.sel))) { para(); if (!A.sel) { const aberto = e.shiftKey && alvo[1].closest('.lateral') && quadroAberto()?.id; Massa.entrar(aberto ? [aberto] : []); } Massa.tocar(alvo[0], alvo[1], e.shiftKey); return; }
  if (pas && mod && (!A.sel || A.sel.q)) { const n = pas.dataset.p ?? (pas.dataset.v === '-' ? '' : pas.dataset.v); const ids = A.E.quadros.filter((q) => (q.pasta || '') === n).map((q) => q.id); para(); if (!A.sel) Massa.entrar(); const tudo = ids.every((i) => A.sel.has(i)); for (const i of ids) if (tudo) A.sel.delete(i); else A.sel.add(i); Massa.ancora = ids.at(-1); render(); return; }
  if (!mod || A.sel?.q) return; const x = e.target.closest?.('#raiz [data-cartao], #raiz .nota, #raiz .item'); const idDe = (n) => n.dataset.cartao || (n.matches('.nota') ? n.dataset.id : n.querySelector('[data-a=abrir]')?.dataset.id); const id = x && idDe(x); if (!id) return; para(); if (!A.sel) { Varios.entrar(); ancoraCartao = null; }
  if (e.shiftKey && ancoraCartao) { const xs = [...document.querySelectorAll('#raiz [data-cartao], #raiz .nota, #raiz .item')].map(idDe).filter(Boolean); const [a, b] = [xs.indexOf(ancoraCartao), xs.indexOf(id)].sort((p, q) => p - q); if (a >= 0) { for (const i of xs.slice(a, b + 1)) A.sel.add(i); render(); return; } } if (A.sel.has(id)) A.sel.delete(id); else A.sel.add(id); ancoraCartao = id; render();
}, true);
/** Itens de menu de uma pasta. */
const menuPasta = (n) => [['Selecionar os quadros', IC.varios, () => Massa.entrar(daPasta(n))], ['Editar pasta', IC.lapis, () => editarPasta(n)], ['Desfazer a pasta', IC.fechar, () => Pastas.por(daPasta(n), null, 'Pasta desfeita')], null, ['Arquivar pasta e quadros', IC.guardar, () => arquivarQuadros(daPasta(n), n)], ['Excluir pasta e quadros', IC.lixo, () => excluirQuadros(daPasta(n), n), 'perigo']];
