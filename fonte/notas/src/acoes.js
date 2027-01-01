// =====================================================================================
//  Notas: formulários, ações e início
// =====================================================================================
const clone = (x) => JSON.parse(JSON.stringify(x));
const chipsDe = (nome, ops, sel, a) => `<div class="gr" role="group" aria-label="${nome}"><span class="rot">${nome}</span><div class="chips">${ops.map((o) => `<button type="button" class="chip${o[0] === sel ? ' on' : ''}" aria-pressed="${o[0] === sel}" data-f="${a}" data-v="${esc(o[0] ?? '')}">${esc(o[1])}</button>`).join('')}</div></div>`;
const campo = (rot, k, v, ex = '') => `<label class="rot">${rot}<input class="inp" data-k="${k}" value="${esc(v ?? '')}" autocomplete="off" ${ex}></label>`;
const NUMERO = 'inputmode="decimal"';
const tagNova = () => (A.tag ? [A.tag] : []); // com o filtro ligado, o que for criado já nasce com a tag
/** Escolha de tags num formulário: liga e desliga as que existem, ou escreve uma nova. */
const campoTags = (ed) => { const ts = [...new Set([...todasTags(A.E), ...ed.tags])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return `<div class="gr" role="group" aria-label="Tags"><span class="rot">Tags</span><div class="chips">${ts.map((t) => `<button type="button" class="chip${ed.tags.includes(t) ? ' on' : ''}" aria-pressed="${ed.tags.includes(t)}" data-f="tag" data-v="${esc(t)}">${esc(t)}</button>`).join('')}${ed.novaTag === undefined ? `<button type="button" class="chip" data-f="maisTag">${ic('mais')} Nova tag</button>` : `<input class="inp nova-tag" data-k="novaTag" value="${esc(ed.novaTag)}" placeholder="Nome da tag" aria-label="Nome da tag" maxlength="30" autocomplete="off">`}</div></div>`; };
/** Põe a tag escrita na lista (mesmo nome com outra caixa ou acento usa a que já existe). */
function juntarTag(ed) { const n = (ed.novaTag || '').trim().replace(/\s+/g, ' '); delete ed.novaTag; if (!n) return; const t = [...todasTags(A.E), ...ed.tags].find((x) => norm(x) === norm(n)) || n; if (!ed.tags.includes(t)) ed.tags.push(t); }
const mudarTags = (ed, f) => ({ tag: (v) => { juntarTag(ed); ed.tags = ed.tags.includes(v) ? ed.tags.filter((x) => x !== v) : [...ed.tags, v]; }, maisTag: () => { ed.novaTag = ''; setTimeout(() => f().corpo.querySelector('.nova-tag')?.focus(), 0); } });
function editarTags() {
  const ts = todasTags(A.E); const ed = { ts: ts.map((t) => ({ de: t, para: t })) };
  const salvar = () => { fecharCamada(); alterar((E) => { for (const x of ed.ts) { const n = x.para.trim().replace(/\s+/g, ' '); if (n !== x.de && (n || x.fora)) trocarTag(E, x.de, n); } }, 'Tags atualizadas'); };
  const f = formulario('Tags', ed, () => `<div class="gr">${ed.ts.map((x, i) => (x.fora ? '' : `<div class="li-ed"><input class="inp" data-k="ts.${i}.para" value="${esc(x.para)}" aria-label="Nome da tag" maxlength="30" autocomplete="off"><button type="button" class="ib" data-f="tira" data-v="${i}" aria-label="Remover tag">${ic('fechar')}</button></div>`)).join('')}</div><p class="dica">Remover uma tag não apaga os cartões.</p><div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button></div>`,
    { salvar, mudar: { ok: () => { salvar(); return false; }, tira: (i) => { Object.assign(ed.ts[+i], { para: '', fora: true }); } } });
}
/** Formulário numa janela: "ed" guarda os valores; botões data-f mudam "ed" e redesenham; campos data-k são lidos antes. */
function formulario(titulo, ed, html, { mudar = {}, aoFechar, salvar, larga } = {}) {
  const el = abrirCamada('', { titulo, larga, aoFechar: () => { ler(); if (aoFechar) aoFechar(); } }); const corpo = el.querySelector('.fcorpo');
  const ler = () => corpo.querySelectorAll('[data-k]').forEach((i) => { const p = i.dataset.k.split('.'); const u = p.pop(); const o = p.reduce((a, k) => a?.[k], ed); if (o) o[u] = valorCampo(i); });
  const desenhar = () => { corpo.innerHTML = html(); corpo.querySelectorAll('textarea').forEach(crescer); prepararRicos(corpo, ed); };
  corpo.addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return; ler(); const f = mudar[b.dataset.f]; const v = b.dataset.v === '' ? null : b.dataset.v;
    if (f) { if (f(v, b) === false) return; } else ed[b.dataset.f] = v; desenhar();
  });
  corpo.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input') && salvar) { e.preventDefault(); ler(); salvar(e.target); } });
  desenhar(); return { el, corpo, ler, desenhar };
}
const crescer = (t) => { t.style.height = 'auto'; t.style.height = `${Math.min(420, t.scrollHeight + 2)}px`; };
document.addEventListener('input', (e) => { if (e.target.matches('textarea')) crescer(e.target); });
/** Ao fechar um formulário sem usar histórico duas vezes. */
const focar = (corpo, s) => setTimeout(() => corpo.querySelector(s)?.focus(), 80);

