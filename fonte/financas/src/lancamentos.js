// =====================================================================================
//  Lançamentos: busca, filtros, ordenação, agrupamento, categorização rápida e seleção em lote
//  A.ui.filtro: mes ('' = todos), tipos, sit, cats, onde, tags, min, max, busca. Ordem e agrupamento ficam em localStorage.
// =====================================================================================
const ORDENS = { recentes: 'mais recentes', antigos: 'mais antigos', maior: 'maior valor', menor: 'menor valor', nome: 'nome (A a Z)' };
const GRUPOS = { dia: 'por dia', categoria: 'por categoria', onde: 'por conta ou cartão', nada: 'sem agrupar' };
const SITS = { semcat: ['sem categoria', 'tag'], atrasados: ['atrasados', 'relogio'], apagar: ['a pagar ou receber', 'ampulheta'], congelados: ['congelados', 'floco'] };
const COM_CAT = ['entrada', 'saida', 'diario', 'cartao'];
const TIPO_CURTO = { entrada: 'entradas', saida: 'saídas', diario: 'diários', cartao: 'cartão', economia: 'economias' };
const LcVista = (() => { let v = {}; try { v = JSON.parse(localStorage.getItem('fin:lanc')) || {}; } catch { /* */ } return { ordem: ORDENS[v.ordem] ? v.ordem : 'recentes', grupo: GRUPOS[v.grupo] ? v.grupo : 'dia' }; })();
const guardarVista = () => { try { localStorage.setItem('fin:lanc', JSON.stringify(LcVista)); } catch { /* */ } };
const filtroNovo = (mes, x = {}) => ({ mes, tipos: [], sit: '', cats: [], onde: [], tags: [], min: '', max: '', busca: '', abertos: [], ...x });
/** O filtro da tela. Vir por um atalho (#lancamentos?...) começa um filtro novo; mudar à mão depois vale até o próximo atalho. */
function filtroLanc() {
  const q = new URLSearchParams(location.hash.split('?')[1] || ''); const chave = q.toString();
  if (!A.ui.filtro.tipos || (chave && A.ui.filtro._q !== chave)) {
    A.ui.filtro = filtroNovo(chave ? q.get('mes') || '' : ymDe(A.hoje), { _q: chave, tipos: q.get('tipo') ? [q.get('tipo')] : [], sit: SITS[q.get('f')] ? q.get('f') : '', busca: q.get('q') || '' });
  }
  return A.ui.filtro;
}
const ondeId = (l) => (['cartao', 'fatura'].includes(l.tipo) ? `c:${l.cartao_id}` : l.porquinho_id ? `p:${l.porquinho_id}` : `b:${l.conta_id || A.C.principal}`);
const ondeNome = (k) => ({ c: nomeCartao, p: nomePq, b: nomeConta }[k[0]])(k.slice(2));
const semCat = (l) => COM_CAT.includes(l.tipo) && !l.categoria && !l.pagador;
const numF = (v) => { const n = v === '' || v == null ? NaN : lerNumero(v); return Number.isNaN(n) ? null : n; };
const todosLanc = () => [...A.C.todos.filter((l) => (!l.virtual || l.auto) && !l.prevista && !(l.congelado)), ...A.E.lancamentos.filter((l) => !l.cancelado && l.congelado)];
function filtrarLanc(f = filtroLanc()) {
  let L = todosLanc(); f._fora = 0;
  if (f.mes) L = L.filter((l) => ymDe(l.data) === f.mes);
  const tipos = new Set(f.tipos); if (tipos.has('economia')) tipos.add('resgate');
  if (tipos.size) L = L.filter((l) => tipos.has(l.tipo));
  if (f.sit === 'semcat') L = L.filter(semCat); else if (f.sit === 'atrasados') L = L.filter((l) => l._atrasado); else if (f.sit === 'apagar') L = L.filter((l) => !l._pago && l.tipo !== 'cartao'); else if (f.sit === 'congelados') L = L.filter((l) => l.congelado);
  if (f.cats.length) L = L.filter((l) => f.cats.includes(catDe(l)));
  if (f.onde.length) L = L.filter((l) => f.onde.includes(ondeId(l)) || (l.tipo === 'transferencia' && f.onde.includes(`b:${l.conta_destino_id}`)));
  if (f.tags.length) L = L.filter((l) => (l.tags || []).some((t) => f.tags.includes(t)));
  const mi = numF(f.min); const ma = numF(f.max); if (mi !== null) L = L.filter((l) => Number(l.valor) >= mi - 0.001); if (ma !== null) L = L.filter((l) => Number(l.valor) <= ma + 0.001);
  // cada palavra da busca precisa aparecer em algum lugar: descrição, categoria, conta, #tag, observação ou valor
  const pals = f.busca.trim().split(/\s+/).filter(Boolean);
  if (pals.length) L = L.filter((l) => { const tx = norm(`${l.descricao || ''} ${l.nome_banco || ''} ${l.categoria || ''} ${ondeDe(l)} ${l.obs || ''}`); const tg = (l.tags || []).map((t) => t.toLowerCase()); const vl = `${l.valor} ${fmtNum.format(Number(l.valor) || 0)}`; return pals.every((p) => (p[0] === '#' ? tg.some((t) => t.includes(p.slice(1).toLowerCase())) : (norm(p) && tx.includes(norm(p))) || tg.some((t) => t.includes(p.toLowerCase())) || (/\d/.test(p) && (vl.includes(p) || vl.replace(/\./g, '').includes(p))))); });
  if (!f.mes && !pals.length && !f.sit && !f.fut) { const fim = fimDoMes(ymDe(A.hoje)); const n = L.length; L = L.filter((l) => l.data <= fim); f._fora = n - L.length; }
  const recente = (a, b) => b.data.localeCompare(a.data) || (b.criado || b.upd || '').localeCompare(a.criado || a.upd || ''); const v = (l) => Number(l.valor) || 0;
  return L.sort({ recentes: recente, antigos: (a, b) => -recente(a, b), maior: (a, b) => v(b) - v(a) || recente(a, b), menor: (a, b) => v(a) - v(b) || recente(a, b), nome: (a, b) => (a.descricao || '').localeCompare(b.descricao || '', 'pt-BR') || recente(a, b) }[LcVista.ordem]);
}
const nFiltros = (f) => f.tipos.length + (f.sit ? 1 : 0) + f.cats.length + f.onde.length + f.tags.length + (numF(f.min) !== null || numF(f.max) !== null ? 1 : 0);
const saldoDe = (L) => arred(L.reduce((a, l) => a + (TIPOS[l.tipo]?.sinal || 0) * (Number(l.valor) || 0), 0));

