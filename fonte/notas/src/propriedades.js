// =====================================================================================
//  Notas, estilo sóbrio: o cartão aberto em linhas (nome da propriedade e valor). Tocar abre as opções ali mesmo, uma por vez; o que está vazio fica em "Adicionar".
//  As opções são as mesmas do clássico (campoRep, campoTags…). Propriedade nova do cartão entra em `linhas` ou em `mais`
// =====================================================================================
/** Uma linha: ícone, nome, valor; aberta, mostra as opções embaixo. est: {ab: a que está aberta, agora: a que acabou de abrir}. */
const linhaProp = (est, k, i, rot, val, dentro) => `<div class="pr${est.ab === k ? ' ab' : ''}"><button type="button" class="pr-b" data-f="prop" data-v="${k}" aria-expanded="${est.ab === k}">${ic(i)}<span>${rot}</span><b class="${val ? '' : 'vz'}">${val || 'vazio'}</b></button>${est.ab === k ? `<div class="pr-d${est.agora === k ? ' abr' : ''}">${dentro()}</div>` : ''}</div>`;
/** Ajustar quadro: pasta, página em que fica e tags. */
function propsQuadro(id, ed, est) {
  const h = `<div class="prs">${linhaProp(est, 'pasta', 'pasta', 'Pasta', ed.pasta ? esc(ed.pasta) : '', () => campoPasta(ed))}${paginasPara(A.E, id).length ? linhaProp(est, 'pai', 'quadros', 'Na página', ed.pai ? esc(quadroDe(A.E, ed.pai)?.nome || '') : '', () => campoDentro(id, ed)) : ''}${linhaProp(est, 'tags', 'etiqueta', 'Tags', esc(ed.tags.join(', ')), () => campoTags(ed))}</div>`; est.agora = null; return h;
}
const Props = {
  html(ed, est, novo, qs, q, C) {
    const h = hojeISO(); const ab = est.ab; const ls = liberaDe(A.E, ed.id).filter((x) => !x.ok); const nc = novo ? 0 : comentariosDe(A.E, ed.id).length; const am = addDias(h, 1); const outra = ed.d && ed.d !== h && ed.d !== am;
    const linha = (k, i, rot, val, dentro) => linhaProp(est, k, i, rot, val, dentro);
    const datas = () => `<div class="chips" role="group" aria-label="Data">${[[null, 'Sem data'], [h, 'Hoje'], [am, 'Amanhã']].map((o) => `<button type="button" class="chip${ed.d === o[0] ? ' on' : ''}" aria-pressed="${ed.d === o[0]}" data-f="d" data-v="${o[0] || ''}">${o[1]}</button>`).join('')}<button type="button" class="chip${outra ? ' on' : ''}" data-f="dia">${outra ? `${SEMANA[diaSemana(ed.d)]}, ${ddmm(ed.d)}` : 'Escolher dia'}</button></div>`;
    const dep = depsDe(A.E, ed); const mat = q && MODELOS[q.m].mat; const col = q && q.cols.find((c) => c.id === colDe(q, ed));
    const linhas = [linha('d', 'cal', 'Data', ed.d ? `<em class="${ed.d < h ? 'neg' : ''}">${esc(diaCurto(ed.d))}</em>` : '', datas),
      ed.d && (ed.rep || ab === 'rep') ? linha('rep', 'repete', 'Repetir', ed.rep ? esc(txtRep(ed.rep)) : '', () => campoRep(ed)) : '',
      qs.length ? linha('q', 'quadros', 'Quadro', q ? esc(q.nome) : '', () => chipsDe('Quadro', [[null, 'Nenhum'], ...qs.map((x) => [x.id, x.nome])], ed.q, 'q')) : '',
      q ? linha('c', 'fluxo', mat ? 'Quadrante' : 'Coluna', esc(col?.nome || ''), () => chipsDe(mat ? 'Quadrante' : 'Coluna', q.cols.map((c) => [c.id, c.nome]), colDe(q, ed), 'c')) : '',
      ed.tags.length || ab === 'tags' ? linha('tags', 'etiqueta', 'Tags', esc(ed.tags.join(', ')), () => campoTags(ed)) : '',
      dep.length || ls.length ? linha('dep', 'cadeado', dep.length ? 'Espera' : 'Libera', esc((dep.length ? dep : ls).map((t) => t.nome).join(', ')), () => campoDeps(ed)) : '',
      ed.liga.length ? linha('liga', 'liga', 'Ligações', ed.liga.length === 1 ? esc(((r) => (r ? txtRef(r) : 'não existe mais'))(verRef(ed.liga[0]))) : plural(ed.liga.length, 'ligação', 'ligações'), () => campoLigas(ed)) : '', ((xs) => (xs.length ? linha('cit', 'liga', 'Citado em', xs.length === 1 ? esc(xs[0].nome) : plural(xs.length, 'lugar', 'lugares'), () => campoCitado(xs)) : ''))(novo ? [] : citadoEm(A.E, `i:${ed.id}`))].join('');
    const lista = ed.lista.length ? `<div class="gr"><span class="rot">Lista · ${ed.lista.filter((x) => x.ok).length} de ${ed.lista.length}</span>${ed.lista.map((x, i) => `<div class="li-ed"><button type="button" class="cx${x.ok ? ' on' : ''}" data-f="marca" data-v="${i}" aria-pressed="${!!x.ok}" aria-label="Marcar item"><i>${ic('ok')}</i></button><input class="inp" data-k="lista.${i}.t" data-li="${i}" value="${esc(x.t)}" aria-label="Item da lista" autocomplete="off"><button type="button" class="ib" data-f="tira" data-v="${i}" aria-label="Remover item">${ic('fechar')}</button></div>`).join('')}<button type="button" class="link" data-f="item">${ic('mais')} Adicionar item</button></div>` : '';
    const com = C && (nc || est.com); const mais = [!ed.lista.length && ['item', 'lista', 'Lista'], C && !com && ['coment', 'idioma', 'Comentário'], !ed.tags.length && ab !== 'tags' && ['prop', 'etiqueta', 'Tag', 'tags'], ed.d && !ed.rep && ab !== 'rep' && ['prop', 'repete', 'Repetir', 'rep'], !ed.liga.length && ['lgMais', 'liga', 'Ligação'], !dep.length && !ls.length && ['dpMais', 'cadeado', 'Espera outro'], !ed.capa && ['capa', 'foto', 'Capa'], !ed.anexos.length && ['anexa', 'clipe', 'PDF']].filter(Boolean);
    est.agora = null; return `<div class="prs">${linhas}</div>${campoRico('txt', ed.txt, 'Anotação')}${campoAnexos(ed)}${lista}${com ? C.html() : ''}${mais.length ? `<div class="pr-m" role="group" aria-label="Adicionar ao cartão">${mais.map(([f, i, n, v]) => `<button type="button" data-f="${f}"${v ? ` data-v="${v}"` : ''}>${ic(i)} ${n}</button>`).join('')}</div>` : ''}`;
  },
  /** Escolha única fecha a linha; tags, ligações e dias da semana continuam abertos. */
  mudar(m, est, f) {
    const fecha = (k) => { const era = m[k]; return (v, b) => { const r = era(v, b); if (r !== false) est.ab = null; return r; }; };
    return { ...m, d: fecha('d'), q: fecha('q'), c: fecha('c'), rep: (v, b) => { m.rep(v, b); est.ab = v === 'sem' ? 'rep' : null; },
      prop: (k) => { est.ab = est.ab === k ? null : k; est.agora = est.ab; }, coment: () => { est.com = true; setTimeout(() => f().corpo.querySelector('[data-cmt]')?.focus(), 0); } };
  },
};
/** Celular, sóbrio: com três ou mais botões no cabeçalho do quadro, o nome ficaria cortado; eles vão para um menu. Os que mostram algo (comentários, seleção ligada) continuam à vista. */
const maisTopo = (bs) => (sobrio() && !pc() && bs.split('class="ib').length > 3 ? `<button class="ib mm-b" data-a="mais-quadro" aria-label="Mais opções" aria-haspopup="menu">${ic('pontos')}</button>` : '');
function menuTopo() {
  const b = document.querySelector('.topo .mm-b'); if (!b) return; const r = b.getBoundingClientRect();
  const xs = [...b.parentElement.querySelectorAll('.ib:not(.seta, .mm-b)')].filter((x) => getComputedStyle(x).display === 'none');
  menuHub(xs.map((x) => [x.getAttribute('aria-label'), x.querySelector('svg').innerHTML, () => document.querySelector(`.topo .ib[data-a="${x.dataset.a}"]`)?.click()]), r.right, r.bottom + 4);
}
