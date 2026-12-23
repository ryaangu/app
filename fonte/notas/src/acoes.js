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
  const ler = () => corpo.querySelectorAll('[data-k]').forEach((i) => { const p = i.dataset.k.split('.'); const u = p.pop(); const o = p.reduce((a, k) => a?.[k], ed); if (o) o[u] = i.value; });
  const desenhar = () => { corpo.innerHTML = html(); corpo.querySelectorAll('textarea').forEach(crescer); };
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
  const novo = !t.id; const ed = { nome: '', txt: '', lista: [], d: null, q: null, c: null, tags: tagNova(), ...clone(t) }; if (novo) ed.id = uid('N'); if (!ed.lista) ed.lista = []; if (!ed.tags) ed.tags = [];
  let sumiu = false; let gravado = JSON.stringify(ed); let timer = null; let existe = !novo;
  const gravar = (fim) => {
    if (sumiu) return; clearTimeout(timer);
    if (JSON.stringify(ed) === gravado) { if (fim) render(); return; }
    const lista = ed.lista.filter((x) => x.t.trim()).map((x) => ({ t: x.t.trim(), ok: !!x.ok })); const txt = ed.txt.trim();
    const nome = ed.nome.trim() || txt.split('\n')[0].slice(0, 80) || lista[0]?.t || (existe ? 'Sem título' : '');
    if (!nome) { if (fim) render(); return; }
    gravado = JSON.stringify(ed);
    alterar((E) => {
      let x = E.itens.find((y) => y.id === ed.id);
      if (!x) { x = { id: ed.id, ok: false, feito: null, q: null, c: null, ord: 0 }; E.itens.push(x); }
      Object.assign(x, { nome, txt, lista, d: ed.d || null, tags: [...ed.tags] });
      if (x.q !== ed.q || x.c !== ed.c || !existe) { x.ord = proxOrd(E.itens.filter((y) => y !== x && y.q === ed.q && y.c === ed.c)); moverCartao(E, x, ed.q, ed.c); }
    }, fim && novo ? (ed.q ? `Adicionado em ${quadroDe(A.E, ed.q)?.nome}` : 'Nota salva') : null, { semDesenhar: !fim });
    existe = true;
  };
  const f = formulario(novo ? 'Novo cartão' : 'Cartão', ed, () => {
    const h = hojeISO(); const am = addDias(h, 1); const q = quadroDe(A.E, ed.q); const qs = A.E.quadros.filter((x) => !SEM_CARTAO.includes(x.m)).sort(porOrd); const outra = ed.d && ed.d !== h && ed.d !== am;
    return `<input class="inp tit" data-k="nome" value="${esc(ed.nome)}" placeholder="Título" aria-label="Título" autocomplete="off"><textarea class="inp" data-k="txt" rows="3" placeholder="Anotação" aria-label="Anotação">${esc(ed.txt)}</textarea>
      <div class="gr"><span class="rot">Lista</span>${ed.lista.map((x, i) => `<div class="li-ed"><button type="button" class="cx${x.ok ? ' on' : ''}" data-f="marca" data-v="${i}" aria-pressed="${!!x.ok}" aria-label="Marcar item"><i>${ic('ok')}</i></button><input class="inp" data-k="lista.${i}.t" data-li="${i}" value="${esc(x.t)}" aria-label="Item da lista" autocomplete="off"><button type="button" class="ib" data-f="tira" data-v="${i}" aria-label="Remover item">${ic('fechar')}</button></div>`).join('')}<button type="button" class="link" data-f="item">${ic('mais')} Adicionar item</button></div>
      <div class="gr" role="group" aria-label="Data"><span class="rot">Data</span><div class="chips">${[[null, 'Sem data'], [h, 'Hoje'], [am, 'Amanhã']].map((o) => `<button type="button" class="chip${ed.d === o[0] ? ' on' : ''}" aria-pressed="${ed.d === o[0]}" data-f="d" data-v="${o[0] || ''}">${o[1]}</button>`).join('')}<button type="button" class="chip${outra ? ' on' : ''}" data-f="dia">${outra ? `${SEMANA[diaSemana(ed.d)]}, ${ddmm(ed.d)}` : 'Escolher dia'}</button></div></div>
      ${qs.length ? chipsDe('Quadro', [[null, 'Nenhum'], ...qs.map((x) => [x.id, x.nome])], ed.q, 'q') : ''}${q ? chipsDe(MODELOS[q.m].mat ? 'Quadrante' : 'Coluna', q.cols.map((c) => [c.id, c.nome]), colDe(q, ed), 'c') : ''}${campoTags(ed)}
      <div class="pe"><button type="button" class="btn pri largo" data-a="fechar">${novo ? 'Salvar' : 'Pronto'}</button>${novo ? '' : `<button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir cartão</button>`}</div>`;
  }, { aoFechar: () => { juntarTag(ed); gravar(true); }, mudar: { ...mudarTags(ed, () => f),
    marca: (i) => { ed.lista[i].ok = !ed.lista[i].ok; }, tira: (i) => { ed.lista.splice(i, 1); }, item: () => { ed.lista.push({ t: '', ok: false }); setTimeout(() => f.corpo.querySelector(`[data-li="${ed.lista.length - 1}"]`)?.focus(), 0); },
    dia: (v, b) => { abrirCalendario(b, ed.d, (d) => { f.ler(); ed.d = d; f.desenhar(); }); return false; }, q: (v) => { ed.q = v; ed.c = v ? quadroDe(A.E, v).cols[0]?.id : null; },
    excluir: () => { sumiu = true; fecharCamada(); alterar((E) => { E.itens = E.itens.filter((x) => x.id !== ed.id); }, 'Cartão excluído'); return false; },
  }, salvar: (inp) => { if (inp.dataset.k === 'novaTag') { juntarTag(ed); f.desenhar(); } else if (inp.dataset.li !== undefined) { const i = +inp.dataset.li; ed.lista.splice(i + 1, 0, { t: '', ok: false }); f.desenhar(); f.corpo.querySelector(`[data-li="${i + 1}"]`).focus(); } else fecharCamada(); } });
  f.corpo.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { f.ler(); gravar(); }, 800); });
  A.salvarAberto = () => { if (pilha.includes(f.el)) { f.ler(); gravar(); } };
  if (novo) focar(f.corpo, '.tit');
}

