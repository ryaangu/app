// =====================================================================================
//  Notas: menu do botão direito (no celular, pressionar e segurar)
// =====================================================================================
function tirarQuadro(E, id) { const hs = new Set(E.habitos.filter((h) => h.q === id).map((h) => h.id)); E.checks = E.checks.filter((c) => !hs.has(c.h)); for (const c of ['itens', 'habitos', 'exercicios', 'sessoes', 'curriculo', 'blocos']) E[c] = E[c].filter((x) => x.q !== id); E.quadros = E.quadros.filter((x) => x.id !== id); }
const apagarQuadro = (id) => alterar((E) => tirarQuadro(E, id), 'Quadro excluído');
const perguntaQuadro = (q) => confirmar('Excluir quadro', `Excluir "${q.nome}" e tudo o que está nele (${contagem(q)}${q.m === 'checkins' || q.m === 'treino' ? ', com o histórico' : ''})?${filhosDe(A.E, q.id).length ? ' Os quadros guardados dentro dela voltam para a lista.' : ''}`, 'Excluir quadro');
function menuCartao(t) {
  const E = A.E; const q = quadroDe(E, t.q); const h = hojeISO(); const muda = (f, msg) => () => alterar((E2) => f(E2, E2.itens.find((x) => x.id === t.id)), msg); const onde = q && colDe(q, t);
  return [['Abrir', IC.lapis, () => AC.abrir({ id: t.id })], [t.ok ? 'Reabrir' : 'Concluir', IC.ok, () => AC.concluir({ id: t.id })], ['Comentar', IC.idioma, () => verComentarios(t.id)], ['Selecionar vários', IC.varios, () => Varios.entrar(t.id)], null,
    ...(t.d !== h ? [['Para hoje', IC.cal, muda((_, x) => { x.d = h; }, 'Data: hoje')]] : []), ...(t.d !== addDias(h, 1) ? [['Para amanhã', IC.cal, muda((_, x) => { x.d = addDias(h, 1); }, 'Data: amanhã')]] : []), ...(t.d ? [['Tirar a data', IC.fechar, muda((_, x) => { x.d = null; }, 'Sem data')]] : []), null,
    ...(q ? q.cols.filter((c) => c.id !== onde).map((c) => [`Mover para ${c.nome}`, IC.dir, () => { if (c.fim && !t.ok && avisarTrava(t)) return; muda((E2, x) => { x.ord = proxOrd(E2.itens.filter((y) => y !== x && y.q === q.id && y.c === c.id)); moverCartao(E2, x, q.id, c.id); }, `Movido para ${c.nome}`)(); }]) : []), null,
    ['Ver no mapa', IC.mapa, () => Mapa.abrir(`i:${t.id}`)], ['Depende de outro cartão', IC.cadeado, () => escolherCartao('Só conclui depois de', { q: t.q, fora: (x) => x.id === t.id || t.dep?.includes(x.id) || dependeDe(E, x.id, t.id) }).then((id) => { if (id) alterar((E2) => { const x = E2.itens.find((y) => y.id === t.id); x.dep = [...(x.dep || []), id]; }, 'Dependência criada'); })], ['Salvar como modelo', IC.copiar || IC.nota, () => salvarModelo('cartao', t.id)], ['Arquivar', IC.guardar, () => guardarCartoes([t.id])], ['Duplicar', IC.quadros, () => alterar((E2) => { const { id, upd, criado, prox, ...r } = clone(t); E2.itens.push({ ...r, id: uid('N'), nome: `${t.nome} (cópia)`, ok: false, feito: null, ord: (t.ord || 0) + 0.01, ...(q && t.c === colFim(q)?.id ? { c: q.cols.find((c) => !c.fim)?.id || t.c } : {}) }); }, 'Cartão duplicado')],
    ['Excluir', IC.lixo, () => alterar((E2) => { E2.itens = E2.itens.filter((x) => x.id !== t.id); }, 'Cartão excluído'), 'perigo']];
}
function menuHabito(h, d) {
  const v = valorDia(A.E, h, d); const tr = treinoDoDia(A.E, h, d);
  if (h.niv) return [['Marcar o nível', IC.ok, () => nivelCheck(h, d)], null, ['Ver histórico', IC.cal, () => verHabito(h.id)], ['Comentar', IC.idioma, () => verComentarios(h.id)], ['Editar hábito', IC.ajustes, () => editarHabito(h)]];
  return [...(tr ? [['Dias de treino', IC.cal, () => programarTreino(tr.q)], [tr.s ? `Abrir ${tr.nome}` : `Ver ${tr.nome}`, IC.halter, () => (tr.s ? AC.sessao({ id: tr.s.id }) : verTreinoDoDia(h))]] : []), ...(h.max && !h.un ? [['Somar uma vez', IC.mais, () => { alterar((E2) => gravarCheck(E2, h, d, v + 1), `${h.nome}: mais uma vez`); }], ...(v ? [['Tirar uma vez', IC.desfaz, () => { alterar((E2) => gravarCheck(E2, h, d, v - 1), `${h.nome}: menos uma vez`); }]] : []), ['Corrigir o número', IC.lapis, () => valorCheck(h, d)]] : !h.un || h.passo ? [[h.un ? `Somar ${num(h.passo)} ${h.un}` : v ? 'Desmarcar' : 'Marcar como feito', IC.ok, () => (h.un ? alterar((E) => gravarCheck(E, h, d, v + h.passo), `${h.nome}: ${num(v + h.passo)} ${h.un}`) : marcarCheck(h.id, d))]] : []), ...(h.un ? [['Informar quantidade', IC.lapis, () => valorCheck(h, d)]] : []),
    ...(h.un && v ? [['Zerar o dia', IC.fechar, () => alterar((E) => gravarCheck(E, h, d, 0), `${h.nome}: zerado`)]] : []), null, ['Ver histórico', IC.cal, () => verHabito(h.id)], ['Comentar', IC.idioma, () => verComentarios(h.id)], ['Editar hábito', IC.ajustes, () => editarHabito(h)]];
}
const menuQuadro = (q) => [['Abrir', IC.dir, () => { location.hash = `q-${q.id}`; }], ['Comentar', IC.idioma, () => verComentarios(q.id)], ['Trocar ícone', IC.grade4, () => iconeDoQuadro(q)], ['Selecionar vários', IC.varios, () => Massa.entrar([q.id])], ['Ver no mapa', IC.mapa, () => Mapa.abrir(`q:${q.id}`)], ['Mover para a pasta', IC.pasta, () => moverParaPasta(q)], ['Guardar dentro de uma página', IC.pagina || IC.quadros, () => guardarDentro(q)], ['Ajustar quadro', IC.ajustes, () => ajustarQuadro(q.id)], ...(temBlocos(q) ? [['Estampas', IC.paleta, () => escolherVestir(q)]] : []), ...(temRegras(q) ? [['Regras', IC.fluxo, () => verRegras(q.id)]] : []), null, ...(podeModelo(q) ? [['Salvar como modelo', IC.copiar || IC.nota, () => salvarModelo('quadro', q.id)]] : []), ['Arquivar quadro', IC.guardar, () => guardarQuadro(q)], ['Excluir quadro', IC.lixo, () => perguntaQuadro(q).then((s) => { if (s) setTimeout(() => { if (quadroAberto()?.id === q.id) location.hash = 'quadros'; apagarQuadro(q.id); }, 60); }), 'perigo']];
const iconeDoQuadro = (q) => escolherIcone(q, q.nome).then((r) => { if (r) alterar((E) => guardarIcone(quadroDe(E, q.id), r), r.ic ? 'Ícone trocado' : 'Sem ícone'); });
/** O que há embaixo do ponto que dá para levar à IA: {ref, nome}. */
function itemIa(t) {
  const E = A.E; const no = (s) => t?.closest?.(s); const por = (c, id) => E[c].find((x) => x.id === id); let el; const r = (k, x, n) => x && { ref: `${k}:${x.id}`, nome: n || x.nome || 'Item' };
  if ((el = no('[data-cartao]')) || (el = no('.nota')) || (el = no('.item')?.querySelector('[data-a=abrir]'))) { const x = por('itens', el.dataset.cartao || el.dataset.id); if (x) return r('i', x); }
  if ((el = no('[data-bloco]'))) { const b = por('blocos', el.dataset.bloco); if (b) return r('b', b, b.nome || (b.ref ? refSemValor(b.ref) : '') || String(b.txt || '').slice(0, 40) || 'Bloco'); }
  if ((el = no('[data-a=check], [data-a=dia], [data-a=habito]') || no('.semana')?.querySelector('.cabh'))) { const h = por('habitos', el.dataset.id); if (h) return r('h', h); }
  if ((el = no('[data-a=exercicio]'))) return r('x', por('exercicios', el.dataset.id));
  if ((el = no('.item, .lista .conq')?.querySelector?.('[data-a=cv-abrir]')) || (el = no('[data-a=cv-abrir]'))) { const x = por('curriculo', el.dataset.id); return x && !['dados', 'cartao', 'versao'].includes(x.s) ? r('v', x, x.nome || x.cargo || x.curso || String(x.txt || '').slice(0, 40)) : null; }
  if ((el = no('[data-v^="q-"], a[href^="#q-"]'))) return r('q', quadroDe(E, (el.dataset.v || el.getAttribute('href').slice(1)).slice(2))); return null;
}
function itensMenu(t) {
  const E = A.E; const no = (s) => t.closest(s); const por = (c, id) => E[c].find((x) => x.id === id); let el; if (no('.mp-c')) return Mapa.menu();
  if ((el = no('[data-cartao]')) || (el = no('.nota')) || (el = no('.item')?.querySelector('[data-a=abrir]'))) { const x = por('itens', el.dataset.cartao || el.dataset.id); if (x) return menuCartao(x); }
  if ((el = no('[data-bloco]'))) { const b = por('blocos', el.dataset.bloco); if (b) return menuBloco(b); }
  if ((el = no('[data-a=check], [data-a=dia], [data-a=habito]'))) { const h = por('habitos', el.dataset.id); if (h) return menuHabito(h, el.dataset.d || hojeISO()); }
  if ((el = no('[data-a=div], .tr-cab'))) { const q = quadroAberto(); if (q?.m === 'treino') return menuDivisao(q, el.dataset.v || el.querySelector('[data-v]')?.dataset.v); }
  if ((el = no('[data-a=exercicio]'))) { const x = por('exercicios', el.dataset.id); if (x) return [['Ver evolução', IC.dir, () => verExercicio(x.id)], ['Editar exercício', IC.lapis, () => editarExercicio(x)], ['Comentar', IC.idioma, () => verComentarios(x.id)], ['Subir na lista', IC.cima, () => subir('exercicios', x)]]; }
  if ((el = no('[data-a=sessao]'))) { const d = el.dataset; return [['Abrir treino', IC.lapis, () => AC.sessao(d)], ['Excluir treino', IC.lixo, () => alterar((E2) => { E2.sessoes = E2.sessoes.filter((x) => x.id !== d.id); }, 'Treino excluído'), 'perigo']]; }
  if ((el = no('.item, .lista .conq')?.querySelector?.('[data-a=cv-abrir]')) || (el = no('[data-a=cv-abrir]'))) { const d = el.dataset; const r = por('curriculo', d.id); return [['Editar', IC.lapis, () => AC['cv-abrir'](d)], ...(r && !['exp', 'form'].includes(r.s) ? [['Subir na lista', IC.cima, () => subir('curriculo', r)]] : []), ...(r ? [null, ['Excluir', IC.lixo, () => alterar((E2) => { E2.curriculo = E2.curriculo.filter((x) => x.id !== r.id && !(r.s === 'exp' && x.exp === r.id)); }, r.s === 'exp' ? 'Experiência e conquistas excluídas' : 'Excluído do currículo'), 'perigo']] : [])]; }
  if ((el = no('.filtro'))) return [['Editar tags', IC.etiqueta, editarTags]];
  if ((el = no('.pst > header, .pst-l'))) { const n = el.dataset.p ?? el.querySelector('[data-v]').dataset.v; const v = n || '-'; return [[Pastas.fechadas.has(v) ? 'Abrir' : 'Recolher', IC.baixo, () => Pastas.abrir(v)], ...(n && n !== '-' ? menuPasta(n) : [['Nova pasta', IC.pasta, () => editarPasta(null)]])]; }
  if ((el = no('[data-v^="q-"], a[href^="#q-"]'))) { const q = quadroDe(E, (el.dataset.v || el.getAttribute('href').slice(1)).slice(2)); if (q) return menuQuadro(q); }
  const q = quadroDe(E, no('[data-q]')?.dataset.q) || quadroAberto(); if (!q) return null;
  if ((el = no('[data-col]'))) { const c = el.dataset.col; const i = q.cols.findIndex((x) => x.id === c); const anda = (n) => alterar((E2) => { const x = quadroDe(E2, q.id); const [k] = x.cols.splice(i, 1); x.cols.splice(i + n, 0, k); }, 'Coluna movida'); const livre = !MODELOS[q.m].mat;
    return [['Novo cartão aqui', IC.mais, () => abrirCartao({ q: q.id, c })], ...(q.m === 'treino' ? [] : [['Cor da coluna', IC.paleta, () => corDaColuna(q, c)]]), ...(livre && i > 0 ? [['Mover coluna para antes', IC.esq, () => anda(-1)]] : []), ...(livre && i < q.cols.length - 1 ? [['Mover coluna para depois', IC.dir, () => anda(1)]] : []), ['Ajustar quadro', IC.ajustes, () => ajustarQuadro(q.id)]]; }
  return [['Ajustar quadro', IC.ajustes, () => ajustarQuadro(q.id)]];
}
function abrirMenu(t, x, y) {
  if (A.previa) return false; // na prévia só se olha
  if (t.closest('.veu, .pop, .toast, .mhub, .hub, .teclado, input, textarea, [data-pega], .alca, .atalhos, .volta-mod, .sel-barra')) return false; if (A.sel) return false; fecharPop();
  // no calendário e no Ano, o cartão novo nasce no dia (ou no mês) em que se clicou
  const mes = t.closest('.an-m[data-mes]')?.dataset.mes; const dia = t.closest('[data-dia]')?.dataset.dia || (/^\d{4}-\d{2}$/.test(mes || '') ? (mes === hojeISO().slice(0, 7) ? hojeISO() : `${mes}-01`) : null);
  const ia = itemIa(t); const meus = itensMenu(t); if (ia && meus) { const c = meus.indexOf(null); meus.splice(c < 0 ? meus.length : c, 0, ['Perguntar à IA', IC.lampada, () => IaSolta.usar(ia)]); }
  menuHub(meus || [[dia ? `Novo cartão em ${+dia.slice(8)} de ${MESES_LONGOS[+dia.slice(5, 7) - 1]}` : 'Novo cartão', IC.mais, () => (dia ? abrirCartao({ d: dia }) : AC.adicionar({}))], ['Novo quadro', IC.quadros, novoQuadro], ['Buscar', IC.busca, () => { location.hash = 'buscar'; setTimeout(() => document.getElementById('busca')?.focus(), 80); }], ...(itensPassos().length ? [null, ...itensPassos()] : [])], x, y); return true;
}
let menuEm = 0; let seg = null; // toque longo: o nosso tempo ou o aviso do Android, o que vier primeiro
document.addEventListener('contextmenu', (e) => { e.preventDefault(); clearTimeout(seg?.t); if (Date.now() - menuEm < 900) return; if (abrirMenu(e.target, e.clientX, e.clientY) && e.pointerType === 'touch') { menuEm = Date.now(); navigator.vibrate?.(12); } });
document.addEventListener('touchstart', (e) => { clearTimeout(seg?.t); seg = null; if (e.touches.length !== 1) return; const p = e.touches[0]; const alvo = e.target; seg = { em: Date.now(), alvo, x: p.clientX, y: p.clientY, t: setTimeout(() => { if (abrirMenu(alvo, p.clientX, p.clientY)) { menuEm = Date.now(); navigator.vibrate?.(12); } }, 480) }; }, { passive: true });
document.addEventListener('touchmove', (e) => { const p = e.touches[0]; if (seg && Math.hypot(p.clientX - seg.x, p.clientY - seg.y) > 10) clearTimeout(seg.t); }, { passive: true });
// ao soltar o dedo depois do toque longo, o clique não pode acionar o que está embaixo
let livreEm = 0; for (const ev of ['touchend', 'touchcancel']) document.addEventListener(ev, () => { clearTimeout(seg?.t); if (seg && menuEm > seg.em) livreEm = Date.now() + 350; }, { passive: true });
document.addEventListener('click', (e) => { if (Date.now() < livreEm) { e.stopPropagation(); e.preventDefault(); } }, true);
// arrastar um cartão: para a direita, concluir; para a esquerda, adiar. No Kanban do celular o lado já troca de coluna, então lá não vale
(window.ARRASTAR ||= []).push((t) => {
  const el = t.closest('#raiz .item, #raiz .cartao'); const id = el?.querySelector('[data-a=concluir]')?.dataset.id; const x = id && A.E.itens.find((y) => y.id === id); const cols = el?.closest('.colunas'); if (!x || (cols && cols.scrollWidth > cols.clientWidth + 2)) return null;
  const h = hojeISO(); const para = addDias(x.d && x.d > h ? x.d : h, 1);
  return { el, dir: [x.ok ? 'reabrir' : 'concluir', x.ok ? 'neu' : 'pos', () => AC.concluir({ id })], esq: x.ok ? null : [para === addDias(h, 1) ? 'amanhã' : `para ${diaCurto(para)}`, 'neu', () => alterar((E) => { E.itens.find((y) => y.id === id).d = para; }, `Adiado para ${diaCurto(para)}`)] };
});