// ------------------------------------------------------------------ cartão / nota (grava sozinho enquanto escreve e ao fechar)
function abrirCartao(t) {
  const novo = !t.id; const ed = { nome: '', txt: '', lista: [], d: null, q: null, c: null, rep: null, capa: null, dep: [], tags: tagNova(), liga: [], anexos: [], ...clone(t) }; const jaGrava = ed.jaGrava; delete ed.jaGrava; const inicial = novo ? null : JSON.stringify(A.E.itens.find((x) => x.id === t.id)); if (novo) ed.id = uid('N'); if (!ed.lista) ed.lista = []; if (!ed.liga) ed.liga = []; if (!ed.anexos) ed.anexos = []; if (!ed.tags) ed.tags = [];
  const C = novo ? null : comentarios(ed.id); let sumiu = false; let gravado = jaGrava ? '' : JSON.stringify(ed); let timer = null; let existe = !novo; const est = { ab: novo && !ed.d && !ed.q ? 'd' : null, com: false };
  const gravar = (fim) => {
    if (sumiu) return; clearTimeout(timer);
    if (JSON.stringify(ed) === gravado) { if (fim) render(); return; }
    const lista = ed.lista.filter((x) => x.t.trim()).map((x) => ({ t: x.t.trim(), ok: !!x.ok })); const txt = ed.txt.replace(/^\n+|\s+$/g, '');
    const nome = ed.nome.trim() || semMarcas(txt).split('\n')[0].slice(0, 80) || lista[0]?.t || (existe ? 'Sem título' : '');
    if (!nome) { if (fim) render(); return; }
    gravado = JSON.stringify(ed);
    alterar((E) => {
      let x = E.itens.find((y) => y.id === ed.id);
      if (!x) { x = { id: ed.id, ok: false, feito: null, q: null, c: null, ord: 0 }; E.itens.push(x); }
      Object.assign(x, { nome, txt, lista, d: ed.d || null, tags: [...ed.tags] }); if (ed.liga.length) x.liga = [...ed.liga]; else delete x.liga; if (ed.anexos.length) x.anexos = clone(ed.anexos); else delete x.anexos; guardarIcone(x, ed); if (ed.rep && ed.d) x.rep = clone(ed.rep); else delete x.rep; if (ed.capa) x.capa = { ...ed.capa }; else delete x.capa; if (ed.dep?.length) x.dep = [...ed.dep]; else delete x.dep;
      if (x.q !== ed.q || x.c !== ed.c || !existe) { x.ord = proxOrd(E.itens.filter((y) => y !== x && y.q === ed.q && y.c === ed.c)); moverCartao(E, x, ed.q, ed.c); }
    }, fim && novo ? (ed.q ? `Adicionado em ${quadroDe(A.E, ed.q)?.nome}` : 'Nota salva') : null, { semDesenhar: !fim, semRegras: true, ver: fim && novo ? () => AC.abrir({ id: ed.id }) : null });
    existe = true;
  };
  const f = formulario(novo ? 'Novo cartão' : 'Cartão', ed, () => {
    const h = hojeISO(); const am = addDias(h, 1); const q = quadroDe(A.E, ed.q); const qs = A.E.quadros.filter((x) => !SEM_CARTAO.includes(x.m)).sort(porOrd); const outra = ed.d && ed.d !== h && ed.d !== am;
    const ms = novo ? modelosDe('cartao') : []; setTimeout(() => Fotos.mostrar(f.corpo), 0); return `${ms.length ? `<div class="chips" role="group" aria-label="Modelos">${ms.map((m) => `<button type="button" class="chip" data-f="modelo" data-v="${esc(m.id)}">${esc(m.nome)}</button>`).join('')}<button type="button" class="ib" data-f="modelos" aria-label="Organizar modelos">${ic('pontos')}</button></div>` : ''}${ed.capa ? `<button type="button" class="cp-b" data-f="capa" aria-label="Trocar a capa">${capaHtml(ed)}</button>` : ''}<div class="com-ic">${botaoIcone(ed)}<input class="inp tit" data-k="nome" value="${esc(ed.nome)}" placeholder="Título" aria-label="Título" autocomplete="off"></div>${sobrio() ? Props.html(ed, est, novo, qs, q, C) : `${campoRico('txt', ed.txt, 'Anotação')}${campoAnexos(ed)}
      <div class="gr"><span class="rot">Lista</span>${ed.lista.map((x, i) => `<div class="li-ed"><button type="button" class="cx${x.ok ? ' on' : ''}" data-f="marca" data-v="${i}" aria-pressed="${!!x.ok}" aria-label="Marcar item"><i>${ic('ok')}</i></button><input class="inp" data-k="lista.${i}.t" data-li="${i}" value="${esc(x.t)}" aria-label="Item da lista" autocomplete="off"><button type="button" class="ib" data-f="tira" data-v="${i}" aria-label="Remover item">${ic('fechar')}</button></div>`).join('')}<button type="button" class="link" data-f="item">${ic('mais')} Adicionar item</button></div>${C ? C.html() : ''}
      <div class="gr" role="group" aria-label="Data"><span class="rot">Data</span><div class="chips">${[[null, 'Sem data'], [h, 'Hoje'], [am, 'Amanhã']].map((o) => `<button type="button" class="chip${ed.d === o[0] ? ' on' : ''}" aria-pressed="${ed.d === o[0]}" data-f="d" data-v="${o[0] || ''}">${o[1]}</button>`).join('')}<button type="button" class="chip${outra ? ' on' : ''}" data-f="dia">${outra ? `${SEMANA[diaSemana(ed.d)]}, ${ddmm(ed.d)}` : 'Escolher dia'}</button></div></div>${campoRep(ed)}
      ${qs.length ? chipsDe('Quadro', [[null, 'Nenhum'], ...qs.map((x) => [x.id, x.nome])], ed.q, 'q') : ''}${q ? chipsDe(MODELOS[q.m].mat ? 'Quadrante' : 'Coluna', q.cols.map((c) => [c.id, c.nome]), colDe(q, ed), 'c') : ''}${campoDeps(ed)}${campoLigas(ed)}${campoTags(ed)}`}
      <div class="pe"><button type="button" class="btn pri largo" data-a="fechar">${novo ? 'Salvar' : 'Pronto'}</button><div class="lk">${ed.capa || sobrio() ? '' : `<button type="button" class="link" data-f="capa">${ic('foto')} Capa</button>`}${ed.anexos.length || sobrio() ? '' : `<button type="button" class="link" data-f="anexa">${ic('clipe')} Anexar PDF</button>`}${novo ? '' : `<button type="button" class="link" data-f="virarModelo">${ic('nota')} Salvar como modelo</button><button type="button" class="link" data-f="arquivar">${ic('guardar')} Arquivar</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir</button>`}</div></div>`;
  }, { aoFechar: () => { juntarTag(ed); if (!sumiu) C?.guardar(); gravar(true); if (!sumiu && quadroDe(A.E, ed.q)?.regras?.length) { const antes = fotografar(A.E); if (inicial) antes.set(ed.id, ['itens', inicial]); else antes.delete(ed.id); alterar((E) => { aplicarRegras(E, antes); }, 'Uma regra agiu neste cartão', { semRegras: true }); } }, mudar: Props.mudar({ ...mudarTags(ed, () => f), ...mudarRep(ed), ...mudarDeps(ed, () => f), c: (v) => { const q = quadroDe(A.E, ed.q); if (colFim(q)?.id === v && !A.E.itens.find((x) => x.id === ed.id)?.ok && avisarTrava(ed)) return; ed.c = v; },
    capa: () => { escolherCapa(ed.capa).then((r) => { if (r === undefined) return; f.ler(); ed.capa = r; f.desenhar(); }); return false; }, modelos: () => { verModelos(); return false; }, modelo: (v) => { const m = A.E.modelos.find((x) => x.id === v)?.junto[0][1]; if (!m) return; const { nome, txt, lista, tags, ic: i, icor, capa, liga } = clone(m); Object.assign(ed, { nome, txt: txt || '', lista: lista || [], tags: [...new Set([...ed.tags, ...(tags || [])])], ic: i, icor, capa: capa || null, liga: liga || [], rep: m.rep && ed.d ? repDe(m.rep.f, ed.d) : null }); },
    virarModelo: () => { f.ler(); gravar(); salvarModelo('cartao', ed.id); return false; }, arquivar: () => { f.ler(); gravar(); sumiu = true; fecharCamada(); guardarCartoes([ed.id]); return false; }, ...mudarLigas(ed, () => f), ...mudarIcone(() => f, () => ed), ...mudarAnexos(ed, () => f, () => gravar()),
    marca: (i) => { ed.lista[i].ok = !ed.lista[i].ok; }, tira: (i) => { ed.lista.splice(i, 1); }, item: () => { ed.lista.push({ t: '', ok: false }); setTimeout(() => f.corpo.querySelector(`[data-li="${ed.lista.length - 1}"]`)?.focus(), 0); },
    d: (v) => { ed.d = v || null; if (!ed.d) ed.rep = null; else if (ed.rep) ed.rep = ed.rep.f === 'sem' ? ed.rep : repDe(repK(ed.rep), ed.d); }, dia: (v, b) => { abrirCalendario(b, ed.d, (d) => { f.ler(); ed.d = d; est.ab = null; if (ed.rep && ed.rep.f !== 'sem') ed.rep = repDe(repK(ed.rep), d); f.desenhar(); }); return false; }, q: (v) => { ed.q = v; ed.c = v ? quadroDe(A.E, v).cols[0]?.id : null; },
    excluir: () => { sumiu = true; fecharCamada(); alterar((E) => { E.itens = E.itens.filter((x) => x.id !== ed.id); }, 'Cartão excluído'); return false; },
  }, est, () => f), salvar: (inp) => { if (inp.dataset.k === 'novaTag') { juntarTag(ed); f.desenhar(); } else if (inp.dataset.li !== undefined) { const i = +inp.dataset.li; ed.lista.splice(i + 1, 0, { t: '', ok: false }); f.desenhar(); f.corpo.querySelector(`[data-li="${i + 1}"]`).focus(); } else fecharCamada(); } });
  f.corpo.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { f.ler(); gravar(); }, 800); });
  A.salvarAberto = () => { if (pilha.includes(f.el)) { f.ler(); gravar(); } }; C?.ligar(f.corpo);
  if (jaGrava) gravar(); else if (novo) focar(f.corpo, '.tit');
}