// ------------------------------------------------------------------ quadros
function novoQuadro() {
  const el = abrirCamada(`<div class="grade um">${Object.entries(MODELOS).map(([k, m]) => `<button class="qd" data-m="${k}">${mini(k)}<span><b>${m.nome}</b><small>${m.sub}</small></span></button>`).join('')}</div>`, { titulo: 'Novo quadro' });
  el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { fecharCamada(); nomearQuadro(b.dataset.m); }; });
}
function nomearQuadro(m) {
  const M = MODELOS[m]; const ed = { nome: SEM_CARTAO.includes(m) ? M.nome : '', tags: SEM_CARTAO.includes(m) ? [] : tagNova() };
  const criar = () => { juntarTag(ed);
    const id = uid('Q'); fecharCamada();
    alterar((E) => {
      E.quadros.push({ id, nome: ed.nome.trim() || M.nome, m, tags: ed.tags, ord: proxOrd(E.quadros), cols: M.cols.map((nome, i) => ({ id: `c${i}`, nome, ...(M.fim && i === M.cols.length - 1 ? { fim: true } : {}) })) });
      if (m === 'checkins') HABITOS_PADRAO.forEach((h, i) => E.habitos.push({ id: uid('H'), q: id, ord: i + 1, ...h }));
      if (m === 'cv') E.curriculo.push({ id: uid('V'), q: id, s: 'versao', c: 'versao', ord: 1, nome: 'Geral', titulo: '', resumo: '', fora: [] });
    }, 'Quadro criado', { semDesenhar: true });
    setTimeout(() => { location.hash = `q-${id}`; render(); }, 60);
  };
  const f = formulario(M.nome, ed, () => `${campo('Nome do quadro', 'nome', ed.nome, `placeholder="${esc(M.nome)}"`)}${campoTags(ed)}<div class="pe"><button type="button" class="btn pri largo" data-f="criar">Criar quadro</button></div>`, { mudar: { ...mudarTags(ed, () => f), criar: () => { criar(); return false; } }, salvar: (inp) => { if (inp.dataset.k === 'novaTag') { juntarTag(ed); f.desenhar(); } else criar(); } });
  focar(f.corpo, 'input');
}
function ajustarQuadro(id) {
  const q = quadroDe(A.E, id); const M = MODELOS[q.m]; const ed = { ...clone(q), tags: [...(q.tags || [])] }; const livre = !M.mat && !['checkins', 'cv'].includes(q.m); const rot = q.m === 'treino' ? 'Divisões' : M.mat ? 'Quadrantes' : 'Colunas';
  const salvar = () => { juntarTag(ed);
    ed.cols = ed.cols.map((c) => ({ ...c, nome: c.nome.trim() })).filter((c) => c.nome); if (livre && !ed.cols.length) { toast(`Deixe pelo menos ${q.m === 'treino' ? 'uma divisão' : 'uma coluna'}`); ed.cols = clone(q.cols); f.desenhar(); return; }
    if (M.mat) ed.cols = q.cols.map((c, i) => ({ ...c, nome: ed.cols.find((x) => x.id === c.id)?.nome || q.cols[i].nome }));
    fecharCamada(); alterar((E) => { const x = quadroDe(E, id); if (!x) return; Object.assign(x, { nome: ed.nome.trim() || M.nome, tags: ed.tags, cols: ed.cols }); if (q.m === 'treino') for (const e of E.exercicios) if (e.q === id && !ed.cols.some((c) => c.id === e.c)) e.c = ed.cols[0].id; }, 'Quadro atualizado');
  };
  const f = formulario('Ajustar quadro', ed, () => `${campo('Nome', 'nome', ed.nome)}${campoTags(ed)}
    ${ed.cols.length || livre ? `<div class="gr"><span class="rot">${rot}</span>${ed.cols.map((c, i) => `<div class="li-ed"><input class="inp" data-k="cols.${i}.nome" value="${esc(c.nome)}" aria-label="Nome" autocomplete="off">${livre ? `${i ? `<button type="button" class="ib" data-f="sobe" data-v="${i}" aria-label="Mover para antes">${ic('cima')}</button>` : ''}<button type="button" class="ib" data-f="tira" data-v="${i}" aria-label="Remover">${ic('fechar')}</button>` : ''}</div>`).join('')}${livre ? `<button type="button" class="link" data-f="mais">${ic('mais')} Adicionar</button>` : ''}</div>` : ''}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir quadro</button></div>`, { salvar: (inp) => { if (inp.dataset.k === 'novaTag') { juntarTag(ed); f.desenhar(); } else salvar(); }, mudar: { ...mudarTags(ed, () => f),
    ok: () => { salvar(); return false; }, sobe: (i) => { i = +i; [ed.cols[i - 1], ed.cols[i]] = [ed.cols[i], ed.cols[i - 1]]; }, tira: (i) => { ed.cols.splice(+i, 1); },
    mais: () => { const c = { id: uid('c'), nome: '' }; const k = ed.cols.findIndex((x) => x.fim); if (k >= 0) ed.cols.splice(k, 0, c); else ed.cols.push(c); setTimeout(() => f.corpo.querySelector(`[data-k="cols.${ed.cols.indexOf(c)}.nome"]`).focus(), 0); },
    excluir: () => { confirmar('Excluir quadro', `Excluir "${q.nome}" e tudo o que está nele (${contagem(q)}${q.m === 'checkins' || q.m === 'treino' ? ', com o histórico' : ''})?`, 'Excluir quadro').then((s) => { if (!s) return; setTimeout(() => { fecharCamada(); setTimeout(() => { location.hash = 'quadros';
      alterar((E) => { const hs = new Set(E.habitos.filter((h) => h.q === id).map((h) => h.id)); E.checks = E.checks.filter((c) => !hs.has(c.h)); for (const c of ['itens', 'habitos', 'exercicios', 'sessoes', 'curriculo']) E[c] = E[c].filter((x) => x.q !== id); E.quadros = E.quadros.filter((x) => x.id !== id); }, 'Quadro excluído'); }, 60); }, 0); }); return false; },
  } });
}