function telaLancamentos() {
  const f = filtroLanc();
  return `<header class="topo"><button class="ib" data-voltar aria-label="Voltar">${ic('voltar')}</button>
      ${pc() ? `<div class="meio"><button class="ib" data-lc="mes" data-d="-1" aria-label="Mês anterior">${ic('esq')}</button><button class="lc-mes" data-mn="0" id="lc-mes">${rotMes(f)}</button><button class="ib" data-lc="mes" data-d="1" aria-label="Próximo mês">${ic('dir')}</button></div>` : '<h1>lançamentos</h1>'}
      <a class="ib" href="#repeticoes" aria-label="Repetições">${ic('repete')}</a></header>
    <div class="lc-topo"><label class="lc-busca">${ic('busca')}<input data-lbusca enterkeyhint="search" placeholder="nome, categoria, #tag ou valor" aria-label="Buscar lançamentos" value="${esc(f.busca)}"><button class="lc-x" data-lc="limpar-busca" aria-label="Limpar busca"${f.busca ? '' : ' hidden'}>${ic('fechar')}</button></label></div>
    <div id="lc-corpo">${corpoLanc()}</div>${barraSel()}`;
}
const rotMes = (f) => `${f.mes ? mesCurto(f.mes) : 'todos os meses'}${ic('baixo', 'mini')}`;
function atualizarLanc() {
  const c = document.getElementById('lc-corpo'); if (!c) return; const x = c.querySelector('.lc-chips')?.scrollLeft || 0;
  const f = filtroLanc(); c.innerHTML = corpoLanc(); const n = c.querySelector('.lc-chips'); if (n) n.scrollLeft = x;
  const lm = document.getElementById('lc-mes'); if (lm) lm.innerHTML = rotMes(f); Mes.desenhar(); document.querySelector('.lc-x').hidden = !f.busca;
  document.querySelector('.lc-barra')?.remove(); document.getElementById('raiz').insertAdjacentHTML('beforeend', barraSel());
}
function corpoLanc() {
  const f = filtroLanc(); const L = filtrarLanc(f); const lim = f.limite || 150; const sel = A.ui.sel;
  const noMes = todosLanc().filter((l) => !f.mes || ymDe(l.data) === f.mes); const nSem = noMes.filter((l) => semCat(l) && (f.mes || l.data <= fimDoMes(ymDe(A.hoje)))).length; const nAtr = todosLanc().filter((l) => l._atrasado).length;
  const chip = (on, attr, html) => `<button class="lc-chip${on ? ' on' : ''}" ${attr} aria-pressed="${!!on}">${html}</button>`;
  const sit = (k, n) => (n || f.sit === k ? chip(f.sit === k, `data-lc="sit" data-v="${k}"`, `${ic(SITS[k][1])}${SITS[k][0]} <b>${n}</b>`) : '');
  const chips = `${sit('atrasados', nAtr)}${sit('semcat', nSem)}${Object.keys(TIPO_CURTO).map((t) => chip(f.tipos.includes(t), `data-lc="tipo" data-v="${t}"`, `${dotTipo(t)}${TIPO_CURTO[t]}`)).join('')}`;
  // o que foi escolhido na janela de filtros e não aparece nos botões acima: um toque tira
  const tira = (attr, t) => `<button class="lc-chip on tira" ${attr} aria-label="Tirar filtro ${esc(t)}">${esc(t)}${ic('fechar')}</button>`; const mi = numF(f.min); const ma = numF(f.max);
  const ativos = [...(f.sit && !['atrasados', 'semcat'].includes(f.sit) ? [tira(`data-lc="sit" data-v="${f.sit}"`, SITS[f.sit][0])] : []), ...f.tipos.filter((t) => !TIPO_CURTO[t]).map((t) => tira(`data-lc="tipo" data-v="${t}"`, TIPOS[t].plural)),
    ...f.cats.map((c) => tira(`data-lc="cats" data-v="${esc(c)}"`, c)), ...f.onde.map((o) => tira(`data-lc="onde" data-v="${esc(o)}"`, ondeNome(o))), ...f.tags.map((t) => tira(`data-lc="tags" data-v="${esc(t)}"`, `#${t}`)),
    ...(mi !== null || ma !== null ? [tira('data-lc="sem-valor"', mi !== null && ma !== null ? `${brl(mi)} a ${brl(ma)}` : mi !== null ? `a partir de ${brl(mi)}` : `até ${brl(ma)}`)] : [])];
  const meus = soMinhas(L.filter((l) => !l._deles)); const Lm = meus.length ? meus : L; const entrou = somaV(Lm.filter((l) => l.tipo === 'entrada')); const gastou = somaV(Lm.filter((l) => ['saida', 'diario', 'cartao'].includes(l.tipo)));
  const n = nFiltros(f); const vis = L.slice(0, lim); const porData = ['recentes', 'antigos'].includes(LcVista.ordem);
  let lista;
  if (!L.length) lista = `<div class="vazio"><div class="ic">${ic('busca')}</div>Nada encontrado${f.mes ? ` em ${mesNome(f.mes)}` : ''}.<br><br>${n || f.busca ? '<button class="btn" data-lc="limpar">Limpar busca e filtros</button>' : '<button class="btn pri" data-a="adicionar">Adicionar lançamento</button>'}</div>`;
  else if (LcVista.grupo === 'categoria' || LcVista.grupo === 'onde') {
    const m = new Map(); for (const l of L) { const k = LcVista.grupo === 'onde' ? ondeId(l) : COM_CAT.includes(l.tipo) ? catDe(l) : TIPOS[l.tipo].plural; if (!m.has(k)) m.set(k, []); m.get(k).push(l); }
    lista = [...m].map(([k, ls]) => ({ k, ls, v: saldoDe(ls) })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).map(({ k, ls, v }) => {
      const ab = !!sel || f.abertos.includes(k); const vi = LcVista.grupo === 'onde' ? { ic: { c: 'cartao', p: 'porco', b: 'banco' }[k[0]], cor: '#7D92B5' } : k === 'economias' || k === 'resgates' || k === 'rendimentos' ? { ic: 'porco', cor: '#2F9F94' } : k === TIPOS.fatura.plural ? { ic: 'cartao', cor: '#8A75CC' } : k === TIPOS.transferencia.plural ? { ic: 'transferir', cor: '#7D92B5' } : visualCat(k); const q = f[`l:${k}`] || 60;
      return `<div class="lista lc-grupo"><button class="item lc-cab" data-lc="abrir" data-v="${esc(k)}" aria-expanded="${ab}"><span class="cat-ic" style="--c:${vi.cor}">${ic(vi.ic)}</span><span class="tx"><b>${esc(LcVista.grupo === 'onde' ? ondeNome(k) : k)}</b><small>${ls.length} lançamento${ls.length > 1 ? 's' : ''}</small></span><span class="vl">${brlSinal(v)}</span>${ic(ab ? 'cima' : 'baixo', 'mini')}</button>${ab ? ls.slice(0, q).map((l) => linhaL(l, true)).join('') + (ls.length > q ? `<button class="item lc-mais" data-lc="mais-grupo" data-v="${esc(k)}">mostrar mais ${ls.length - q}</button>` : '') : ''}</div>`;
    }).join('');
  } else if (LcVista.grupo === 'dia' && porData) {
    const m = new Map(); for (const l of vis) { if (!m.has(l.data)) m.set(l.data, []); m.get(l.data).push(l); }
    lista = [...m].map(([d, ls]) => `<div class="grupo-dia"><span>${d === A.hoje ? 'hoje' : d === addDias(A.hoje, -1) ? 'ontem' : SEMANA[diaSemana(d)]}, ${f.mes ? ddmm(d) : ddmmaa(d)}</span><span>${brlSinal(saldoDe(ls))}</span></div><div class="lista">${ls.map((l) => linhaL(l)).join('')}</div>`).join('');
  } else lista = `<div class="lista">${vis.map((l) => linhaL(l, true)).join('')}</div>`;
  const pagina = ['dia', 'nada'].includes(LcVista.grupo);
  const tudo = `${lista}${pagina && L.length > lim ? '<div class="acoes"><button class="btn" data-lc="mais">Mostrar mais</button></div>' : ''}
    ${f._fora ? `<div class="acoes"><button class="btn mini" data-lc="futuros">mostrar também os ${f._fora} dos próximos meses</button></div>` : ''}`;
  return `<div class="lc-chips">${chips}</div>${ativos.length || n > 1 ? `<div class="lc-ativos">${ativos.join('')}${n > 1 ? '<button class="link-p" data-lc="limpar">limpar tudo</button>' : ''}</div>` : ''}
    <div class="lc-acoes"><button class="lc-bt${n ? ' on' : ''}" data-lc="filtros">${ic('filtro')}filtros${n ? ` <b>${n}</b>` : ''}</button><button class="lc-bt" data-lc="ordem" aria-label="Ordenar e agrupar">${ic('ordem')}<span>${ORDENS[LcVista.ordem]}</span></button>${sel ? '' : `<button class="lc-bt" data-lc="selecionar">${ic('check')}selecionar</button>`}<span class="esp"></span>${botaoOlho()}</div>
    <div class="lc-res"><b>${L.length} lançamento${L.length === 1 ? '' : 's'}</b>${entrou ? `<span>entrou <b class="pos">${brl(entrou)}</b></span>` : ''}${gastou ? `<span>gastou <b>${brl(gastou)}</b></span>` : ''}</div>
    ${f.sit === 'atrasados' && L.length > 1 && !sel ? `<div class="acoes"><button class="btn mini" data-a="pagar-todos">${ic('ok')} marcar atrasados como pagos</button></div>` : ''}
    ${larguraUtil() < 1040 ? tudo : `<div class="lc-duas"><section>${tudo}</section><aside>${painelLanc(f)}</aside></div>`}`;
}
/** Ao lado da lista, em tela larga: gasto por categoria e por conta ou cartão do que está filtrado. Tocar filtra; tocar de novo tira. */
function painelLanc(f) {
  const base = filtrarLanc({ ...f, cats: [], onde: [] }).filter((l) => ['saida', 'diario', 'cartao'].includes(l.tipo)).map(minhaParte); if (!base.length) return '';
  const so = (k) => (f[k].length ? base.filter((l) => f[k].includes(k === 'cats' ? catDe(l) : ondeId(l))) : base);
  const linha = (k, v, on, cor, ico, nome, valor, p) => `<button class="item lc-pn${on ? ' on' : ''}" data-lc="${k}" data-v="${esc(v)}" aria-pressed="${on}" style="--c:${cor}"><span class="cat-ic">${ic(ico)}</span><span class="tx"><b>${esc(nome)}</b><span class="trilho"><i style="width:${Math.max(1, p * 100)}%"></i></span></span><span class="vl">${brl(valor)}<small>${pctTxt(p)}</small></span></button>`;
  const cats = agruparCats(so('onde')); const m = new Map(); for (const l of so('cats')) m.set(ondeId(l), (m.get(ondeId(l)) || 0) + (Number(l.valor) || 0)); const tot = [...m.values()].reduce((a, v) => a + v, 0) || 1;
  const bloco = (t, h) => (h ? `<div class="sec">${t}</div><div class="lista">${h}</div>` : '');
  return bloco('gasto por categoria', cats.map((c) => { const v = visualCat(c.categoria); return linha('cats', c.categoria, f.cats.includes(c.categoria), v.cor, v.ic, c.categoria, c.valor, c.p); }).join(''))
    + bloco('por conta ou cartão', [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => linha('onde', k, f.onde.includes(k), k[0] === 'c' ? corDoCartao(k.slice(2)) : '#4E86B8', { c: 'cartao', p: 'porco', b: 'banco' }[k[0]], ondeNome(k), arred(v), v / tot)).join(''));
}
/** Linha com o ícone da categoria (toque nele para trocar) e a letra do tipo no canto. No modo de seleção, vira caixa de marcar. */
function linhaL(l, mostrarData) {
  const sel = A.ui.sel; const real = !l.virtual; const v = visualCat(catDe(l)); const temCat = COM_CAT.includes(l.tipo) && real;
  let h = linhaLanc(l, { mostrarData });
  if (sel && real) { const on = sel.has(l.id); return h.replace(bolinha(l.tipo), `<span class="lc-cx${on ? ' on' : ''}">${on ? ic('check') : ''}</span>`).replace(`data-editar="${esc(l.id)}"`, `data-lc="marcar" data-id="${esc(l.id)}" aria-pressed="${on}"`); }
  if (temCat) h = h.replace(bolinha(l.tipo), `<span class="cat-ic lc-cat${l.categoria ? '' : ' vazia'}" style="--c:${v.cor}" data-lc="cat" data-id="${esc(l.id)}" role="button" aria-label="${l.categoria ? 'Trocar categoria' : 'Dar uma categoria'}" data-dica="${l.categoria ? 'trocar categoria' : 'dar uma categoria'}">${ic(v.ic)}${dotTipo(l.tipo)}</span>`);
  return h;
}

