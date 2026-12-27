// =====================================================================================
//  Notas: arquivo (sai da tela, volta quando quiser) e modelos próprios de quadro e de cartão
//  arquivo: {id: 'AR-<id>', nome, em, junto: [[coleção, registro]]}: o que é arquivado sai das coleções, então nenhuma tela precisa saber disso. Os comentários ficam onde estão
//  modelos: {id, tipo: 'quadro' | 'cartao', nome, de (de onde saiu), junto: [[coleção, registro]]}
// =====================================================================================
const FILHOS_Q = ['itens', 'habitos', 'exercicios', 'sessoes', 'curriculo', 'blocos'];
/** O quadro com tudo o que é dele. */
function pacoteQuadro(E, id) { const hs = new Set(E.habitos.filter((h) => h.q === id).map((h) => h.id)); return [['quadros', quadroDe(E, id)], ...FILHOS_Q.flatMap((c) => E[c].filter((x) => x.q === id).map((x) => [c, x])), ...E.checks.filter((c) => hs.has(c.h)).map((x) => ['checks', x])]; }
const poeArquivo = (E, nome, junto) => { const id = `AR-${junto[0][1].id}`; E.arquivo = E.arquivo.filter((a) => a.id !== id); E.arquivo.push({ id, nome, em: hojeISO(), junto: clone(junto) }); };
function arquivarItens(E, ids) { const S = new Set(ids); for (const x of E.itens) if (S.has(x.id)) poeArquivo(E, x.nome, [['itens', x]]); E.itens = E.itens.filter((x) => !S.has(x.id)); }
function arquivarQuadro(E, id) { const q = quadroDe(E, id); poeArquivo(E, q.nome, pacoteQuadro(E, id)); tirarQuadro(E, id); }
function desarquivar(E, id) {
  const a = E.arquivo.find((x) => x.id === id); if (!a) return; for (const [c, r] of clone(a.junto)) { if (E[c].some((x) => x.id === r.id)) continue; if (c === 'itens' && r.q && !quadroDe(E, r.q)) { r.q = null; r.c = null; } if (c === 'quadros') r.ord = proxOrd(E.quadros); E[c].push(r); } E.arquivo = E.arquivo.filter((x) => x !== a);
}
const guardarCartoes = (ids) => alterar((E) => arquivarItens(E, ids), ids.length === 1 ? 'Cartão arquivado' : `${ids.length} cartões arquivados`);
const guardarQuadro = (q) => { if (quadroAberto()?.id === q.id) location.hash = 'quadros'; setTimeout(() => alterar((E) => arquivarQuadro(E, q.id), 'Quadro arquivado'), 60); };
function telaArquivo() {
  const xs = A.E.arquivo.slice().sort((a, b) => (a.em === b.em ? a.nome.localeCompare(b.nome, 'pt-BR') : a.em < b.em ? 1 : -1)); const linha = (a) => { const [c, r] = a.junto[0]; const q = c === 'quadros'; const n = a.junto.length - 1; const de = !q && r.q ? quadroDe(A.E, r.q)?.nome || A.E.arquivo.find((y) => y.junto[0][1].id === r.q)?.nome : '';
    return `<div class="item sozinho"><span class="bol">${ic(q ? iconeQuadro(r) : r.ic || 'nota')}</span><span class="tx"><b>${esc(a.nome)}</b><small>${[ddmm(a.em), q ? `${n} ${n === 1 ? 'item' : 'itens'}` : de && esc(de)].filter(Boolean).join(' · ')}</small></span><button class="btn" data-a="arq-volta" data-id="${esc(a.id)}">Restaurar</button><button class="ib" data-a="arq-apaga" data-id="${esc(a.id)}" aria-label="Excluir de vez: ${esc(a.nome)}">${ic('lixo')}</button></div>`; };
  const g = (n, ys) => (ys.length ? `<h2 class="sec">${n} · ${ys.length}</h2><div class="lista">${ys.map(linha).join('')}</div>` : ''); const eQ = (a) => a.junto[0][0] === 'quadros';
  return `<header class="topo"><button class="ib so-cel seta" data-a="voltar" aria-label="Voltar">${ic('voltar')}</button><h1>Arquivo</h1></header><div id="sinc" class="sinc"></div>${xs.length ? emColunas(g('Quadros', xs.filter(eQ)), g('Cartões', xs.filter((a) => !eQ(a)))) : vazioHtml('Nada arquivado. O que você arquivar sai das telas e fica guardado aqui.')}`;
}
const linkArquivo = () => (A.E.arquivo.length ? `<button class="btn largo mg" data-a="ir" data-v="arquivo">${ic('guardar')} Arquivo · ${A.E.arquivo.length}</button>` : '');