// ------------------------------------------------------------------ check-ins
function marcarCheck(id, d) {
  const h = A.E.habitos.find((x) => x.id === id); const v = valorDia(A.E, h, d);
  if (h.un && (!h.passo || d !== hojeISO())) { valorCheck(h, d); return; }
  const n = h.un ? v + h.passo : v ? 0 : 1; if (n) navigator.vibrate?.(8);
  alterar((E) => gravarCheck(E, h, d, n), h.un ? `${h.nome}: ${num(n)} ${h.un}` : n ? `${h.nome} feito` : `${h.nome} desmarcado`); if (pilha.length) A.redesenharJanela?.();
}
function valorCheck(h, d) {
  const ed = { v: valorDia(A.E, h, d) || '' }; if (ed.v) ed.v = num(ed.v).replace(/\./g, '');
  const salvar = () => { const v = lerNum(ed.v); if (v === null && String(ed.v).trim()) { toast('Digite um número'); return; } fecharCamada(); alterar((E) => gravarCheck(E, h, d, v || 0), `${h.nome}: ${num(v || 0)} ${h.un}`); A.redesenharJanela?.(); };
  const f = formulario(`${h.nome} · ${diaCurto(d)}`, ed, () => `${campo(`Quantidade (${esc(h.un)})`, 'v', ed.v, NUMERO)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button></div>`, { salvar, mudar: { ok: () => { salvar(); return false; } } });
  setTimeout(() => f.corpo.querySelector('input')?.select(), 80);
}
function verHabito(id) {
  let ym = hojeISO().slice(0, 7); const h0 = hojeISO();
  const html = () => {
    const h = A.E.habitos.find((x) => x.id === id); if (!h) return ''; const seg = inicioSemana(h0); const [y, m] = ym.split('-').map(Number); const ini = inicioSemana(`${ym}-01`); const nd = new Date(y, m, 0).getDate(); const n = Math.ceil(((diaSemana(`${ym}-01`) + 6) % 7 + nd) / 7) * 7; const seq = semanasSeguidas(A.E, h, h0);
    const sem = Array.from({ length: 8 }, (_, i) => { const s = addDias(seg, -7 * (7 - i)); const x = semanaDe(A.E, h, s); const v = h.un ? x.soma : x.feitos; return { r: ddmm(s), v, t: num(v) }; }); const mil = sem.some((x) => x.v >= 10000); if (mil) for (const x of sem) x.t = num(Math.round(x.v / 100) / 10);
    return `<div style="--c:${cor(h.cor)}"><p class="rot">${h.un ? `${mil ? 'Mil ' : ''}${esc(h.un)} por semana` : 'Dias por semana'}${seq > 1 ? ` · ${seq} semanas seguidas na meta` : ''}</p>${barras(sem, cor(h.cor))}
      <div class="cal-topo"><button type="button" class="ib" data-f="mes" data-v="-1" aria-label="Mês anterior">${ic('esq')}</button><b>${MESES_LONGOS[m - 1]} de ${y}</b><button type="button" class="ib" data-f="mes" data-v="1" aria-label="Próximo mês" ${ym >= h0.slice(0, 7) ? 'disabled' : ''}>${ic('dir')}</button></div>
      <div class="cal-grade">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d) => `<span class="cal-sem">${d}</span>`).join('')}${Array.from({ length: n }, (_, i) => { const d = addDias(ini, i); if (d.slice(0, 7) !== ym) return '<span></span>'; const v = valorDia(A.E, h, d); return `<button type="button" class="cal-dia hb${cumpriu(h, v) ? ' on' : v ? ' meio' : ''}${d === h0 ? ' hoje' : ''}" data-f="dia" data-v="${d}" ${d > h0 ? 'disabled' : ''} aria-label="${ddmm(d)}: ${v ? num(v) + ' ' + esc(h.un) : 'não feito'}">${+d.slice(8)}</button>`; }).join('')}</div></div>
      <div class="pe"><button type="button" class="btn largo" data-f="editar">Editar hábito</button></div>`;
  };
  const f = formulario(A.E.habitos.find((x) => x.id === id).nome, {}, html, { aoFechar: () => { A.redesenharJanela = null; }, mudar: { mes: (v) => { ym = isoDe(new Date(+ym.slice(0, 4), +ym.slice(5) - 1 + +v, 1)).slice(0, 7); }, dia: (d) => { marcarCheck(id, d); }, editar: () => { fecharCamada(); editarHabito(A.E.habitos.find((x) => x.id === id)); return false; } } });
  A.redesenharJanela = () => f.desenhar();
}
function editarHabito(h) {
  const novo = !h.id; const ed = { nome: '', ic: 'alvo', cor: 'pri', un: '', meta: null, passo: null, vezes: 7, treino: false, ...clone(h) }; ed.tipo = ed.un ? 'q' : 's'; for (const k of ['meta', 'passo']) ed[k] = ed[k] ? num(ed[k]).replace(/\./g, '') : '';
  const salvar = () => {
    const nome = ed.nome.trim(); if (!nome) { toast('Dê um nome ao hábito'); return; } const q = ed.tipo === 'q'; if (q && !ed.un.trim()) { toast('Diga a unidade, como km ou min'); return; }
    fecharCamada(); alterar((E) => { let x = E.habitos.find((y) => y.id === h.id); if (!x) { x = { id: uid('H'), q: h.q, ord: proxOrd(E.habitos.filter((y) => y.q === h.q)) }; E.habitos.push(x); } Object.assign(x, { nome, ic: ed.ic, cor: ed.cor, un: q ? ed.un.trim() : '', meta: q ? lerNum(ed.meta) || null : null, passo: q ? lerNum(ed.passo) || null : null, vezes: +ed.vezes, treino: !q && !!ed.treino }); }, novo ? 'Hábito adicionado' : 'Hábito atualizado');
  };
  const f = formulario(novo ? 'Novo hábito' : 'Editar hábito', ed, () => `${campo('Nome', 'nome', ed.nome)}
    <div class="gr" role="group" aria-label="Ícone"><span class="rot">Ícone</span><div class="icones" style="--c:${cor(ed.cor)}">${['halter', 'corrida', 'bike', 'gota', 'livro', 'estudo', 'idioma', 'lapis', 'lua', 'sol', 'coracao', 'remedio', 'cafe', 'musica', 'casa', 'alvo'].map((i) => `<button type="button" class="${ed.ic === i ? 'on' : ''}" aria-pressed="${ed.ic === i}" aria-label="${i}" data-f="ic" data-v="${i}">${ic(i)}</button>`).join('')}</div><div class="cores">${Object.keys(CORES).map((c, i) => `<button type="button" class="${ed.cor === c ? 'on' : ''}" aria-pressed="${ed.cor === c}" aria-label="Cor ${i + 1}" data-f="cor" data-v="${c}" style="--c:${cor(c)}"></button>`).join('')}</div></div>
    ${chipsDe('Como marcar', [['s', 'Fiz ou não fiz'], ['q', 'Quantidade']], ed.tipo, 'tipo')}
    ${ed.tipo === 'q' ? `<div class="tres">${campo('Unidade', 'un', ed.un, 'placeholder="km, min, ml"')}${campo('Meta por dia', 'meta', ed.meta, NUMERO)}${campo('Soma por toque', 'passo', ed.passo, NUMERO)}</div><p class="dica">Sem valor por toque, o app pergunta a quantidade.</p>` : chipsDe('Ao concluir um treino', [['1', 'Marcar sozinho'], [null, 'Não marcar']], ed.treino ? '1' : null, 'treino')}
    ${chipsDe('Dias por semana', [1, 2, 3, 4, 5, 6, 7].map((n) => [n, String(n)]), +ed.vezes, 'vezes')}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button>${novo ? '' : `<div class="lk"><button type="button" class="link" data-f="sobe">${ic('cima')} Subir na lista</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir</button></div>`}</div>`, { salvar, mudar: {
    ok: () => { salvar(); return false; }, sobe: () => { subir('habitos', h); return false; },
    excluir: () => { fecharCamada(); alterar((E) => { E.habitos = E.habitos.filter((x) => x.id !== h.id); E.checks = E.checks.filter((c) => c.h !== h.id); }, 'Hábito e histórico excluídos'); return false; } } });
  if (novo) focar(f.corpo, 'input');
}
function subir(col, r) {
  alterar((E) => { const xs = E[col].filter((x) => x.q === r.q && x.c === r.c).sort(porOrd); const i = xs.findIndex((x) => x.id === r.id); if (i > 0) { [xs[i - 1], xs[i]] = [xs[i], xs[i - 1]]; xs.forEach((x, k) => { x.ord = k + 1; }); } }); toast('Subiu uma posição');
}