// ------------------------------------------------------------------ filtros
function abrirFiltros() {
  const marca = (on, attr, html) => `<button class="lc-chip${on ? ' on' : ''}" ${attr} aria-pressed="${!!on}">${html}</button>`;
  const el = abrirViva(() => {
    const f = filtroLanc(); const base = todosLanc().filter((l) => !f.mes || ymDe(l.data) === f.mes);
    const conta = (fn) => { const m = new Map(); for (const l of base) for (const k of [fn(l)].flat()) if (k) m.set(k, (m.get(k) || 0) + 1); return m; };
    const lista = (m, atuais) => [...new Set([...atuais, ...[...m].sort((a, b) => b[1] - a[1]).map(([k]) => k)])];
    const cats = conta((l) => (COM_CAT.includes(l.tipo) && l.categoria ? l.categoria : null)); const onde = conta(ondeId); const tags = conta((l) => l.tags || []); const tipos = conta((l) => l.tipo);
    const bloco = (t, h) => (h ? `<div class="sec">${t}</div><div class="lc-ops">${h}</div>` : '');
    return bloco('situação', Object.entries(SITS).map(([k, [r, i]]) => marca(f.sit === k, `data-lc="sit" data-v="${k}"`, `${ic(i)}${r}`)).join(''))
      + bloco('tipo', Object.keys(TIPOS).filter((t) => t !== 'resgate' && (tipos.has(t) || f.tipos.includes(t))).map((t) => marca(f.tipos.includes(t), `data-lc="tipo" data-v="${t}"`, `${dotTipo(t)}${TIPO_CURTO[t] || TIPOS[t].plural}`)).join(''))
      + bloco('categoria', lista(cats, f.cats).map((c) => marca(f.cats.includes(c), `data-lc="cats" data-v="${esc(c)}"`, `${ic(visualCat(c).ic)}${esc(c)} <b>${cats.get(c) || 0}</b>`)).join(''))
      + bloco('conta, cartão ou porquinho', lista(onde, f.onde).map((o) => marca(f.onde.includes(o), `data-lc="onde" data-v="${esc(o)}"`, `${ic({ c: 'cartao', p: 'porco', b: 'banco' }[o[0]])}${esc(ondeNome(o))}`)).join(''))
      + bloco('tags', lista(tags, f.tags).map((t) => marca(f.tags.includes(t), `data-lc="tags" data-v="${esc(t)}"`, `#${esc(t)}`)).join(''))
      + `<div class="sec">valor</div><div class="fs lc-valor"><label>de<input data-lval="min" inputmode="decimal" placeholder="R$" value="${esc(f.min)}"></label><label>até<input data-lval="max" inputmode="decimal" placeholder="R$" value="${esc(f.max)}"></label></div>
      <div class="form-pe lc-pe"><button class="btn" data-lc="limpar">Limpar</button><button class="btn pri" data-fechar>${rotVer()}</button></div>`;
  }, { titulo: 'filtros' });
  el.classList.add('lc-filtros');
}
const rotVer = () => { const n = filtrarLanc().length; return n === 1 ? 'Ver 1 lançamento' : `Ver ${n} lançamentos`; };
function abrirOrdem(b) {
  const op = (k, v, r) => `<button type="button" class="pop-op${LcVista[k] === v ? ' on' : ''}" data-k="${k}" data-v="${v}"><span>${r}</span>${LcVista[k] === v ? ic('ok') : ''}</button>`;
  const el = abrirPop(b, `<div class="pop-lista"><small class="pop-t">ordenar</small>${Object.entries(ORDENS).map(([v, r]) => op('ordem', v, r)).join('')}<hr><small class="pop-t">agrupar</small>${Object.entries(GRUPOS).map(([v, r]) => op('grupo', v, r)).join('')}</div>`, 210);
  el.classList.add('lc-pop'); { const r = b.getBoundingClientRect(); el.style.top = `${Math.max(8, Math.min(r.bottom + 6, innerHeight - el.offsetHeight - 8))}px`; }
  el.addEventListener('click', (e) => { const x = e.target.closest('[data-k]'); if (!x) return; LcVista[x.dataset.k] = x.dataset.v; guardarVista(); fecharPop(); atualizarLanc(); });
}
/** Buscar ou ver atrasados vale para todos os meses; ao sair, volta para o mês em que estava. */
function soltarMes(f, solto) { if (solto) { if (f.mes) { f.antes = f.mes; f.mes = ''; } } else if (f.antes !== undefined && !f.busca && f.sit !== 'atrasados') { f.mes = f.antes; f.antes = undefined; } }