// ------------------------------------------------------------------ quadros
function novoQuadro() {
  const meus = modelosDe('quadro'); const el = abrirCamada(`${meus.length ? `<div class="gr"><span class="rot">Seus modelos</span><div class="lg-l">${meus.map((m) => `<div class="item rg"><button type="button" class="tx" data-meu="${esc(m.id)}"><b>${esc(m.nome)}</b><small>${m.sub ? esc(m.sub) : `${MODELOS[m.junto[0][1].m].nome} · ${resumoModelo(m)}`}</small></button><button type="button" class="ib" data-apaga="${esc(m.id)}" aria-label="Excluir modelo ${esc(m.nome)}">${ic('lixo')}</button></div>`).join('')}</div></div>` : ''}<button type="button" class="btn largo" data-importa>${ic('baixar')} Importar modelo</button>${meus.length ? '<span class="rot">Do app</span>' : ''}<div class="grade um">${Object.entries(MODELOS).map(([k, m]) => `<button class="qd" data-m="${k}">${mini(k)}<span><b>${m.nome}</b><small>${m.sub}</small></span></button>`).join('')}</div>`, { titulo: 'Novo quadro' });
  el.querySelector('[data-importa]').onclick = () => { fecharCamada(); setTimeout(importarModelo, 60); };
  el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { fecharCamada(); nomearQuadro(b.dataset.m); }; }); el.querySelectorAll('[data-meu]').forEach((b) => { b.onclick = () => { fecharCamada(); usarModelo(A.E.modelos.find((m) => m.id === b.dataset.meu)); }; }); el.querySelectorAll('[data-apaga]').forEach((b) => { b.onclick = () => { fecharCamada(); apagarModelo(b.dataset.apaga); }; });
}
function nomearQuadro(m) {
  const volta = A.aoCriar; A.aoCriar = null; const M = MODELOS[m]; const ed = { nome: SEM_CARTAO.includes(m) ? M.nome : '', tags: SEM_CARTAO.includes(m) ? [] : tagNova(), ic: null, icor: null, pasta: null };
  const criar = () => { juntarTag(ed); juntarPasta(ed);
    const id = uid('Q'); fecharCamada();
    alterar((E) => {
      const i = ed.ic ? ed : ['visao', 'pagina'].includes(m) ? null : sugerirIcone(ed.nome); E.quadros.push({ id, nome: ed.nome.trim() || M.nome, m, ...(i ? { ic: i.ic, icor: i.icor } : {}), tags: ed.tags, ...(ed.pasta ? { pasta: ed.pasta } : {}), ord: proxOrd(E.quadros), cols: M.cols.map((nome, i) => ({ id: `c${i}`, nome, ...(M.fim && i === M.cols.length - 1 ? { fim: true } : {}) })) });
      if (m === 'checkins') HABITOS_PADRAO.forEach((h, i) => E.habitos.push({ id: uid('H'), q: id, ord: i + 1, ...h }));
      if (m === 'cv') E.curriculo.push({ id: uid('V'), q: id, s: 'versao', c: 'versao', ord: 1, nome: 'Geral', titulo: '', resumo: '', fora: [] });
      if (volta) porDentro(E, id, volta);
    }, volta ? 'Quadro criado e posto na página' : 'Quadro criado', { semDesenhar: true }); if (volta) { setTimeout(render, 60); return; }
    setTimeout(() => { location.hash = `q-${id}`; render(); }, 60);
  };
  const f = formulario(M.nome, ed, () => `<div class="com-ic">${botaoIcone(ed)}${campo('Nome do quadro', 'nome', ed.nome, `placeholder="${esc(M.nome)}"`)}</div>${A.E.quadros.length ? campoPasta(ed) : ''}${campoTags(ed)}<div class="pe"><button type="button" class="btn pri largo" data-f="criar">Criar quadro</button></div>`, { mudar: { ...mudarTags(ed, () => f), ...mudarIcone(() => f, () => ed), ...mudarPasta(ed, () => f), criar: () => { criar(); return false; } }, salvar: (inp) => { if (inp.dataset.k === 'novaTag') { juntarTag(ed); f.desenhar(); } else criar(); } });
  focar(f.corpo, 'input');
}
/** Janela de cor da coluna. Devolve '' (automática), 'nenhuma', uma cor da lista, #RRGGBB ou undefined. */
function escolherCorColuna(c, auto) {
  return new Promise((ok) => {
    let r; const el = abrirCamada('', { titulo: `Cor de ${c.nome || 'coluna'}`, aoFechar: () => setTimeout(() => ok(r), 0) }); const b = (v, n, x) => `<button type="button" class="bt-cor${(c.cor || '') === v ? ' on' : ''}" aria-pressed="${(c.cor || '') === v}" data-v="${v}" aria-label="${n}" style="--c:${x}"><i></i></button>`; const nomes = { pri: 'Cor de destaque', entrada: 'Verde', saida: 'Laranja', diario: 'Rosa', economia: 'Turquesa', cartao: 'Roxo' };
    const livre = /^#/.test(c.cor || '') && !CORES_CAT.includes(c.cor); el.querySelector('.fcorpo').innerHTML = `<div class="corc" role="group" aria-label="Cores">${Object.keys(CORES).map((k) => b(k, nomes[k], CORES[k])).join('')}${CORES_CAT.map((k, i) => b(k, `Tom ${i + 1}`, k)).join('')}${livre ? b(c.cor, 'Sua cor', c.cor) : ''}</div><div class="chips"><button type="button" class="chip${c.cor ? '' : ' on'}" data-v="">${auto ? 'Automática' : 'Sem cor'}</button>${auto ? `<button type="button" class="chip${c.cor === 'nenhuma' ? ' on' : ''}" data-v="nenhuma">Sem cor</button>` : ''}<button type="button" class="chip" data-v="livre">${ic('paleta')} Outra cor</button></div>`;
    el.querySelector('.fcorpo').addEventListener('click', async (e) => { const x = e.target.closest('[data-v]'); if (!x) return; if (x.dataset.v !== 'livre') { r = x.dataset.v; fecharCamada(); return; } const v = await escolherCorLivre({ titulo: 'Cor da coluna', cor: /^#/.test(c.cor || '') ? c.cor : '#5B8FC9', acertar: Ajustes.tomCartao, amostra: (h) => [['No claro', '#FAFAFA', '#1D1E21'], ['No escuro', '#121315', '#E8E9EB']].map(([n, f, t]) => `<div class="cr-t" style="background:color-mix(in srgb, ${h} 13%, ${f});color:${t}"><small>${n}</small><em style="color:color-mix(in srgb, ${h} 45%, ${t})">${esc(c.nome || 'Coluna')}</em></div>`).join('') }); if (v) { r = v; fecharCamada(); } });
  });
}
const corAuto = (q, c) => !!MODELOS[q.m].mat || !!c.fim; const porCor = (c, r) => { if (r) c.cor = r; else delete c.cor; };
const corDaColuna = (q, id) => { const c = q.cols.find((x) => x.id === id); escolherCorColuna(c, corAuto(q, c)).then((r) => { if (r !== undefined) alterar((E) => porCor(quadroDe(E, q.id).cols.find((x) => x.id === id), r), 'Cor da coluna trocada'); }); };
function ajustarQuadro(id) {
  const q = quadroDe(A.E, id); const M = MODELOS[q.m]; const ed = { ...clone(q), tags: [...(q.tags || [])] }; delete ed.pai; const paiEra = paiDe(A.E, q)?.id; if (paiEra) ed.pai = paiEra; const livre = !M.mat && !['checkins', 'cv', 'visao', 'pagina'].includes(q.m); const rot = q.m === 'treino' ? 'Divisões' : M.mat ? 'Quadrantes' : 'Colunas';
  let fora = false; const est = { ab: null }; const era = JSON.stringify(ed); const salvar = () => fecharCamada();
  const gravar = () => { juntarTag(ed); juntarPasta(ed); if (fora || JSON.stringify(ed) === era) return;
    ed.cols = ed.cols.map((c) => ({ ...c, nome: c.nome.trim() })).filter((c) => c.nome); if (livre && !ed.cols.length) ed.cols = clone(q.cols);
    if (M.mat) ed.cols = q.cols.map((c, i) => ({ ...c, ...ed.cols.find((x) => x.id === c.id), nome: ed.cols.find((x) => x.id === c.id)?.nome || q.cols[i].nome }));
    alterar((E) => { const x = quadroDe(E, id); if (!x) return; Object.assign(x, { nome: ed.nome.trim() || M.nome, tags: ed.tags, cols: ed.cols }); guardarIcone(x, ed); if (ed.pasta) x.pasta = ed.pasta; else delete x.pasta; if ((ed.pai || null) !== (paiEra || null)) porDentro(E, id, ed.pai); if (q.m === 'treino') for (const e of E.exercicios) if (e.q === id && !ed.cols.some((c) => c.id === e.c)) e.c = ed.cols[0].id; }, 'Quadro atualizado');
  };
  const f = formulario('Ajustar quadro', ed, () => `<div class="com-ic">${botaoIcone(ed)}${campo('Nome', 'nome', ed.nome)}</div>${sobrio() ? propsQuadro(id, ed, est) : `${campoPasta(ed)}${campoDentro(id, ed)}${campoTags(ed)}`}
    ${ed.cols.length || livre ? `<div class="gr"><span class="rot">${rot}</span>${ed.cols.map((c, i) => `<div class="li-ed">${botaoIcone(c, String(i))}<input class="inp" data-k="cols.${i}.nome" value="${esc(c.nome)}" aria-label="Nome" autocomplete="off">${q.m === 'treino' ? (fichasDe(ed).length > 1 ? `<small class="mut">${esc(nomeFicha(fichaDe(c)))}</small>` : '') : `<button type="button" class="bt-cor${c.cor && c.cor !== 'nenhuma' ? '' : ' sem'}" data-f="corCol" data-v="${i}" aria-label="Cor de ${esc(c.nome || 'coluna')}"${c.cor && c.cor !== 'nenhuma' ? ` style="--c:${cor(c.cor)}"` : ''}><i></i></button>`}${livre ? `${i ? `<button type="button" class="ib" data-f="sobe" data-v="${i}" aria-label="Mover para antes">${ic('cima')}</button>` : ''}<button type="button" class="ib" data-f="tira" data-v="${i}" aria-label="Remover">${ic('fechar')}</button>` : ''}</div>`).join('')}${livre ? `<button type="button" class="link" data-f="mais">${ic('mais')} Adicionar</button>` : ''}</div>` : ''}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Pronto</button><div class="lk">${temBlocos(q) ? `<button type="button" class="link" data-f="estampas">${ic('paleta')} Estampas</button>` : ''}${temRegras(q) ? `<button type="button" class="link" data-f="regras">${ic('fluxo')} Regras${q.regras?.length ? ` · ${q.regras.length}` : ''}</button>` : ''}${podeModelo(q) ? `<button type="button" class="link" data-f="virarModelo">${ic('nota')} Salvar como modelo</button>` : ''}<button type="button" class="link" data-f="arquivar">${ic('guardar')} Arquivar</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir</button></div></div>`, { aoFechar: gravar, salvar: (inp) => { if (inp.dataset.k === 'novaTag') { juntarTag(ed); f.desenhar(); } else salvar(); }, mudar: { prop: (k) => { est.ab = est.ab === k ? null : k; est.agora = est.ab; }, ...mudarTags(ed, () => f), ...mudarIcone(() => f, (v) => (v === null || v === '' ? ed : ed.cols[+v])), ...mudarPasta(ed, () => f),
    corCol: (i) => { const c = ed.cols[+i]; escolherCorColuna(c, corAuto(q, c)).then((r) => { if (r === undefined) return; f.ler(); porCor(ed.cols[+i], r); f.desenhar(); }); return false; }, estampas: () => { salvar(); setTimeout(() => escolherVestir(quadroDe(A.E, id)), 60); return false; }, regras: () => { salvar(); setTimeout(() => verRegras(id), 60); return false; }, virarModelo: () => { salvar(); setTimeout(() => salvarModelo('quadro', id), 60); return false; }, arquivar: () => { salvar(); setTimeout(() => guardarQuadro(q), 60); return false; }, ok: () => { salvar(); return false; }, sobe: (i) => { i = +i; [ed.cols[i - 1], ed.cols[i]] = [ed.cols[i], ed.cols[i - 1]]; }, tira: (i) => { ed.cols.splice(+i, 1); },
    mais: () => { const c = { id: uid('c'), nome: '', ...(q.m === 'treino' && fichaVista(q) ? { ficha: fichaVista(q) } : {}) }; const k = ed.cols.findIndex((x) => x.fim); if (k >= 0) ed.cols.splice(k, 0, c); else ed.cols.push(c); setTimeout(() => f.corpo.querySelector(`[data-k="cols.${ed.cols.indexOf(c)}.nome"]`).focus(), 0); },
    excluir: () => { perguntaQuadro(q).then((sim) => { if (!sim) return; fora = true; setTimeout(() => { fecharCamada(); setTimeout(() => { location.hash = 'quadros'; apagarQuadro(id); }, 60); }, 0); }); return false; },
  } });
}

// ------------------------------------------------------------------ check-ins
function marcarCheck(id, d) {
  const h = A.E.habitos.find((x) => x.id === id); const v = valorDia(A.E, h, d);
  if (h.niv) { nivelCheck(h, d); return; }
  if ((h.un && (!h.passo || d !== hojeISO())) || (h.max && !h.un && (d !== hojeISO() || (pilha.length && v)))) { valorCheck(h, d); return; } // limite: cada toque de hoje soma uma vez; no calendário do hábito, o número do dia se corrige
  const n = h.un ? v + h.passo : h.max ? v + 1 : v ? 0 : 1; if (n) navigator.vibrate?.(8); if (h.freq) { alterar((E) => gravarCheck(E, h, d, n), 'x', { semDesenhar: true }); const z = progresso(A.E, h, d); render(); const m = `${h.nome}: ${num(z.v)}${z.alvo && !z.max ? ` de ${num(z.alvo)}` : ''}${h.un ? ` ${h.un}` : ''} ${h.freq === 'mes' ? 'neste mês' : 'nesta semana'}${z.passou ? `. Passou do limite de ${num(z.alvo)}` : z.max ? `, limite ${num(z.alvo)}` : ''}`; Passos.feitos.at(-1).msg = m; toast(m, () => Passos.ir(false)); if (pilha.length) A.redesenharJanela?.(); return; }
  alterar((E) => gravarCheck(E, h, d, n), h.un ? `${h.nome}: ${num(n)} ${h.un}` : n ? `${h.nome} feito` : `${h.nome} desmarcado`); if (pilha.length) A.redesenharJanela?.();
}
/** Nível do dia: um toque marca. Alto e com um quadro ligado (leva), sugere o que fazer com ele. */
function nivelCheck(h, d) {
  const q = h.leva && quadroDe(A.E, h.leva); const ed = {};
  const ideias = () => (q ? A.E.itens.filter((t) => t.q === q.id && !t.ok && !travas(A.E, t).length).sort(porOrd).slice(0, 6) : []);
  const f = formulario(`${h.nome} · ${d === hojeISO() ? 'hoje' : diaCurto(d)}`, ed, () => { const v = valorDia(A.E, h, d); const xs = v >= NIVEL_ALTO && d === hojeISO() ? ideias() : [];
    return `<div class="niv" role="group" aria-label="Nível" style="--c:${cor(h.cor)}">${NIVEIS.map((n, i) => `<button type="button" class="${i < v ? 'on' : ''}" aria-pressed="${v === i + 1}" aria-label="${i + 1}, ${n}" data-f="nv" data-v="${i + 1}"><i style="flex:0 1 ${(i + 1) * 20}px"></i><b>${i + 1}</b></button>`).join('')}</div><p class="niv-t">${v ? `<b>${v} de 5</b>, ${NIVEIS[v - 1]}` : 'Toque no nível de agora'}</p>
      ${xs.length ? `<div class="gr"><span class="rot">Boa hora para</span><div class="lg-l">${xs.map((t) => `<button type="button" class="item sozinho" data-f="ideia" data-v="${esc(t.id)}"><span class="bol" style="--c:${t.icor || cor(h.cor)}">${ic(t.ic || 'alvo')}</span><span class="tx"><b>${esc(t.nome)}</b>${t.d ? `<small>${diaCurto(t.d)}</small>` : ''}</span>${ic('dir')}</button>`).join('')}</div></div>` : ''}
      ${v ? '<div class="lk"><button type="button" class="link" data-f="nv" data-v="0">Limpar o dia</button></div>' : ''}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Pronto</button></div>`; }, { mudar: {
    nv: (v) => { const n = +v; if (n) navigator.vibrate?.(8); const fica = n >= NIVEL_ALTO && d === hojeISO() && ideias().length > 0; alterar((E) => gravarCheck(E, h, d, n), fica ? undefined : n ? `${h.nome}: ${n} de 5` : `${h.nome}: dia limpo`); A.redesenharJanela?.(); if (n && !fica) { fecharCamada(); return false; } },
    ideia: (id) => { fecharCamada(); setTimeout(() => AC.abrir({ id }), 80); return false; }, ok: () => { fecharCamada(); return false; } } });
}
function valorCheck(h, d) {
  const ed = { v: valorDia(A.E, h, d) || '' }; if (ed.v) ed.v = num(ed.v).replace(/\./g, '');
  const salvar = () => { const v = lerNum(ed.v); if (v === null && String(ed.v).trim()) { toast('Digite um número'); return; } fecharCamada(); alterar((E) => gravarCheck(E, h, d, h.un ? v || 0 : Math.round(v || 0)), `${h.nome}: ${num(v || 0)} ${h.un || (v === 1 ? 'vez' : 'vezes')}`); A.redesenharJanela?.(); };
  const f = formulario(`${h.nome} · ${diaCurto(d)}`, ed, () => `${campo(h.un ? `Quantidade (${esc(h.un)})` : 'Quantas vezes nesse dia', 'v', ed.v, NUMERO)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button></div>`, { salvar, mudar: { ok: () => { salvar(); return false; } } });
  setTimeout(() => f.corpo.querySelector('input')?.select(), 80);
}
function verHabito(id) {
  const C = comentarios(id);
  let ym = hojeISO().slice(0, 7); const h0 = hojeISO();
  const html = () => {
    const h = A.E.habitos.find((x) => x.id === id); if (!h) return ''; const seg = inicioSemana(h0); const [y, m] = ym.split('-').map(Number); const ini = inicioSemana(`${ym}-01`); const nd = new Date(y, m, 0).getDate(); const n = Math.ceil(((diaSemana(`${ym}-01`) + 6) % 7 + nd) / 7) * 7; const seq = semanasSeguidas(A.E, h, h0);
    const sem = h.freq === 'mes' ? (() => { const xs = []; let ini2 = iniPeriodo(h, h0); for (let i = 0; i < 8; i++) { const z = progresso(A.E, h, ini2); xs.unshift({ r: MESES_LONGOS[+ini2.slice(5, 7) - 1].slice(0, 3), v: z.v, t: num(z.v) }); ini2 = antesPeriodo(h, ini2); } return xs; })() : Array.from({ length: 8 }, (_, i) => { const s = addDias(seg, -7 * (7 - i)); const x = semanaDe(A.E, h, s); const v = h.niv ? x.media : somaVezes(h) ? x.soma : x.feitos; return { r: ddmm(s), v, t: h.niv && !v ? '' : num(v) }; }); const mil = sem.some((x) => x.v >= 10000); if (mil) for (const x of sem) x.t = num(Math.round(x.v / 100) / 10);
    return `<div style="--c:${cor(h.cor)}"><p class="rot">${h.niv ? 'Nível médio por semana, de 1 a 5' : h.un ? `${mil ? 'Mil ' : ''}${esc(h.un)} por ${h.freq === 'mes' ? 'mês' : 'semana'}` : h.freq ? `Vezes por ${NOME_PER[h.freq]}` : 'Dias por semana'}${seq > 1 && !h.niv ? ` · ${seq} ${h.freq === 'mes' ? 'meses' : 'semanas'} ${h.freq === 'mes' ? 'seguidos' : 'seguidas'} ${h.max ? 'dentro do limite' : 'na meta'}` : ''}</p>${barras(sem, cor(h.cor))}
      <div class="cal-topo"><button type="button" class="ib" data-f="mes" data-v="-1" aria-label="Mês anterior">${ic('esq')}</button><b>${MESES_LONGOS[m - 1]} de ${y}</b><button type="button" class="ib" data-f="mes" data-v="1" aria-label="Próximo mês" ${ym >= h0.slice(0, 7) ? 'disabled' : ''}>${ic('dir')}</button></div>
      <div class="cal-grade">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d) => `<span class="cal-sem">${d}</span>`).join('')}${Array.from({ length: n }, (_, i) => { const d = addDias(ini, i); if (d.slice(0, 7) !== ym) return '<span></span>'; const v = valorDia(A.E, h, d); return `<button type="button" class="cal-dia hb${cumpriu(h, v) ? ' on' : v ? ' meio' : ''}${d === h0 ? ' hoje' : ''}" data-f="dia" data-v="${d}" ${d > h0 ? 'disabled' : ''} aria-label="${ddmm(d)}: ${v ? (h.niv ? `nível ${v}` : num(v) + ' ' + esc(h.un)) : h.niv ? 'sem nível' : 'não feito'}">${h.treino && sessaoDia(A.E, d, h) ? corpo(focoSessao(A.E, quadroDe(A.E, sessaoDia(A.E, d, h).q), sessaoDia(A.E, d, h)), 'c') : `${+d.slice(8)}${h.max && !h.un && v > 1 ? `<small>${v}x</small>` : h.niv && v ? `<small>${v}</small>` : ''}`}</button>`; }).join('')}</div></div>${h.max && !h.un ? '<p class="dica">Toque num dia para dizer quantas vezes foi.</p>' : ''}
      ${h.treino ? (() => { const ss = A.E.sessoes.filter((s) => s.d.startsWith(ym) && quadroDe(A.E, s.q) && (!h.qt || s.q === h.qt)).sort((a, b) => (a.d < b.d ? 1 : -1)); return ss.length ? `<div class="gr"><span class="rot">Treinos do mês</span><div class="lg-l">${ss.map((s) => { const fo = focoSessao(A.E, quadroDe(A.E, s.q), s); return `<button type="button" class="item sozinho" data-f="ses" data-v="${esc(s.id)}">${corpo(fo)}<span class="tx"><b>${esc(s.div)}</b><small>${esc(nomeFoco(fo))}</small></span><span class="vl">${diaCurto(s.d)}</span></button>`; }).join('')}</div></div>` : ''; })() : ''}${C.html()}
      <div class="pe"><button type="button" class="btn largo" data-f="editar">Editar hábito</button></div>`;
  };
  const f = formulario(A.E.habitos.find((x) => x.id === id).nome, {}, html, { aoFechar: () => { A.redesenharJanela = null; C.guardar(); }, mudar: { mes: (v) => { ym = isoDe(new Date(+ym.slice(0, 4), +ym.slice(5) - 1 + +v, 1)).slice(0, 7); }, dia: (d) => { const hb = A.E.habitos.find((x) => x.id === id); const s = hb.treino && sessaoDia(A.E, d, hb); if (s) { fecharCamada(); setTimeout(() => AC.sessao({ id: s.id }), 60); return false; } marcarCheck(id, d); }, ses: (v) => { fecharCamada(); setTimeout(() => AC.sessao({ id: v }), 60); return false; }, editar: () => { fecharCamada(); editarHabito(A.E.habitos.find((x) => x.id === id)); return false; } } });
  A.redesenharJanela = () => f.desenhar(); C.ligar(f.corpo);
}
function editarHabito(h) {
  const novo = !h.id; const ed = { nome: '', ic: 'alvo', cor: 'pri', un: '', meta: null, passo: null, vezes: 7, treino: false, ...clone(h) }; ed.tipo = ed.niv ? 'n' : ed.un ? 'q' : 's'; ed.leva = ed.leva || null; ed.freq = ed.freq || 'dia'; ed.max = h.max ? '1' : null; ed.dias = [...(h.dias || [])]; ed.quando = ed.dias.length ? 'certos' : 'livre'; if (ed.freq === 'mes') ed.vezes = String(ed.vezes); for (const k of ['meta', 'passo', 'alvoP']) ed[k] = ed[k] ? num(ed[k]).replace(/\./g, '') : '';
  const salvar = () => {
    const nome = ed.nome.trim(); if (!nome) { toast('Dê um nome ao hábito'); return; } const q = ed.tipo === 'q'; if (q && !ed.un.trim()) { toast('Diga a unidade, como km ou min'); return; }
    if (ed.tipo === 'n') Object.assign(ed, { freq: 'dia', quando: 'livre', vezes: 7 });
    fecharCamada(); alterar((E) => { let x = E.habitos.find((y) => y.id === h.id); if (!x) { x = { id: uid('H'), q: h.q, ord: proxOrd(E.habitos.filter((y) => y.q === h.q)) }; E.habitos.push(x); } Object.assign(x, { nome, ic: ed.ic, cor: ed.cor, un: q ? ed.un.trim() : '', meta: q ? lerNum(ed.meta) || null : null, passo: q ? lerNum(ed.passo) || null : null, vezes: ed.freq === 'dia' ? Math.min(7, +ed.vezes || 7) : Math.max(1, Math.round(lerNum(ed.vezes) || 1)), treino: ed.tipo === 's' && ed.freq === 'dia' && !!ed.treino }); if (ed.tipo === 'n') { x.niv = true; if (ed.leva) x.leva = ed.leva; else delete x.leva; } else { delete x.niv; delete x.leva; } if (!x.treino) delete x.qt; if (ed.freq === 'dia' && ed.quando === 'certos' && ed.dias.length) { x.dias = SEMANA_ORD.filter((d) => ed.dias.includes(d)); x.vezes = x.dias.length; } else delete x.dias; if (ed.freq === 'dia') { delete x.freq; delete x.alvoP; } if (ed.freq !== 'dia' && ed.max === '1') x.max = true; else delete x.max; if (ed.freq !== 'dia') { x.freq = ed.freq; x.alvoP = q ? lerNum(ed.alvoP) || null : null; x.meta = null; } }, novo ? 'Hábito adicionado' : 'Hábito atualizado');
  };
  const f = formulario(novo ? 'Novo hábito' : 'Editar hábito', ed, () => `${campo('Nome', 'nome', ed.nome)}
    <div class="gr" role="group" aria-label="Ícone"><span class="rot">Ícone</span><div class="icones" style="--c:${cor(ed.cor)}">${['halter', 'corrida', 'bike', 'gota', 'livro', 'estudo', 'idioma', 'lapis', 'lua', 'sol', 'coracao', 'remedio', 'cafe', 'musica', 'casa', 'alvo', 'talher', 'cruz', 'chama', 'pata', 'porco', 'cesta', 'celular', 'relogio'].map((i) => `<button type="button" class="${ed.ic === i ? 'on' : ''}" aria-pressed="${ed.ic === i}" aria-label="${i}" data-f="ic" data-v="${i}">${ic(i)}</button>`).join('')}</div><div class="cores">${Object.keys(CORES).map((c, i) => `<button type="button" class="${ed.cor === c ? 'on' : ''}" aria-pressed="${ed.cor === c}" aria-label="Cor ${i + 1}" data-f="cor" data-v="${c}" style="--c:${cor(c)}"></button>`).join('')}</div></div>
    ${chipsDe('Como marcar', [['s', 'Fiz ou não fiz'], ['q', 'Quantidade'], ['n', 'Nível, de 1 a 5']], ed.tipo, 'tipo')}${ed.tipo === 'n' ? `<p class="dica">Para medir como você está no dia, como humor, sono ou energia. A semana mostra a média.</p>${chipsDe('Quando estiver alto, sugerir cartões de', [[null, 'Nenhum'], ...A.E.quadros.filter((q) => !SEM_CARTAO.includes(q.m)).sort(porOrd).map((q) => [q.id, q.nome])], ed.leva, 'leva')}` : ''}${ed.tipo === 'n' ? '' : chipsDe('Meta', [['dia', 'Por dia'], ['sem', 'Por semana'], ['mes', 'Por mês']], ed.freq, 'freq')}${ed.tipo === 'n' || ed.freq === 'dia' ? '' : chipsDe('O número é', [[null, 'Uma meta'], ['1', 'Um limite, avisa se passar']], ed.max, 'max')}
    ${ed.tipo === 'n' ? '' : ed.tipo === 'q' ? `<div class="tres">${campo('Unidade', 'un', ed.un, 'placeholder="km, min, ml"')}${ed.freq === 'dia' ? campo('Meta por dia', 'meta', ed.meta, NUMERO) : campo(`${ed.max ? 'Limite' : 'Meta'} por ${NOME_PER[ed.freq]}`, 'alvoP', ed.alvoP, NUMERO)}${campo('Soma por toque', 'passo', ed.passo, NUMERO)}</div><p class="dica">Sem valor por toque, o app pergunta a quantidade.</p>` : ed.freq !== 'dia' ? '' : chipsDe('Ao concluir um treino', [['1', 'Marcar sozinho'], [null, 'Não marcar']], ed.treino ? '1' : null, 'treino')}${ed.tipo === 's' && ed.freq === 'dia' && ed.treino && h.id && treinoDoHabito(A.E, h) ? `<button type="button" class="link" data-f="prog">${ic('cal')} Escolher os dias de cada treino</button>` : ''}
    ${ed.tipo === 'n' ? '' : ed.freq === 'mes' ? (ed.tipo === 'q' ? '' : campo(ed.max ? 'Limite de vezes por mês' : 'Vezes por mês', 'vezes', ed.vezes, 'inputmode="numeric"')) : ed.freq === 'sem' && ed.tipo === 'q' ? '' : ed.freq === 'sem' ? chipsDe(ed.max ? 'Limite de vezes por semana' : 'Vezes por semana', [1, 2, 3, 4, 5, 6, 7].map((n) => [n, String(n)]), +ed.vezes, 'vezes') : ed.treino && ed.tipo === 's' && h.id && temAgenda(treinoDoHabito(A.E, h)) ? '' : `${chipsDe('Quando', [['livre', 'Qualquer dia'], ['certos', 'Dias certos']], ed.quando, 'quando')}${ed.quando === 'certos' ? botoesDias(ed.dias, 'dd') : chipsDe('Dias por semana', [1, 2, 3, 4, 5, 6, 7].map((n) => [n, String(n)]), +ed.vezes, 'vezes')}`}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button>${novo ? '' : `<div class="lk"><button type="button" class="link" data-f="sobe">${ic('cima')} Subir na lista</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir</button></div>`}</div>`, { salvar, mudar: {
    dd: (v) => { ed.dias = trocarDia(ed.dias, +v); }, prog: () => { fecharCamada(); setTimeout(() => programarTreino(treinoDoHabito(A.E, h)), 60); return false; }, freq: (v) => { ed.freq = v; if (v !== 'dia' && +ed.vezes === 7) ed.vezes = 1; }, ok: () => { salvar(); return false; }, sobe: () => { subir('habitos', h); return false; },
    excluir: () => { fecharCamada(); alterar((E) => { E.habitos = E.habitos.filter((x) => x.id !== h.id); E.checks = E.checks.filter((c) => c.h !== h.id); }, 'Hábito e histórico excluídos'); return false; } } });
  if (novo) focar(f.corpo, 'input');
}
function subir(col, r) {
  alterar((E) => { const xs = E[col].filter((x) => x.q === r.q && x.c === r.c).sort(porOrd); const i = xs.findIndex((x) => x.id === r.id); if (i > 0) { [xs[i - 1], xs[i]] = [xs[i], xs[i - 1]]; xs.forEach((x, k) => { x.ord = k + 1; }); } }); toast('Subiu uma posição');
}

// ------------------------------------------------------------------ treino
function verExercicio(id) {
  const x = A.E.exercicios.find((y) => y.id === id); const hi = historico(A.E, id, x.q); if (!hi.length) { editarExercicio(x); return; }
  const C = comentarios(id); const rec = hi.reduce((m, y) => (melhorSerie([m.m, y.m]) === m.m ? m : y)); const comCarga = hi.some((y) => y.m[1]);
  const el = abrirCamada(`<p class="rot">${comCarga ? 'Maior carga por treino (kg)' : 'Mais repetições por treino'}</p>${barras(hi.slice(0, 8).reverse().map((y) => ({ r: ddmm(y.d), v: comCarga ? y.m[1] : y.m[0], t: num(comCarga ? y.m[1] : y.m[0]) })), cor('cartao'))}
    <p class="rec">Recorde: <b>${txtSerie(rec.m)}</b> em ${ddmm(rec.d)}</p><div class="hist">${hi.slice(0, 30).map((y) => `<div><span>${diaCurto(y.d)}</span><span>${txtSeries(y.s)}</span></div>`).join('')}</div>${C.html()}<div class="pe"><button class="btn largo" data-ed>Editar exercício</button></div>`, { titulo: x.nome, aoFechar: () => C.guardar() }); C.ligar(el.querySelector('.fcorpo'));
  el.querySelector('[data-ed]').onclick = () => { fecharCamada(); editarExercicio(x); };
}
function editarExercicio(x) {
  const novo = !x.id; const C = novo ? null : comentarios(x.id); const q = quadroDe(A.E, x.q); const ed = { nome: '', series: 3, reps: '10', carga: '', ...clone(x) }; ed.carga = ed.carga ? num(ed.carga).replace(/\./g, '') : '';
  const salvar = () => {
    const nome = ed.nome.trim(); if (!nome) { toast('Dê um nome ao exercício'); return; } fecharCamada();
    alterar((E) => { let y = E.exercicios.find((z) => z.id === x.id); if (!y) { y = { id: uid('X'), q: x.q, ord: 0 }; E.exercicios.push(y); } if (y.c !== ed.c) { y.c = ed.c; y.ord = proxOrd(E.exercicios.filter((z) => z !== y && z.q === y.q && z.c === y.c)); } Object.assign(y, { nome, series: Math.min(20, Math.max(1, Math.round(lerNum(ed.series) || 3))), reps: String(ed.reps).trim(), carga: lerNum(ed.carga) || 0 }); }, novo ? 'Exercício adicionado' : 'Exercício atualizado');
  };
  const f = formulario(novo ? 'Novo exercício' : 'Editar exercício', ed, () => `${campo('Nome', 'nome', ed.nome)}<div class="tres">${campo('Séries', 'series', ed.series, 'inputmode="numeric"')}${campo('Repetições', 'reps', ed.reps, 'data-faixa placeholder="10 ou 8-12"')}${campo('Carga (kg)', 'carga', ed.carga, NUMERO)}</div>${chipsDe('Divisão', colsDe(q, fichaDe(q.cols.find((c) => c.id === x.c))).map((c) => [c.id, c.nome]), ed.c, 'c')}${C ? C.html() : ''}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button>${novo ? '' : `<div class="lk"><button type="button" class="link" data-f="sobe">${ic('cima')} Subir na lista</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir</button></div>`}</div>`, { salvar, aoFechar: () => C?.guardar(), mudar: { ok: () => { salvar(); return false; }, sobe: () => { subir('exercicios', x); return false; }, excluir: () => { fecharCamada(); alterar((E) => { E.exercicios = E.exercicios.filter((y) => y.id !== x.id); }, 'Exercício excluído. Os treinos feitos continuam'); return false; } } });
  C?.ligar(f.corpo);
  if (novo) focar(f.corpo, 'input');
}
function iniciarTreino(q, c) {
  const xs = A.E.exercicios.filter((x) => x.q === q.id && x.c === c).sort(porOrd);
  A.treino = { id: uid('T'), q: q.id, c, div: q.cols.find((x) => x.id === c).nome, d: hojeISO(), ex: xs.map((x) => { const u = historico(A.E, x.id, q.id)[0]; const r = parseInt(x.reps, 10) || ''; return { e: x.id, nome: x.nome, ant: u ? `Último: ${txtSeries(u.s)}` : `Plano: ${planoEx(x)}`, s: Array.from({ length: Number(x.series) || 3 }, (_, i) => { const y = u && (u.s[i] || u.s[u.s.length - 1]); return { r: y ? num(y[0]) : r, k: y ? num(y[1]).replace(/\./g, '') : x.carga ? num(x.carga).replace(/\./g, '') : '', ok: false }; }) }; }) };
  Local.gravar('treino', A.treino); fazerTreino(A.treino, true);
}
/** Tela do treino: em andamento (rascunho guardado no aparelho) ou edição de um treino já feito. */
function fazerTreino(T, andamento) {
  let fim = false; const guardar = () => { if (andamento && !fim) { A.treino = T; Local.gravar('treino', T); } };
  const concluirT = async () => {
    f.ler(); let todas = T.ex.every((x) => x.s.every((s) => !s.ok)); if (todas && !(await confirmar('Concluir treino', 'Nenhuma série foi marcada. Registrar todas como feitas?', 'Registrar todas'))) return;
    const ex = T.ex.map((x) => ({ e: x.e, nome: x.nome, s: x.s.filter((s) => (todas || s.ok) && lerNum(s.r)).map((s) => [lerNum(s.r), lerNum(s.k) || 0]) })).filter((x) => x.s.length);
    if (!ex.length) { toast('Preencha as repetições de pelo menos uma série'); return; }
    fim = true; if (andamento) { A.treino = null; Local.gravar('treino', null); }
    const recs = andamento ? ex.filter((x) => { const h = historico(A.E, x.e, T.q); return h.length && h.every((y) => { const m = melhorSerie(x.s); return m[1] > y.m[1] || (m[1] === y.m[1] && m[0] > y.m[0]); }); }) : [];
    const fechar = () => { fecharCamada(); alterar((E) => {
      let s = E.sessoes.find((y) => y.id === T.id); if (!s) { s = { id: T.id, q: T.q, c: T.c, div: T.div }; E.sessoes.push(s); } Object.assign(s, { d: T.d, ex });
      if (andamento) { for (const x of ex) { const y = E.exercicios.find((z) => z.id === x.e); if (y) y.carga = melhorSerie(x.s)[1]; } for (const h of E.habitos) if (h.treino && treinoDoHabito(E, h)?.id === T.q && !valorDia(E, h, T.d)) gravarCheck(E, h, T.d, 1); }
    }, andamento ? `${T.div} registrado${recs.length ? ` · recorde em ${recs.map((r) => r.nome).join(', ')}` : ''}` : 'Treino atualizado'); };
    setTimeout(fechar, todas ? 40 : 0);
  };
  const f = formulario(T.div, T, () => `<div class="chips"><button type="button" class="chip" data-f="dia">${ic('cal')} ${diaCurto(T.d)}</button></div>${T.ex.map((x, i) => `<section class="exe"><h3>${esc(x.nome)}</h3>${x.ant ? `<small>${esc(x.ant)}</small>` : ''}${((c) => (c ? `<small class="cm-u">${ic('idioma')} ${esc(c.t)}</small>` : ''))(comentariosDe(A.E, x.e)[0])}${x.s.map((s, j) => `<div class="serie${s.ok ? ' ok' : ''}"><span>${j + 1}</span><input class="inp" inputmode="numeric" data-k="ex.${i}.s.${j}.r" value="${esc(s.r)}" aria-label="${esc(x.nome)}, série ${j + 1}, repetições" autocomplete="off"><em>rep.</em><input class="inp" ${NUMERO} data-k="ex.${i}.s.${j}.k" value="${esc(s.k)}" aria-label="${esc(x.nome)}, série ${j + 1}, carga em kg" autocomplete="off"><em>kg</em><button type="button" class="cx${s.ok ? ' on' : ''}" data-f="feita" data-v="${i}.${j}" aria-pressed="${!!s.ok}" aria-label="Série ${j + 1} feita"><i>${ic('ok')}</i></button></div>`).join('')}<div class="lk"><button type="button" class="link" data-f="mais" data-v="${i}">${ic('mais')} Série</button>${x.s.length > 1 ? `<button type="button" class="link" data-f="menos" data-v="${i}">Tirar série</button>` : ''}</div></section>`).join('')}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">${andamento ? 'Concluir treino' : 'Salvar'}</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} ${andamento ? 'Descartar treino' : 'Excluir treino'}</button></div>`, { larga: true, aoFechar: () => { guardar(); if (!fim) render(); }, mudar: {
    ok: () => { concluirT(); return false; }, dia: (v, b) => { abrirCalendario(b, T.d, (d) => { f.ler(); T.d = d; f.desenhar(); guardar(); }, hojeISO()); return false; },
    feita: (v) => { const [i, j] = v.split('.'); const s = T.ex[i].s[j]; s.ok = !s.ok; if (s.ok) navigator.vibrate?.(8); guardar(); }, mais: (i) => { const s = T.ex[i].s; s.push({ ...s[s.length - 1], ok: !andamento }); guardar(); }, menos: (i) => { T.ex[i].s.pop(); guardar(); },
    excluir: () => { confirmar(andamento ? 'Descartar treino' : 'Excluir treino', andamento ? 'Descartar o que foi preenchido neste treino?' : `Excluir ${T.div} de ${ddmm(T.d)} do histórico?`, andamento ? 'Descartar' : 'Excluir').then((s) => { if (!s) return; fim = true; setTimeout(() => { if (andamento) { A.treino = null; Local.gravar('treino', null); fecharCamada(); render(); } else { fecharCamada(); alterar((E) => { E.sessoes = E.sessoes.filter((y) => y.id !== T.id); }, 'Treino excluído'); } }, 0); }); return false; },
  } });
  let tm; f.corpo.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { f.ler(); guardar(); }, 500); });
  A.salvarAberto = () => { if (pilha.includes(f.el)) { f.ler(); guardar(); } };
}

// ------------------------------------------------------------------ OneDrive: situação (a escolha da pasta é do núcleo, pasta.js)
function verOneDrive() {
  if (!Nuvem.ativo()) { Nuvem.entrar(false); return; }
  const u = A.sinc.ultimo ? new Date(A.sinc.ultimo) : null;
  const el = abrirCamada(`<div class="hist od"><div><span>Pasta</span><span>${esc(nomePasta(Nuvem.pasta()))}</span></div><div><span>Arquivos</span><span>financas.json e notas.json</span></div>${Nuvem.cfg.usuario ? `<div><span>Conta</span><span>${esc(Nuvem.cfg.usuario)}</span></div>` : ''}${u ? `<div><span>Última vez</span><span>${diaCurto(isoDe(u))} às ${pad2(u.getHours())}:${pad2(u.getMinutes())}</span></div>` : ''}</div>
    <div class="pe"><button class="btn pri largo" data-p>Mudar pasta</button><button class="btn largo" data-s>Sincronizar agora</button></div>`, { titulo: 'OneDrive' });
  el.querySelector('[data-p]').onclick = () => { fecharCamada(); escolherPasta({ livre: () => !emCurso, travar: (v) => { emCurso = v; }, pronto: () => { A.viuPasta = Date.now(); sincronizar(); } }); };
  el.querySelector('[data-s]').onclick = () => { fecharCamada(); sincronizar(); };
}

// ------------------------------------------------------------------ cliques
const AC = {
  ...AC_CV, ...AC_VISAO, ...AC_PASTA, ...AC_CAL, ...AC_ANO, ...AC_MAPA, ...AC_FICHAS, ...AC_GUARDADOS, 'varios-q': () => (A.sel ? Varios.sair() : Massa.entrar()),
  fechar: () => fecharCamada(), desfazer: () => { const f = acaoDesfazer; document.querySelector('.toast')?.remove(); if (f) f(); A.redesenharJanela?.(); A.coms?.desenhar(); }, comentar: (d) => verComentarios(d.id), dono: (d) => abrirDono(d.id), entrar: () => Nuvem.entrar(false), sincronizar, onedrive: verOneDrive,
  semana: () => verSemana(), ir: (d) => { location.hash = d.v; }, 'novo-quadro': () => { A.aoCriar = null; novoQuadro(); }, 'icone-quadro': (d) => iconeDoQuadro(quadroDe(A.E, d.id)), ajustar: (d) => ajustarQuadro(d.id), tag: (d) => { A.tag = d.v && d.v !== A.tag ? d.v : null; try { localStorage.setItem('notas:tag', A.tag || ''); } catch { /* */ } render(); }, tags: editarTags,
  adicionar: (d) => { const q = d.q ? quadroDe(A.E, d.q) : quadroAberto(); if (!q) abrirCartao({ d: rota() === 'hoje' ? hojeISO() : rota() === 'calendario' ? Cal.dia : null }); else if (temBlocos(q)) novoBloco(q.id); else if (q.m === 'cv') novoItemCv(q); else if (q.m === 'checkins') editarHabito({ q: q.id }); else if (q.m === 'treino') { if (q.cols.length) editarExercicio({ q: q.id, c: q.cols.some((c) => c.id === A.div[q.id]) ? A.div[q.id] : proximaDivisao(A.E, q) }); } else abrirCartao({ q: q.id, c: d.c || q.cols[0]?.id }); },
  'mais-quadro': () => menuTopo(), abrir: (d) => { const t = A.E.itens.find((x) => x.id === d.id); if (t) abrirCartao({ ...t, c: t.q ? colDe(quadroDe(A.E, t.q), t) : null }); },
  concluir: (d) => { const t = A.E.itens.find((x) => x.id === d.id); if (!t || (!t.ok && avisarTrava(t))) return; const ok = !t.ok; if (ok) navigator.vibrate?.(8); Mov.troca(d.id, () => alterar((E) => concluir(E, E.itens.find((x) => x.id === d.id), ok), ok ? msgConcluiu(t) : 'Reaberto')); },
  check: (d) => { const h = A.E.habitos.find((x) => x.id === d.id); if (h && treinoDoDia(A.E, h, hojeISO())) verTreinoDoDia(h); else marcarCheck(d.id, hojeISO()); }, 'div-editar': (d) => editarDivisao(quadroAberto(), d.v), 'tr-dias': () => programarTreino(quadroAberto(), fichaVista(quadroAberto())), 'div-nova': () => editarDivisao(quadroAberto(), null), voltar: () => Caminho.voltar(), varios: () => (A.sel ? Varios.sair() : Varios.entrar()), dia: (d) => marcarCheck(d.id, d.d), habito: (d) => verHabito(d.id), exercicio: (d) => verExercicio(d.id), div: (d) => { A.div[quadroAberto().id] = d.v; render(); },
  iniciar: (d) => { const q = d.q ? quadroDe(A.E, d.q) : quadroAberto(); if (A.treino) { toast(`${A.treino.div} ainda está em andamento`); fazerTreino(A.treino, true); } else iniciarTreino(q, d.v); }, retomar: () => fazerTreino(A.treino, true),
  sessao: (d) => { const s = A.E.sessoes.find((x) => x.id === d.id); fazerTreino({ ...clone(s), ex: s.ex.map((x) => ({ e: x.e, nome: x.nome, s: x.s.map((y) => ({ r: num(y[0]), k: y[1] ? num(y[1]).replace(/\./g, '') : '', ok: true })) })) }, false); },
  'ver-feitos': () => { A.todosFeitos = true; render(); }, 'ver-sessoes': () => { A.todasSessoes = true; render(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.tagName === 'A') e.preventDefault(); AC[b.dataset.a]?.(b.dataset); });
document.addEventListener('input', (e) => { if (e.target.id === 'busca') { A.busca = e.target.value; document.getElementById('res').innerHTML = resultados(); } });