// ------------------------------------------------------------------ treino
function verExercicio(id) {
  const x = A.E.exercicios.find((y) => y.id === id); const hi = historico(A.E, id, x.q); if (!hi.length) { editarExercicio(x); return; }
  const rec = hi.reduce((m, y) => (melhorSerie([m.m, y.m]) === m.m ? m : y)); const comCarga = hi.some((y) => y.m[1]);
  const el = abrirCamada(`<p class="rot">${comCarga ? 'Maior carga por treino (kg)' : 'Mais repetições por treino'}</p>${barras(hi.slice(0, 8).reverse().map((y) => ({ r: ddmm(y.d), v: comCarga ? y.m[1] : y.m[0], t: num(comCarga ? y.m[1] : y.m[0]) })), cor('cartao'))}
    <p class="rec">Recorde: <b>${txtSerie(rec.m)}</b> em ${ddmm(rec.d)}</p><div class="hist">${hi.slice(0, 30).map((y) => `<div><span>${diaCurto(y.d)}</span><span>${txtSeries(y.s)}</span></div>`).join('')}</div><div class="pe"><button class="btn largo" data-ed>Editar exercício</button></div>`, { titulo: x.nome });
  el.querySelector('[data-ed]').onclick = () => { fecharCamada(); editarExercicio(x); };
}
function editarExercicio(x) {
  const novo = !x.id; const q = quadroDe(A.E, x.q); const ed = { nome: '', series: 3, reps: '10', carga: '', ...clone(x) }; ed.carga = ed.carga ? num(ed.carga).replace(/\./g, '') : '';
  const salvar = () => {
    const nome = ed.nome.trim(); if (!nome) { toast('Dê um nome ao exercício'); return; } fecharCamada();
    alterar((E) => { let y = E.exercicios.find((z) => z.id === x.id); if (!y) { y = { id: uid('X'), q: x.q, ord: 0 }; E.exercicios.push(y); } if (y.c !== ed.c) { y.c = ed.c; y.ord = proxOrd(E.exercicios.filter((z) => z !== y && z.q === y.q && z.c === y.c)); } Object.assign(y, { nome, series: Math.min(20, Math.max(1, Math.round(lerNum(ed.series) || 3))), reps: String(ed.reps).trim(), carga: lerNum(ed.carga) || 0 }); }, novo ? 'Exercício adicionado' : 'Exercício atualizado');
  };
  const f = formulario(novo ? 'Novo exercício' : 'Editar exercício', ed, () => `${campo('Nome', 'nome', ed.nome)}<div class="tres">${campo('Séries', 'series', ed.series, 'inputmode="numeric"')}${campo('Repetições', 'reps', ed.reps, 'placeholder="10 ou 8-12"')}${campo('Carga (kg)', 'carga', ed.carga, NUMERO)}</div>${chipsDe('Divisão', q.cols.map((c) => [c.id, c.nome]), ed.c, 'c')}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button>${novo ? '' : `<div class="lk"><button type="button" class="link" data-f="sobe">${ic('cima')} Subir na lista</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir</button></div>`}</div>`, { salvar, mudar: { ok: () => { salvar(); return false; }, sobe: () => { subir('exercicios', x); return false; }, excluir: () => { fecharCamada(); alterar((E) => { E.exercicios = E.exercicios.filter((y) => y.id !== x.id); }, 'Exercício excluído. Os treinos feitos continuam'); return false; } } });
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
      if (andamento) { for (const x of ex) { const y = E.exercicios.find((z) => z.id === x.e); if (y) y.carga = melhorSerie(x.s)[1]; } for (const h of E.habitos) if (h.treino && !valorDia(E, h, T.d)) gravarCheck(E, h, T.d, 1); }
    }, andamento ? `${T.div} registrado${recs.length ? ` · recorde em ${recs.map((r) => r.nome).join(', ')}` : ''}` : 'Treino atualizado'); };
    setTimeout(fechar, todas ? 40 : 0);
  };
  const f = formulario(T.div, T, () => `<div class="chips"><button type="button" class="chip" data-f="dia">${ic('cal')} ${diaCurto(T.d)}</button></div>${T.ex.map((x, i) => `<section class="exe"><h3>${esc(x.nome)}</h3>${x.ant ? `<small>${esc(x.ant)}</small>` : ''}${x.s.map((s, j) => `<div class="serie${s.ok ? ' ok' : ''}"><span>${j + 1}</span><input class="inp" ${NUMERO} data-k="ex.${i}.s.${j}.r" value="${esc(s.r)}" aria-label="${esc(x.nome)}, série ${j + 1}, repetições" autocomplete="off"><em>rep.</em><input class="inp" ${NUMERO} data-k="ex.${i}.s.${j}.k" value="${esc(s.k)}" aria-label="${esc(x.nome)}, série ${j + 1}, carga em kg" autocomplete="off"><em>kg</em><button type="button" class="cx${s.ok ? ' on' : ''}" data-f="feita" data-v="${i}.${j}" aria-pressed="${!!s.ok}" aria-label="Série ${j + 1} feita"><i>${ic('ok')}</i></button></div>`).join('')}<div class="lk"><button type="button" class="link" data-f="mais" data-v="${i}">${ic('mais')} Série</button>${x.s.length > 1 ? `<button type="button" class="link" data-f="menos" data-v="${i}">Tirar série</button>` : ''}</div></section>`).join('')}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">${andamento ? 'Concluir treino' : 'Salvar'}</button><button type="button" class="link neg" data-f="excluir">${ic('lixo')} ${andamento ? 'Descartar treino' : 'Excluir treino'}</button></div>`, { larga: true, aoFechar: () => { guardar(); if (!fim) render(); }, mudar: {
    ok: () => { concluirT(); return false; }, dia: (v, b) => { abrirCalendario(b, T.d, (d) => { f.ler(); T.d = d; f.desenhar(); guardar(); }, hojeISO()); return false; },
    feita: (v) => { const [i, j] = v.split('.'); const s = T.ex[i].s[j]; s.ok = !s.ok; if (s.ok) navigator.vibrate?.(8); guardar(); }, mais: (i) => { const s = T.ex[i].s; s.push({ ...s[s.length - 1], ok: !andamento }); guardar(); }, menos: (i) => { T.ex[i].s.pop(); guardar(); },
    excluir: () => { confirmar(andamento ? 'Descartar treino' : 'Excluir treino', andamento ? 'Descartar o que foi preenchido neste treino?' : `Excluir ${T.div} de ${ddmm(T.d)} do histórico?`, andamento ? 'Descartar' : 'Excluir').then((s) => { if (!s) return; fim = true; setTimeout(() => { if (andamento) { A.treino = null; Local.gravar('treino', null); fecharCamada(); render(); } else { fecharCamada(); alterar((E) => { E.sessoes = E.sessoes.filter((y) => y.id !== T.id); }, 'Treino excluído'); } }, 0); }); return false; },
  } });
  let tm; f.corpo.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { f.ler(); guardar(); }, 500); });
  A.salvarAberto = () => { if (pilha.includes(f.el)) { f.ler(); guardar(); } };
}