// ------------------------------------------------------------------ categoria sem abrir o lançamento
const grupoCat = (t) => (['entrada', 'rendimento'].includes(t) ? 'entrada' : 'saida');
async function categorizar(ids) { if (soOlhar()) return;
  const xs = ids.map((id) => A.E.lancamentos.find((l) => l.id === id)).filter((l) => l && COM_CAT.includes(l.tipo)); if (!xs.length) { toast('Esses lançamentos não usam categoria'); return false; }
  const g = grupoCat((xs.find((l) => grupoCat(l.tipo) === 'saida') || xs[0]).tipo); const alvo = xs.filter((l) => grupoCat(l.tipo) === g); const um = ids.length === 1 ? alvo[0] : null;
  const r = await escolherCategoria({ tipo: g, categoria: um?.categoria }); if (!r) return false;
  const cat = r.categoria; let todos = alvo; let series = [];
  if (um) {
    const k = norm(um.descricao || ''); const igual = (l) => k && l.id !== um.id && grupoCat(l.tipo) === g && COM_CAT.includes(l.tipo) && norm(l.descricao || '') === k && l.categoria !== cat;
    const outros = A.E.lancamentos.filter(igual); const sr = A.E.series.filter(igual);
    if (outros.length) { const q = await escolher(`"${um.descricao}" aparece mais ${outros.length} ${outros.length > 1 ? 'vezes' : 'vez'}`, [{ valor: 'todos', rotulo: 'mudar em todos', dica: `os ${outros.length + 1} ficam em ${cat}` }, { valor: 'um', rotulo: 'só neste', dica: `${ddmmaa(um.data)} · ${brl(um.valor)}` }], null); if (!q) return false; if (q === 'todos') { todos = [um, ...outros]; series = sr; } }
  }
  const mudar = new Set(todos.map((l) => l.id)); const mudarS = new Set(series.map((s) => s.id));
  await alterar((E) => { const out = []; for (const l of E.lancamentos) if (mudar.has(l.id)) { l.categoria = cat; l.subcategoria = null; out.push(l); } for (const s of E.series) if (mudarS.has(s.id)) { s.categoria = cat; s.subcategoria = null; out.push(s); } return out; }, `${todos.length > 1 ? `${todos.length} lançamentos` : 'Lançamento'} em ${cat}`);
  return true;
}

