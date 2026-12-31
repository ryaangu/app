// =====================================================================================
//  Notas: pastas de quadros. A pasta é só um nome no quadro (quadro.pasta), como uma tag: some quando fica vazia e não muda o formato do arquivo.
//  O ícone vem do nome (mesmas regras das categorias); aberta ou fechada fica guardado em cada aparelho.
// =====================================================================================
const Pastas = {
  nomes: (E) => [...new Set(E.quadros.slice().sort(porOrd).map((q) => q.pasta).filter(Boolean))],
  fechadas: (() => { try { return new Set(JSON.parse(localStorage.getItem('notas:pastas') || '[]')); } catch { return new Set(); } })(),
  abrir(n) { if (this.fechadas.has(n)) this.fechadas.delete(n); else this.fechadas.add(n); try { localStorage.setItem('notas:pastas', JSON.stringify([...this.fechadas])); } catch { /* */ } render(); },
  /** [[nome ou '', quadros]]: as pastas na ordem do primeiro quadro delas; os sem pasta por último. */
  grupos(qs) { const ns = this.nomes(A.E); return [...ns, ''].map((n) => [n, qs.filter((q) => (q.pasta || '') === n)]).filter(([, xs]) => xs.length); },
  icone(n) { const s = sugerirIcone(n); return { ic: s && s.ic !== 'etiqueta' ? s.ic : 'pasta', icor: s?.icor || '#7D92B5' }; },
  por(ids, n, msg) { const S = new Set(ids); alterar((E) => { for (const q of E.quadros) if (S.has(q.id)) { if (n) { q.pasta = n; delete q.pai; } else delete q.pasta; } }, msg); },
  /** O mesmo nome com outra caixa ou acento usa a pasta que já existe. */
  certo(n) { const x = String(n || '').trim().replace(/\s+/g, ' ').slice(0, 30); return x && (this.nomes(A.E).find((y) => norm(y) === norm(x)) || x); },
};
/** Quadro guardado dentro de uma página (quadro.pai), como no Notion: sai da lista e fica embaixo dela. Só vale enquanto a página existe e mostra o quadro; tirou a peça, arquivou ou excluiu a página, ele volta sozinho para a lista. */
const mostra = (E, pag, id) => E.blocos.some((b) => b.q === pag && b.t === 'quadro' && b.ref === `q:${id}`);
function paiDe(E, q) { const um = (x) => { const p = x?.pai && quadroDe(E, x.pai); return p && p !== x && temBlocos(p) && mostra(E, p.id, x.id) ? p : null; }; const pai = um(q); for (let p = pai, n = 0; p; p = um(p)) if (p === q || ++n > 20) return null; return pai; }
const filhosDe = (E, id) => E.quadros.filter((q) => q.pai === id && paiDe(E, q)?.id === id).sort(porOrd);
/** Os que aparecem na lista: quem está dentro de uma página que também está na tela fica com ela. */
const soltos = (qs) => qs.filter((q) => !qs.includes(paiDe(A.E, q)));
/** Páginas onde o quadro pode ficar: nem ele, nem as que já estão dentro dele. */
const paginasPara = (E, id) => E.quadros.filter((p) => { if (!temBlocos(p)) return false; for (let x = p; x; x = paiDe(E, x)) if (x.id === id) return false; return true; }).sort(porOrd);
/** Guarda o quadro na página (pondo a peça que o mostra, se faltar) ou, sem página, devolve para a lista. A peça fica. */
function porDentro(E, id, pag) { const q = quadroDe(E, id); if (!pag) { delete q.pai; return; } q.pai = pag; delete q.pasta; if (!mostra(E, pag, id)) E.blocos.push({ id: uid('B'), q: pag, t: 'quadro', ref: `q:${id}`, modo: 'quadro', tam: '6x1', cor: 'pri', nome: '', ord: proxOrd(E.blocos.filter((b) => b.q === pag)) }); }
const campoDentro = (id, ed) => { const ps = paginasPara(A.E, id); return ps.length ? `<div class="gr" role="group" aria-label="Dentro da página"><span class="rot">Dentro da página</span><div class="chips">${[{ id: '', nome: 'Nenhuma' }, ...ps].map((p) => `<button type="button" class="chip${(ed.pai || '') === p.id ? ' on' : ''}" aria-pressed="${(ed.pai || '') === p.id}" data-f="pai" data-v="${esc(p.id)}">${esc(p.nome)}</button>`).join('')}</div></div>` : ''; };
function guardarDentro(q) {
  const ed = { pai: paiDe(A.E, q)?.id || null }; const era = ed.pai; if (!paginasPara(A.E, q.id).length) { toast('Crie antes uma página ou um vision board'); return; }
  const f = formulario('Guardar dentro de uma página', ed, () => `${campoDentro(q.id, ed)}<p class="dica">O quadro aparece inteiro na página e sai da lista de quadros. Ele continua o mesmo, com tudo o que tem.</p><div class="pe"><button type="button" class="btn pri largo" data-f="ok">Pronto</button></div>`, { mudar: { pai: (v) => { ed.pai = v || null; }, ok: () => { fecharCamada(); if (ed.pai !== era) alterar((E) => porDentro(E, q.id, ed.pai), ed.pai ? `Guardado em ${quadroDe(A.E, ed.pai).nome}` : 'De volta à lista de quadros'); return false; } } });
}
/** Tela Quadros: sem pastas, é a grade de sempre; com pastas, uma seção para cada. */
function gradeQuadros(todos, tile) {
  const qs = soltos(todos); const gs = Pastas.grupos(qs); const novo = `<div class="grade"><button class="qd novo" data-a="novo-quadro">${ic('mais')} Novo quadro</button>${A.E.quadros.length > 1 ? `<button class="qd novo" data-a="pasta-nova">${ic('pasta')} Nova pasta</button>` : ''}</div>`;
  if (!gs.some(([n]) => n)) return `<div class="grade" data-pasta="">${qs.map(tile).join('')}</div>${novo}`;
  return gs.map(([n, xs]) => { const f = Pastas.fechadas.has(n || '-'); return `<section class="pst${f ? ' fechada' : ''}" data-zona><header><button class="pst-b" data-a="pasta" data-v="${esc(n || '-')}" aria-expanded="${!f}">${n ? azulejo(Pastas.icone(n)) : `<span class="cat-ic" style="--c:#8892A3">${ic('quadros')}</span>`}<b>${esc(n || 'Sem pasta')}</b><small>${xs.length}</small>${ic('baixo')}</button>${n ? `<button class="ib" data-a="pasta-editar" data-v="${esc(n)}" aria-label="Editar a pasta ${esc(n)}">${ic('pontos')}</button>` : ''}</header><div class="grade" data-pasta="${esc(n)}">${xs.map(tile).join('')}</div></section>`; }).join('') + novo;
}
/** Lateral do PC: as pastas recolhem do mesmo jeito. */
function lateralQuadros(link1) {
  const link = (q, n = 0) => { const fs = filhosDe(A.E, q.id); const f = Pastas.fechadas.has(`q:${q.id}`); const h = n ? link1(q).replace('class="', `style="--nv:${Math.min(3, n)}" class="dentro `) : link1(q); return !fs.length ? h : h.replace(/<\/a>$/, `<button type="button" class="dn-b${f ? ' fechada' : ''}" data-recolhe="${esc(q.id)}" aria-expanded="${!f}" aria-label="${f ? 'Mostrar' : 'Esconder'} o que está dentro de ${esc(q.nome)}">${ic('baixo')}</button></a>`) + (f ? '' : fs.map((x) => link(x, n + 1)).join('')); };
  const gs = Pastas.grupos(soltos(A.E.quadros.slice().sort(porOrd))); if (!gs.some(([n]) => n)) return gs.flatMap(([, xs]) => xs.map((q) => link(q))).join('');
  return gs.map(([n, xs]) => { const f = Pastas.fechadas.has(n || '-'); return `<div class="pst-w" data-p="${esc(n)}"><button class="pst-l${f ? ' fechada' : ''}" data-a="pasta" data-v="${esc(n || '-')}" data-p="${esc(n)}" aria-expanded="${!f}"><span>${esc(n || 'Sem pasta')}</span>${f ? `<small>${xs.length}</small>` : ''}${ic('baixo')}</button>${n ? `<button class="pst-e" data-a="pasta-editar" data-v="${esc(n)}" aria-label="Editar a pasta ${esc(n)}">${ic('pontos')}</button>` : ''}</div>${f ? '' : xs.map((q) => link(q)).join('')}`; }).join('');
}
/** Campo "Pasta" nos formulários de quadro. */
const campoPasta = (ed) => { const ns = [...new Set([...Pastas.nomes(A.E), ed.pasta].filter(Boolean))]; return `<div class="gr" role="group" aria-label="Pasta"><span class="rot">Pasta</span><div class="chips">${['', ...ns].map((n) => `<button type="button" class="chip${(ed.pasta || '') === n ? ' on' : ''}" aria-pressed="${(ed.pasta || '') === n}" data-f="pasta" data-v="${esc(n)}">${esc(n || 'Nenhuma')}</button>`).join('')}${ed.novaPasta === undefined ? `<button type="button" class="chip" data-f="maisPasta">${ic('mais')} Nova pasta</button>` : `<input class="inp nova-tag" data-k="novaPasta" value="${esc(ed.novaPasta)}" placeholder="Nome da pasta" aria-label="Nome da pasta" maxlength="30" autocomplete="off">`}</div></div>`; };
const juntarPasta = (ed) => { const n = Pastas.certo(ed.novaPasta); delete ed.novaPasta; if (n) { ed.pasta = n; delete ed.pai; } };
const mudarPasta = (ed, f) => ({ pasta: (v) => { delete ed.novaPasta; ed.pasta = v || null; if (v) delete ed.pai; }, pai: (v) => { delete ed.novaPasta; if (v) { ed.pai = v; ed.pasta = null; } else delete ed.pai; }, maisPasta: () => { ed.novaPasta = ''; setTimeout(() => f().corpo.querySelector('[data-k=novaPasta]')?.focus(), 0); } });
/** Criar ou editar uma pasta: nome e quais quadros ficam nela. Uma pasta existe enquanto tiver algum quadro. */
function editarPasta(nome) {
  const dentro = (q) => !!nome && q.pasta === nome; const ed = { nome: nome || '', ids: A.E.quadros.filter(dentro).map((q) => q.id) };
  const salvar = () => {
    f.ler(); const n = nome && norm(nome) === norm(ed.nome) ? ed.nome.trim() : Pastas.certo(ed.nome); if (!n) { toast('Dê um nome à pasta'); return; } if (!ed.ids.length) { toast('Escolha pelo menos um quadro'); return; }
    fecharCamada(); if (nome && n !== nome && Pastas.fechadas.delete(nome)) Pastas.fechadas.add(n); alterar((E) => { for (const q of E.quadros) { if (ed.ids.includes(q.id)) { q.pasta = n; delete q.pai; } else if (dentro(q)) delete q.pasta; } }, nome ? 'Pasta atualizada' : 'Pasta criada');
  };
  const f = formulario(nome ? 'Editar pasta' : 'Nova pasta', ed, () => `${campo('Nome', 'nome', ed.nome, 'placeholder="Pessoal, trabalho, viagem" maxlength="30"')}<div class="gr"><span class="rot">Quadros</span><div class="lg-l">${A.E.quadros.slice().sort(porOrd).map((q) => { const on = ed.ids.includes(q.id); return `<button type="button" class="item sozinho" data-f="poe" data-v="${esc(q.id)}" aria-pressed="${on}"><span class="cx${on ? ' on' : ''}"><i>${ic('ok')}</i></span><span class="tx"><b>${esc(q.nome)}</b>${q.pasta && !dentro(q) ? `<small>em ${esc(q.pasta)}</small>` : ''}</span></button>`; }).join('')}</div></div>
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">${nome ? 'Salvar' : 'Criar pasta'}</button>${nome ? `<button type="button" class="link neg" data-f="desfaz">${ic('fechar')} Desfazer a pasta</button><p class="dica">Os quadros continuam, sem pasta.</p><button type="button" class="link" data-f="arq">${ic('guardar')} Arquivar a pasta e os quadros</button><button type="button" class="link neg" data-f="exc">${ic('lixo')} Excluir a pasta e os quadros</button>` : ''}</div>`, { salvar, mudar: { ok: () => { salvar(); return false; }, poe: (id) => { ed.ids = ed.ids.includes(id) ? ed.ids.filter((x) => x !== id) : [...ed.ids, id]; }, arq: () => { fecharCamada(); setTimeout(() => arquivarQuadros(daPasta(nome), nome), 60); return false; }, exc: () => { fecharCamada(); setTimeout(() => excluirQuadros(daPasta(nome), nome), 60); return false; }, desfaz: () => { fecharCamada(); Pastas.por(A.E.quadros.filter(dentro).map((q) => q.id), null, 'Pasta desfeita'); return false; } } });
  if (!nome) focar(f.corpo, 'input');
}
/** Menu "Mover para a pasta" de um quadro. */
function moverParaPasta(q) {
  const ed = { pasta: q.pasta || null }; const f = formulario('Mover para a pasta', ed, () => `${campoPasta(ed)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Mover</button></div>`, { salvar: () => vai(), mudar: { ...mudarPasta(ed, () => f), ok: () => { vai(); return false; } } });
  const vai = () => { f.ler(); juntarPasta(ed); fecharCamada(); if ((ed.pasta || null) !== (q.pasta || null)) Pastas.por([q.id], ed.pasta, ed.pasta ? `Movido para ${ed.pasta}` : 'Tirado da pasta'); };
}
const AC_PASTA = { pasta: (d) => Pastas.abrir(d.v), 'pasta-nova': () => editarPasta(null), 'pasta-editar': (d) => editarPasta(d.v) };

// a setinha fica dentro do link da página: recolhe sem abrir. Vem antes de quem trata os links
window.addEventListener('click', (e) => { const b = e.target.closest?.('[data-recolhe]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); const id = b.dataset.recolhe; Pastas.abrir(`q:${id}`); document.querySelector(`[data-recolhe="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); }, true);