// ------------------------------------------------------------------ OneDrive: situação e escolha da pasta
const nomePasta = (p) => (p ? p.split('/').join(' › ') : 'Raiz do OneDrive');
function verOneDrive(voltar) {
  if (!Nuvem.ativo()) { Nuvem.entrar(false); return; }
  let foi = false; const u = A.sinc.ultimo ? new Date(A.sinc.ultimo) : null;
  const el = abrirCamada(`<div class="hist od"><div><span>Pasta</span><span>${esc(nomePasta(Nuvem.pasta()))}</span></div><div><span>Arquivos</span><span>financas.json e notas.json</span></div>${Nuvem.cfg.usuario ? `<div><span>Conta</span><span>${esc(Nuvem.cfg.usuario)}</span></div>` : ''}${u ? `<div><span>Última vez</span><span>${diaCurto(isoDe(u))} às ${pad2(u.getHours())}:${pad2(u.getMinutes())}</span></div>` : ''}</div>
    <div class="pe"><button class="btn pri largo" data-p>Mudar pasta</button><button class="btn largo" data-s>Sincronizar agora</button></div>`, { titulo: 'OneDrive', aoFechar: () => { if (voltar && !foi) setTimeout(() => location.assign('../financas/#sync'), 60); } });
  el.querySelector('[data-p]').onclick = () => { foi = true; fecharCamada(); escolherPasta(voltar); };
  el.querySelector('[data-s]').onclick = () => { fecharCamada(); if (!voltar) sincronizar(); };
}
function escolherPasta(voltar) {
  let p = Nuvem.pasta().split('/').slice(0, -1).join('/'); let lista = null; let erro = ''; let ocupado = false; let vez = 0; let aviso = '';
  const el = abrirCamada('', { titulo: 'Escolher pasta', aoFechar: () => { if (voltar) setTimeout(() => location.assign('../financas/#sync'), 60); } }); const corpo = el.querySelector('.fcorpo');
  const desenhar = () => {
    const atual = p === Nuvem.pasta();
    corpo.innerHTML = `<div class="onde">${p ? `<button class="ib" data-sobe aria-label="Pasta de cima">${ic('voltar')}</button>` : ''}<b>${esc(nomePasta(p))}</b></div>
      ${erro ? `<p class="txt neg">${esc(erro)}</p><button class="btn" data-de-novo>Tentar de novo</button>` : !lista ? '<p class="txt">Carregando pastas…</p>' : `<div class="pastas">${lista.pastas.map((n, i) => `<button class="item sozinho" data-i="${i}">${ic('pasta')}<span class="tx"><b>${esc(n)}</b>${(p ? p + '/' : '') + n === Nuvem.pasta() ? '<small>pasta atual</small>' : ''}</span>${ic('dir')}</button>`).join('') || '<p class="txt">Não há outras pastas aqui dentro.</p>'}</div>`}
      ${aviso ? `<p class="txt neg" role="alert">${esc(aviso)}</p>` : ''}<div class="pe"><button class="btn pri largo" data-usar ${!lista || atual || ocupado ? 'disabled' : ''}>${ocupado ? 'Mudando…' : atual ? 'Já é a pasta atual' : `Usar ${p ? `"${esc(p.split('/').pop())}"` : 'a raiz'}`}</button><button class="link" data-nova ${!lista || ocupado ? 'disabled' : ''}>${ic('mais')} Nova pasta aqui</button></div>`;
    corpo.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => ir((p ? p + '/' : '') + lista.pastas[+b.dataset.i]); });
    const lig = (s, f) => { const b = corpo.querySelector(s); if (b) b.onclick = f; };
    lig('[data-sobe]', () => ir(p.split('/').slice(0, -1).join('/'))); lig('[data-de-novo]', () => ir(p)); lig('[data-usar]', usar); lig('[data-nova]', nova);
  };
  const ir = async (novo) => { if (ocupado) return; p = novo; lista = null; erro = ''; aviso = ''; const v = ++vez; desenhar(); try { const l = await Nuvem.pastas(p); if (v === vez) lista = l; } catch (e) { if (v === vez) erro = e.codigo === 'entrar' ? 'Entre no OneDrive de novo.' : `Não consegui listar: ${e.message}.`; } if (v === vez) desenhar(); };
  const nova = () => {
    const ed = { n: '' }; const criar = async () => { const n = ed.n.trim(); if (!n) return; fecharCamada(); try { await Nuvem.criarPasta(p, n); await ir((p ? p + '/' : '') + n); } catch (e) { toast(`Não criei a pasta: ${e.message}`); } };
    const f = formulario('Nova pasta', ed, () => `${campo('Nome da pasta', 'n', ed.n)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Criar pasta</button></div>`, { salvar: criar, mudar: { ok: () => { criar(); return false; } } }); focar(f.corpo, 'input');
  };
  const usar = async () => {
    if (ocupado || emCurso) { if (emCurso) toast('Sincronizando: tente de novo em instantes'); return; }
    ocupado = true; emCurso = true; aviso = ''; desenhar(); let feito = false;
    try {
      const tem = await Nuvem.conferirDestino(p); const ruim = tem.find((x) => !x.ok);
      if (ruim) throw new Error(`essa pasta já tem um ${ruim.nome} que não é deste app. Escolha outra ou crie uma nova`);
      if (!tem.length || await confirmar('Juntar os dados', `Essa pasta já tem ${tem.map((x) => x.nome).join(' e ')}. O que está lá será juntado com os seus dados de agora.`, 'Juntar e usar esta pasta')) { await Nuvem.mudarPasta(p); feito = true; }
    } catch (e) { aviso = `Não mudei a pasta: ${e.codigo === 'entrar' ? 'entre no OneDrive de novo' : e.message}.`; }
    ocupado = false; emCurso = false;
    if (!feito) { desenhar(); return; }
    A.viuPasta = Date.now(); Local.gravar('ultimoBackup', null); setTimeout(() => { if (pilha.includes(el)) fecharCamada(); if (!voltar) { toast(`Pronto: seus dados agora ficam em ${nomePasta(p)}`); sincronizar(); } }, 60);
  };
  ir(p);
}