// ------------------------------------------------------------------ seleção em lote
function entrarSel(id) { document.querySelectorAll('.toast').forEach((t) => t.remove()); A.ui.sel = new Set(id ? [id] : []); if (!history.state?.camada) marcarCamada(); atualizarLanc(); }
function sairSel(viaHistorico) { if (!A.ui.sel) return; A.ui.sel = null; if (!viaHistorico && !pilha.length && history.state?.camada) { ignorarPop++; history.back(); } atualizarLanc(); }
function barraSel() {
  const s = A.ui.sel; if (!s) return ''; const xs = A.E.lancamentos.filter((l) => s.has(l.id)); const b = (k, i, r, cls = '') => `<button data-lc="lote" data-v="${k}" class="${cls}"${xs.length ? '' : ' disabled'}>${ic(i)}<span>${r}</span></button>`;
  const vis = filtrarLanc().filter((l) => !l.virtual); const tudo = vis.length > 0 && vis.every((l) => s.has(l.id));
  return `<div class="lc-barra" role="toolbar" aria-label="Selecionados"><div class="lb-t"><button class="ib" data-lc="sair-sel" aria-label="Sair da seleção">${ic('fechar')}</button><span><b>${xs.length ? `${xs.length} selecionado${xs.length > 1 ? 's' : ''}` : 'toque para marcar'}</b>${xs.length ? `<small>${brlSinal(saldoDe(xs))}</small>` : ''}</span><button class="btn mini" data-lc="todos">${tudo ? 'desmarcar' : `marcar os ${vis.length}`}</button></div><div class="lb-a">${b('cat', 'cat', 'categoria')}${b('tag', 'tag', 'tag')}${b('pago', 'ok', 'pago')}${b('excluir', 'lixo', 'excluir', 'perigo')}</div></div>`;
}
async function lote(k) {
  const ids = [...A.ui.sel]; if (!ids.length) return; const S = new Set(ids); let fez = false;
  if (k === 'cat') fez = await categorizar(ids);
  else if (k === 'tag') { const ts = await escolherTags([]); if (ts?.length) { await alterar((E) => { const out = []; for (const l of E.lancamentos) if (S.has(l.id)) { l.tags = [...new Set([...(l.tags || []), ...ts])]; out.push(l); } return out; }, `${ts.map((t) => '#' + t).join(' ')} em ${ids.length}`); fez = true; } }
  else if (k === 'pago') { const xs = A.E.lancamentos.filter((l) => S.has(l.id) && l.tipo !== 'cartao' && !l.pago); if (!xs.length) { toast('Já estão pagos, ou são compras no cartão'); return; } await alterar((E) => { const out = []; for (const l of E.lancamentos) if (S.has(l.id) && l.tipo !== 'cartao' && !l.pago) { l.pago = true; if (l.data > A.hoje) l.pago_em = A.hoje; out.push(l); } return out; }, `${xs.length} marcado${xs.length > 1 ? 's' : ''} como pago${xs.length > 1 ? 's' : ''}`); fez = true; }
  else if (k === 'excluir') { if (!(await confirmar(`Excluir ${ids.length} lançamento${ids.length > 1 ? 's' : ''}?`, 'Excluir'))) return; await alterar((E, t) => { for (const id of ids) excluirRegistro(E, 'lancamentos', id, t); return []; }, `${ids.length} excluído${ids.length > 1 ? 's' : ''}`); fez = true; }
  if (fez) sairSel();
}