// ------------------------------------------------------------------ modelos
const limparItem = (t, col) => { const { d, rep, prox, rd, ok, feito, ...r } = t; return { ...r, d: null, ok: false, feito: null, ...(col === undefined ? {} : { c: col }), lista: (t.lista || []).map((l) => ({ t: l.t, ok: false })) }; };
const podeModelo = (q) => q.m !== 'cv';
function salvarModelo(tipo, id) {
  const E0 = A.E; const r = tipo === 'quadro' ? quadroDe(E0, id) : E0.itens.find((x) => x.id === id); if (!r) return; const velho = E0.modelos.find((m) => m.de === id);
  const junto = tipo === 'cartao' ? [['itens', { ...limparItem(r), dep: undefined, q: null, c: null, ...(r.rep ? { rep: r.rep } : {}) }]] : pacoteQuadro(E0, id).filter(([c]) => !['sessoes', 'checks'].includes(c)).map(([c, x]) => [c, c === 'itens' ? limparItem(x, colFim(r)?.id === x.c ? r.cols.find((k) => !k.fim)?.id || x.c : x.c) : x]);
  alterar((E) => { const m = { nome: r.nome, junto: clone(junto).map(([c, { upd, criado, ...x }]) => [c, x]) }; const v = velho && E.modelos.find((x) => x.id === velho.id); if (v) Object.assign(v, m); else E.modelos.push({ id: uid('MD'), tipo, de: id, ...m }); }, velho ? 'Modelo atualizado' : tipo === 'quadro' ? 'Modelo salvo. Ele aparece em Novo quadro' : 'Modelo salvo. Ele aparece em Novo cartão');
}
/** Cria um quadro a partir do modelo: tudo com id novo, e as ligações internas apontando para as cópias. */
function doModelo(E, m, nome, pasta) {
  const novo = new Map(m.junto.map(([c, r]) => [r.id, uid({ quadros: 'Q', itens: 'N', habitos: 'H', exercicios: 'X', blocos: 'B' }[c] || 'Z')])); const ref = (s) => String(s).split(':').map((p) => (novo.has(p) ? novo.get(p) : p)).join(':'); let id = null;
  for (const [c, r0] of clone(m.junto)) { const r = { ...r0, id: novo.get(r0.id) }; if (c === 'quadros') { if (!id) { id = r.id; r.nome = nome; } r.ord = proxOrd(E.quadros); if (pasta) r.pasta = pasta; else delete r.pasta; } else r.q = novo.get(r0.q) || r.q; if (r.liga) r.liga = r.liga.map(ref); if (r.ref) r.ref = ref(r.ref); if (novo.has(r.fonte)) r.fonte = novo.get(r.fonte); if (r.dep) { r.dep = r.dep.map((x) => novo.get(x)).filter(Boolean); if (!r.dep.length) delete r.dep; } if (r.qt) { r.qt = novo.get(r.qt) || r.qt; if (!quadroDe(E, r.qt) && ![...novo.values()].includes(r.qt)) delete r.qt; } if (r.em !== undefined) { r.d = addDias(hojeISO(), r.em); delete r.em; if (r.repf) r.rep = repDe(r.repf, r.d); delete r.repf; } if (r.prazoEm !== undefined) { r.prazo = addDias(hojeISO(), r.prazoEm); delete r.prazoEm; } if (r.hist) r.hist = r.hist.map((x) => (x.em === undefined ? x : { d: addDias(hojeISO(), x.em), v: x.v })); E[c].push(r); } return id;
}
function usarModelo(m) {
  const nq = quadrosDoModelo(m).length; const ed = { nome: nq > 1 ? quadrosDoModelo(m)[0].nome : m.nome, pasta: m.junto[0][1].pasta || null }; const vai = () => { f.ler(); juntarPasta(ed); fecharCamada(); let id; alterar((E) => { id = doModelo(E, m, ed.nome.trim() || m.nome, ed.pasta); }, nq > 1 ? `${nq} quadros criados` : 'Quadro criado do modelo', { semDesenhar: true, semRegras: true }); setTimeout(() => { location.hash = `q-${id}`; render(); }, 60); };
  const f = formulario(m.nome, ed, () => `${campo(nq > 1 ? 'Nome do primeiro quadro' : 'Nome do quadro', 'nome', ed.nome)}${nq > 1 ? `<p class="dica">Junto vão: ${quadrosDoModelo(m).slice(1).map((x) => esc(x.nome)).join(', ')}.</p>` : ''}${campoPasta(ed)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">${nq > 1 ? `Criar ${nq} quadros` : 'Criar quadro'}</button></div>`, { salvar: vai, mudar: { ...mudarPasta(ed, () => f), ok: () => { vai(); return false; } } }); setTimeout(() => f.corpo.querySelector('input')?.select(), 80);
}
const modelosDe = (tipo) => A.E.modelos.filter((m) => m.tipo === tipo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
/** Os modelos de cartão, para excluir os que não servem mais. */
function verModelos() { const ed = {}; formulario('Modelos de cartão', ed, () => { const xs = modelosDe('cartao'); return `${xs.length ? `<div class="lg-l">${xs.map((m) => `<div class="item rg"><span class="tx"><b>${esc(m.nome)}</b></span><button type="button" class="ib" data-f="apaga" data-v="${esc(m.id)}" aria-label="Excluir modelo ${esc(m.nome)}">${ic('lixo')}</button></div>`).join('')}</div>` : '<p class="txt">Nenhum modelo.</p>'}<p class="dica">Os cartões criados com eles continuam.</p>`; }, { mudar: { apaga: (v) => apagarModelo(v) } }); }
const apagarModelo = (id) => alterar((E) => { E.modelos = E.modelos.filter((m) => m.id !== id); }, 'Modelo excluído');
const AC_GUARDADOS = {
  'arq-volta': (d) => alterar((E) => desarquivar(E, d.id), 'Restaurado'), 'arq-feitos': (d) => { const q = quadroAberto(); const ids = A.E.itens.filter((t) => t.q === q.id && colDe(q, t) === d.c && t.ok).map((t) => t.id); if (ids.length) guardarCartoes(ids); }, regras: (d) => verRegras(d.id),
  'arq-apaga': async (d) => { const a = A.E.arquivo.find((x) => x.id === d.id); if (!a || !(await confirmar('Excluir de vez', `Excluir "${a.nome}"${a.junto.length > 1 ? ' e tudo o que estava nele' : ''}? Isto sai do arquivo.`, 'Excluir'))) return; setTimeout(() => alterar((E) => { const S = new Set(a.junto.map(([, r]) => r.id)); E.comentarios = E.comentarios.filter((c) => !S.has(c.de)); E.arquivo = E.arquivo.filter((x) => x.id !== a.id); }, 'Excluído do arquivo'), 60); },
};