// ------------------------------------------------------------------ cliques
const AC = {
  ...AC_CV,
  fechar: () => fecharCamada(), desfazer: () => { const f = acaoDesfazer; document.querySelector('.toast')?.remove(); if (f) f(); A.redesenharJanela?.(); }, entrar: () => Nuvem.entrar(false), sincronizar, onedrive: () => verOneDrive(false),
  ir: (d) => { location.hash = d.v; }, 'novo-quadro': novoQuadro, ajustar: (d) => ajustarQuadro(d.id), tag: (d) => { A.tag = d.v && d.v !== A.tag ? d.v : null; try { localStorage.setItem('notas:tag', A.tag || ''); } catch { /* */ } render(); }, tags: editarTags,
  adicionar: (d) => { const q = quadroAberto(); if (!q) abrirCartao({ d: rota() === 'hoje' ? hojeISO() : null }); else if (q.m === 'cv') novoItemCv(q); else if (q.m === 'checkins') editarHabito({ q: q.id }); else if (q.m === 'treino') { if (q.cols.length) editarExercicio({ q: q.id, c: q.cols.some((c) => c.id === A.div[q.id]) ? A.div[q.id] : proximaDivisao(A.E, q) }); } else abrirCartao({ q: q.id, c: d.c || q.cols[0]?.id }); },
  abrir: (d) => { const t = A.E.itens.find((x) => x.id === d.id); if (t) abrirCartao({ ...t, c: t.q ? colDe(quadroDe(A.E, t.q), t) : null }); },
  concluir: (d) => { const t = A.E.itens.find((x) => x.id === d.id); if (!t) return; const ok = !t.ok; if (ok) navigator.vibrate?.(8); alterar((E) => concluir(E, E.itens.find((x) => x.id === d.id), ok), ok ? 'Concluído' : 'Reaberto'); },
  check: (d) => marcarCheck(d.id, hojeISO()), dia: (d) => marcarCheck(d.id, d.d), habito: (d) => verHabito(d.id), exercicio: (d) => verExercicio(d.id), div: (d) => { A.div[quadroAberto().id] = d.v; render(); },
  iniciar: (d) => { const q = quadroAberto(); if (A.treino) { toast(`${A.treino.div} ainda está em andamento`); fazerTreino(A.treino, true); } else iniciarTreino(q, d.v); }, retomar: () => fazerTreino(A.treino, true),
  sessao: (d) => { const s = A.E.sessoes.find((x) => x.id === d.id); fazerTreino({ ...clone(s), ex: s.ex.map((x) => ({ e: x.e, nome: x.nome, s: x.s.map((y) => ({ r: num(y[0]), k: y[1] ? num(y[1]).replace(/\./g, '') : '', ok: true })) })) }, false); },
  'ver-feitos': () => { A.todosFeitos = true; render(); }, 'ver-sessoes': () => { A.todasSessoes = true; render(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.tagName === 'A') e.preventDefault(); AC[b.dataset.a]?.(b.dataset); });