// ------------------------------------------------------------------ cliques e digitação (antes dos cliques gerais: o ícone fica dentro da linha)
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-lc]'); if (!b || b.disabled) return; if (Date.now() - Gesto.menuEm < 700 || b.closest('.arr, .arr-volta')) return;
  e.preventDefault(); e.stopPropagation(); esconderDica(); const f = filtroLanc(); const { lc, v, id } = b.dataset;
  const troca = (k) => { f[k] = f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]; f.limite = 0; };
  const pronto = () => { atualizarLanc(); atualizarVivas(); };
  switch (lc) {
    case 'mes': f.mes = f.mes ? somaMes(f.mes, +b.dataset.d) : ymDe(A.hoje); f.antes = undefined; f.limite = 0; pronto(); break;
    case 'tipo': troca('tipos'); pronto(); break;
    case 'cats': case 'onde': case 'tags': troca(lc); pronto(); break;
    case 'sit': f.sit = f.sit === v ? '' : v; soltarMes(f, f.sit === 'atrasados'); f.limite = 0; pronto(); break;
    case 'sem-valor': f.min = ''; f.max = ''; pronto(); break;
    case 'limpar': { const mes = f.antes ?? f.mes; A.ui.filtro = filtroNovo(mes, { _q: f._q }); const i = document.querySelector('[data-lbusca]'); if (i) i.value = ''; pronto(); break; }
    case 'limpar-busca': { f.busca = ''; soltarMes(f, false); const i = document.querySelector('[data-lbusca]'); i.value = ''; i.focus(); pronto(); break; }
    case 'filtros': abrirFiltros(); break;
    case 'ordem': if (popAberto) fecharPop(); else abrirOrdem(b); break;
    case 'mais': f.limite = (f.limite || 150) + 300; pronto(); break;
    case 'futuros': f.fut = true; pronto(); break;
    case 'abrir': if (!A.ui.sel) { f.abertos = f.abertos.includes(v) ? f.abertos.filter((x) => x !== v) : [...f.abertos, v]; pronto(); } break;
    case 'mais-grupo': f[`l:${v}`] = (f[`l:${v}`] || 60) + 200; pronto(); break;
    case 'cat': categorizar([id]); break;
    case 'selecionar': entrarSel(); break;
    case 'sair-sel': sairSel(); break;
    case 'marcar': if (A.ui.sel.has(id)) A.ui.sel.delete(id); else A.ui.sel.add(id); atualizarLanc(); break;
    case 'todos': { const vis = filtrarLanc().filter((l) => !l.virtual); A.ui.sel = vis.every((l) => A.ui.sel.has(l.id)) ? new Set() : new Set(vis.map((l) => l.id)); atualizarLanc(); break; }
    case 'lote': lote(v); break;
    default:
  }
}, true);
let tmLanc = null;
document.addEventListener('input', (e) => {
  const t = e.target; const busca = t.matches?.('[data-lbusca]'); if (!busca && !t.matches?.('[data-lval]')) return; const f = filtroLanc();
  if (busca) { f.busca = t.value; soltarMes(f, !!f.busca.trim()); f.limite = 0; } else f[t.dataset.lval] = t.value;
  clearTimeout(tmLanc); tmLanc = setTimeout(() => { atualizarLanc(); if (!busca) { const p = document.querySelector('.lc-pe .pri'); if (p) p.textContent = rotVer(); } }, 140);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && A.ui.sel && !pilha.length && !popAberto) sairSel(); else if (e.key === 'Enter' && e.target.matches?.('[data-lbusca]')) e.target.blur(); });