document.addEventListener('input', (e) => { if (e.target.id === 'busca') { A.busca = e.target.value; document.getElementById('res').innerHTML = resultados(); } });

// arrastar cartões no PC
let pego = null;
document.addEventListener('dragstart', (e) => { const c = e.target.closest?.('[data-cartao]'); if (!c) return; pego = c.dataset.cartao; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); setTimeout(() => c.classList.add('pego'), 0); });
document.addEventListener('dragover', (e) => { const c = pego && e.target.closest?.('[data-col]'); if (!c) return; e.preventDefault(); document.querySelectorAll('.col.alvo').forEach((x) => x !== c && x.classList.remove('alvo')); c.classList.add('alvo'); });
document.addEventListener('dragend', () => { pego = null; document.querySelectorAll('.pego,.alvo').forEach((x) => x.classList.remove('pego', 'alvo')); });
document.addEventListener('drop', (e) => {
  const c = pego && e.target.closest?.('[data-col]'); if (!c) return; e.preventDefault(); const id = pego; pego = null; const q = quadroAberto();
  const prox = [...c.querySelectorAll('[data-cartao]')].find((x) => x.dataset.cartao !== id && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2)?.dataset.cartao;
  alterar((E) => { const t = E.itens.find((x) => x.id === id); const xs = E.itens.filter((x) => x !== t && x.q === q.id && colDe(q, x) === c.dataset.col).sort(porOrd); const i = prox ? xs.findIndex((x) => x.id === prox) : xs.length; const a = xs[i - 1]?.ord || 0; const b = xs[i]?.ord; if (t.c !== c.dataset.col) moverCartao(E, t, q.id, c.dataset.col); t.ord = b === undefined ? a + 1 : (a + b) / 2; }, null);
});

// ------------------------------------------------------------------ início
window.addEventListener('popstate', () => { if (ignorarPop) { ignorarPop--; return; } if (pilha.length) { fecharCamada(true); if (pilha.length) history.pushState({ camada: true }, ''); } else render(); });
window.addEventListener('hashchange', () => { if (!pilha.length) render(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.salvarAberto?.(); return; } if (!pilha.length) render(); if (Nuvem.ativo()) sincronizar(); });
window.addEventListener('pagehide', () => A.salvarAberto?.());
window.addEventListener('online', () => { if (Nuvem.ativo()) sincronizar(); });
setInterval(() => { if (!document.hidden && !pilha.length && Nuvem.ativo()) sincronizar(); }, 120000);
async function iniciar() {
  const est = await BancoLogin.ler('estado'); const tema = est?.config?.tema; if (tema === 'claro' || tema === 'escuro') document.documentElement.dataset.tema = tema; // mesmo tema do Finanças
  try { A.tag = localStorage.getItem('notas:tag') || null; } catch { /* */ }
  const salvo = await Local.ler('estado'); A.E = normalizar(salvo || (typeof exemplo === 'function' ? exemplo() : null)); A.treino = (await Local.ler('treino')) || null; A.sinc.ultimo = (await Local.ler('ultimaSinc')) || null; A.sinc.pendente = !!(await Local.ler('pendente'));
  await Nuvem.carregar(); render();
  if (location.hash === '#novo') { history.replaceState(null, '', '#hoje'); render(); abrirCartao({}); }
  if (location.hash === '#onedrive') { history.replaceState(null, '', '#hoje'); render(); verOneDrive(true); } // veio do Finanças: ao fechar, volta para lá
  if ('serviceWorker' in navigator && location.protocol === 'https:' && typeof exemplo !== 'function') navigator.serviceWorker.register('../sw.js').catch(() => {});
  if (Nuvem.ativo()) sincronizar();
  else if (Nuvem.configurado() && navigator.onLine && !Nuvem.cfg.saiu && !pilha.length && !sessionStorage.getItem('od:tentou')) { sessionStorage.setItem('od:tentou', '1'); Nuvem.entrar(true); }
}
iniciar();
