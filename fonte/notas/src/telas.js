// =====================================================================================
//  Notas: telas
// =====================================================================================
const CORES = { pri: 'var(--pri)', entrada: 'var(--t-entrada)', saida: 'var(--t-saida)', diario: 'var(--t-diario)', economia: 'var(--t-economia)', cartao: 'var(--t-cartao)' };
const cor = (c) => CORES[c] || (/^#[0-9A-F]{6}$/i.test(c || '') ? c : CORES.pri);
const rota = () => { const r = location.hash.slice(1).split('?')[0]; return r.startsWith('q-') && quadroDe(A.E, r.slice(2)) ? r : ['hoje', 'quadros', 'notas', 'buscar', 'calendario', 'ano', 'arquivo'].includes(r) ? r : 'hoje'; };
const quadroAberto = () => { const r = rota(); return r.startsWith('q-') ? quadroDe(A.E, r.slice(2)) : null; };
const naTag = (x) => !A.tag || tagsDe(A.E, x).includes(A.tag);
const quadrosVisiveis = () => A.E.quadros.filter((q) => naTag(q) || A.E.itens.some((t) => t.q === q.id && naTag(t))).sort(porOrd);

/** Telas do Notas: [id, ícone, nome, nome curto, ícone na barra]. A ordem e o que aparece são do dono (Ajustes.menu.notas). */
const TELAS_NOTAS = [['hoje', 'sol', 'Hoje', 'hoje', 'cal'], ['calendario', 'cal', 'Calendário', 'calendário'], ['ano', 'grade4', 'Ano', 'ano'], ['quadros', 'quadros', 'Quadros', 'quadros'], ['notas', 'nota', 'Notas soltas', 'notas'], ['buscar', 'busca', 'Buscar', 'buscar'], ['arquivo', 'guardar', 'Arquivo', 'arquivo']];
const barraNotas = () => { const m = (Ajustes.ler().menu.notas?.barra || []).filter((x) => TELAS_NOTAS.some((t) => t[0] === x)); const [a, b, c, d] = (m.length === 4 && m.includes('quadros') ? m : ['hoje', 'quadros', 'notas', 'buscar']).map((id) => { const t = TELAS_NOTAS.find((x) => x[0] === id); return [id, id === 'hoje' && m.includes('calendario') ? 'sol' : t[4] || t[1], t[3]]; }); return [a, b, null, c, d]; };
const lateralNotas = () => { const m = Ajustes.ler().menu.notas || {}; return Ajustes.ordenar(TELAS_NOTAS, m.ordem, (t) => t[0]).filter((t) => (t[0] === 'quadros' || (m.ver?.[t[0]] ?? true)) && (t[0] !== 'arquivo' || A.E.arquivo.length)); };
/** Check-ins: a linha toda é usada e as linhas ficam parecidas (10 viram 5 e 5, não 8 e 2). */
function ajustarHabs() { for (const g of document.querySelectorAll('.habs')) { const n = g.children.length; const st = getComputedStyle(g); const w = g.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight); if (!n || w <= 0) continue; const cabem = Math.max(1, Math.floor((w + 8) / ((pc() ? 104 : 80) + 8))); g.style.setProperty('--cols', Math.ceil(n / Math.ceil(n / cabem))); } }
window.addEventListener('resize', () => ajustarHabs());
function render() {
  if (A.pegando) { A.redesenhar = true; return; } A.redesenhar = false;
  if (A.tag && !todasTags(A.E).includes(A.tag)) A.tag = null;
  const r = rota(); const q = quadroAberto(); const raiz = document.getElementById('raiz'); const rol = raiz.dataset.r === r ? [scrollY, [...document.querySelectorAll('.colunas')].map((x) => x.scrollLeft)] : [0, []];
  raiz.dataset.r = r;
  raiz.innerHTML = q ? telaQuadro(q) : { hoje: telaHoje, quadros: telaQuadros, notas: telaNotas, buscar: telaBusca, calendario: telaCalendario, ano: telaAno, arquivo: telaArquivo }[r]();
  ajustarHabs(); scrollTo(0, rol[0]); document.querySelectorAll('.colunas').forEach((x, i) => { x.scrollLeft = rol[1][i] || 0; });
  const aba = q || r === 'arquivo' ? 'quadros' : r === 'calendario' || r === 'ano' ? 'hoje' : r; const N = barraNotas(); const naBarra = (x) => N.some((n) => n?.[0] === x);
  document.getElementById('barra').innerHTML = N.map((n) => (n ? `<a href="#${n[0]}" class="${(naBarra(r) ? r : aba) === n[0] ? 'ativo' : ''}">${ic(n[1])}<span>${n[2]}</span></a>` : `<button class="mais" data-a="adicionar" aria-label="Adicionar">${ic('mais')}</button>`)).join('');
  document.getElementById('lateral').innerHTML = `<button class="btn pri largo" data-a="adicionar">${ic('mais')} Adicionar</button>
    <nav>${lateralNotas().map((n) => `<a href="#${n[0]}" class="${r === n[0] ? 'ativo' : ''}">${ic(n[1])}<span>${n[2]}</span></a>`).join('')}<hr>
    ${lateralQuadros((x) => `<a href="#q-${esc(x.id)}" class="${q === x ? 'ativo' : ''}">${x.ic ? iconinho(x) : ic(iconeQuadro(x))}<span>${esc(x.nome)}</span></a>`)}
    <a href="#" data-a="novo-quadro">${ic('mais')}<span>Novo quadro</span></a>${A.E.quadros.length > 1 ? `<a href="#" data-a="pasta-nova">${ic('pasta')}<span>Nova pasta</span></a>` : ''}</nav>`;
  desenharSinc(); Fotos.mostrar(raiz); Caminho.desenhar(); Varios.barra(); Massa.marcar(); if (A.previa) MODULO_IA.marcarPrevia();
}
const iconeQuadro = (q) => q.ic || ({ checkins: 'ok', treino: 'halter', cv: 'curriculo', visao: 'visao', pagina: 'pagina' }[q.m] || 'quadros');
const botaoVarios = () => `<button class="ib" data-a="varios" aria-pressed="${!!A.sel}" aria-label="Selecionar vários">${ic('varios')}</button>`;
const topo = (t, extra = '') => `<header class="topo"><h1>${esc(t)}</h1>${extra}</header><div id="sinc" class="sinc"></div>`;
/** Filtro por tag: só aparece quando existe alguma. */
const filtro = () => { const ts = todasTags(A.E); if (!ts.length) return ''; const b = (v, r) => `<button class="chip${(A.tag || '') === v ? ' on' : ''}" aria-pressed="${(A.tag || '') === v}" data-a="tag" data-v="${esc(v)}">${esc(r)}</button>`;
  return `<div class="chips filtro" role="group" aria-label="Filtrar por tag">${b('', 'Tudo')}${ts.map((t) => b(t, t)).join('')}<button class="ib" data-a="tags" aria-label="Editar tags">${ic('etiqueta')}</button></div>`; };
const caixa = (t) => { const tv = !t.ok && travas(A.E, t).length; return `<button class="cx${t.ok ? ' on' : ''}${tv ? ' tv' : ''}" data-a="concluir" data-id="${esc(t.id)}" aria-pressed="${!!t.ok}" aria-label="${t.ok ? 'Reabrir' : tv ? 'Espera outro cartão' : 'Concluir'}: ${esc(t.nome)}"><i>${ic(tv ? 'cadeado' : 'ok')}</i></button>`; };
function detalhe(t, comQuadro) {
  const q = comQuadro && quadroDe(A.E, t.q); const l = t.lista || []; const atras = t.d && !t.ok && t.d < hojeISO();
  return [t.d && `<span class="${atras ? 'neg' : ''}">${diaCurto(t.d)}</span>`, t.rep && !t.ok && `<span class="lgs">${ic('repete')} ${txtRep(t.rep)}</span>`, seloDep(t), q && esc(q.nome), ...(t.tags || []).map((x) => `<span class="tag">${esc(x)}</span>`), l.length && `${l.filter((x) => x.ok).length} de ${l.length} na lista`, ...(t.liga || []).map(verRef).filter(Boolean).map((r) => `<span class="lgs">${ic('liga')} ${esc(r.espera ? r.nome : txtRef(r))}</span>`), seloAnexo(t), seloComent(t.id), !l.length && t.txt && t.nome !== t.txt && esc(semMarcas(t.txt).slice(0, 90))].filter(Boolean).join(' · ');
}
const linhaItem = (t) => { const d = detalhe(t, true); return `<div class="item${t.ok ? ' feito' : ''}${A.sel?.has(t.id) ? ' sel' : ''}">${ehTarefa(A.E, t) ? caixa(t) : `<span class="cx nt">${ic('nota')}</span>`}<button class="tx" data-a="abrir" data-id="${esc(t.id)}"><b>${iconinho(t)}${esc(t.nome)}</b>${d ? `<small>${d}</small>` : ''}</button></div>`; };
const bloco = (nome, xs, cls = '') => (xs.length ? `<h2 class="sec ${cls}">${nome} · ${xs.length}</h2><div class="lista">${xs.map(linhaItem).join('')}</div>` : '');
const vazioHtml = (t, b = '') => `<div class="vazio"><p>${t}</p>${b}</div>`;

// ------------------------------------------------------------------ hoje
function telaHoje() {
  const E = A.E; const h = hojeISO(); const xs = E.itens.filter(naTag); const ab = xs.filter((t) => !t.ok && t.d).sort((a, b) => (a.d === b.d ? porOrd(a, b) : a.d < b.d ? -1 : 1));
  const hab = quadrosVisiveis().filter((q) => q.m === 'checkins').flatMap((q) => E.habitos.filter((x) => x.q === q.id).sort(porOrd));
  const tr = quadrosVisiveis().filter((q) => q.m === 'treino' && E.exercicios.some((x) => x.q === q.id));
  const agora = bloco('Atrasados', ab.filter((t) => t.d < h), 'neg') + bloco('Hoje', ab.filter((t) => t.d === h)); const proximos = bloco('Próximos', ab.filter((t) => t.d > h).slice(0, 12)); const feitos = bloco('Concluídos hoje', xs.filter((t) => t.ok && t.feito === h));
  const rotina = (hab.length ? `<h2 class="sec">Check-ins</h2><div class="habs" style="--n:${hab.length}">${hab.map((x) => tijolo(x, h)).join('')}</div>` : '')
    + tr.filter((q) => !hab.some((x) => x.treino) || (A.treino && A.treino.q === q.id)).map((q) => { const f = sessoesDe(E, q.id).find((s) => s.d === h); const c = q.cols.find((x) => x.id === proximaDivisao(E, q)); const and = A.treino && A.treino.q === q.id;
      return `<div class="lista"><button class="item sozinho" ${and ? 'data-a="retomar"' : `data-a="ir" data-v="q-${esc(q.id)}"`}><span class="bol" style="--c:${cor('cartao')}">${ic('halter')}</span><span class="tx"><b>${and ? `${esc(A.treino.div)} em andamento` : f ? `${esc(f.div)} feito` : `Próximo: ${esc(c?.nome)}`}</b><small>${esc(q.nome)}</small></span>${ic('dir')}</button></div>`; }).join('');
  const n = colunas(); const corpo = n === 3 ? emColunas(rotina, agora, proximos + feitos) : n === 2 && rotina ? emColunas(rotina + feitos, agora + proximos) : n === 2 ? emColunas(agora, proximos + feitos) : rotina + agora + proximos + feitos;
  return topo('Hoje', `<span class="mut">${SEMANA[diaSemana(h)]}, ${ddmm(h)}</span><button class="ib" data-a="semana" aria-label="Resumo da semana">${ic('historico')}</button><button class="ib" data-a="ir" data-v="calendario" aria-label="Ver o calendário">${ic('cal')}</button>`) + filtro() + avisoFecho() + (corpo || vazioHtml('Nada com data por aqui. Cartões com data aparecem nesta tela.', '<button class="btn" data-a="adicionar">Adicionar cartão</button><button class="btn" data-a="novo-quadro">Novo quadro</button>'));
}
/** Botão de check-in: um toque soma o passo (ou marca). O anel mostra quanto falta para a meta do dia. */
function tijolo(h, d) {
  const { v, ok, p, alvo, max, passou } = progresso(A.E, h, d); const s = h.freq ? null : semanaDe(A.E, h, inicioSemana(d)); const tr = treinoDoDia(A.E, h, d);
  const folga = !tr?.s && !v && ehFolga(A.E, h, d); const meta = metaDias(A.E, h); const t = folga ? 'folga' : tr && !tr.s && v ? 'feito' : tr ? `${tr.s ? '' : tr.dia ? 'hoje: ' : 'próx. '}${esc(tr.nome.replace(/^treino /i, ''))}` : max ? `${num(v)} de até ${num(alvo)}` : h.freq ? `${num(v)}${alvo ? `/${num(alvo)}` : ''} ${h.un ? esc(h.un) : h.freq === 'mes' ? 'no mês' : 'na sem.'}` : h.un ? (v ? `${num(v)} ${esc(h.un)}` : h.meta ? `0 de ${num(h.meta)}` : `${s.feitos} de ${meta}`) : `${s.feitos} de ${meta}`;
  return `<button class="hab${max ? (passou ? ' passou' : '') : ok ? ' on' : ''}${folga ? ' folga' : ''}" style="--c:${cor(h.cor)}" data-a="check" data-id="${esc(h.id)}" aria-label="${esc(h.nome)}: ${tr ? `${tr.s ? 'feito' : 'próximo'} ${esc(tr.nome)}, ${esc(nomeFoco(tr.f))}` : h.freq ? `${num(v)} de ${max ? 'no máximo ' : ''}${num(alvo || 0)} ${esc(h.un || 'vezes')} por ${NOME_PER[h.freq]}` : h.un ? `${num(v)} ${esc(h.un)} hoje` : v ? 'feito hoje' : 'não feito hoje'}"><span class="anel"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="p" cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="${p * 100} 100" ${p ? '' : 'visibility="hidden"'}/></svg>${tr?.f.length ? corpo(tr.f, 'p') : ic(h.ic)}</span><b>${esc(h.nome)}</b><small>${t}</small></button>`;
}

// ------------------------------------------------------------------ quadros
function mini(m, cols) { const M = MODELOS[m]; if (M.cols.length === 0 || m === 'treino') return `<span class="mini um">${ic({ treino: 'halter', cv: 'curriculo', visao: 'visao', pagina: 'pagina' }[m] || 'ok')}</span>`; const n = M.mat ? 4 : Math.min(4, cols || M.cols.length); return `<span class="mini${M.mat ? ' mat' : ''}" style="--n:${n}">${Array.from({ length: n }, (_, i) => `<i class="${M.mat ? 'm' + i : i === n - 1 && M.fim ? 'm0' : ''}"></i>`).join('')}</span>`; }
function contagem(q) {
  const n = (xs, a, b) => { const k = xs.filter((x) => x.q === q.id).length; return `${k} ${k === 1 ? a : b}`; };
  return temBlocos(q) ? n(A.E.blocos, 'bloco', 'blocos') : q.m === 'cv' ? n(A.E.curriculo.filter((x) => x.s === 'conq'), 'conquista', 'conquistas') : q.m === 'checkins' ? n(A.E.habitos, 'hábito', 'hábitos') : q.m === 'treino' ? n(A.E.exercicios, 'exercício', 'exercícios') : n(A.E.itens, 'cartão', 'cartões');
}
/** Vision board mostra a primeira foto no lugar do desenho. */
const capa = (q) => { const f = temBlocos(q) && blocosDe(A.E, q.id).find((b) => b.foto); return f ? `<span class="mini ft"><img data-foto="${esc(f.foto)}" alt=""></span>` : ''; };
function telaQuadros() {
  const qs = quadrosVisiveis();
  return topo('Quadros', A.E.quadros.length > 1 ? `<button class="ib" data-a="varios-q" aria-pressed="${!!A.sel?.q}" aria-label="Selecionar vários quadros">${ic('varios')}</button>` : '') + filtro() + gradeQuadros(qs, (q) => `<button class="qd" data-a="ir" data-v="q-${esc(q.id)}">${q.ic ? azulejo(q, 'g') : capa(q) || mini(q.m, q.cols.length)}<span><b>${esc(q.nome)}</b><small>${q.nome === MODELOS[q.m].nome ? '' : MODELOS[q.m].nome + ' · '}${contagem(q)}${(q.tags || []).map((t) => ` · ${esc(t)}`).join('')}</small></span></button>`) + linkArquivo();
}
function telaQuadro(q) {
  const cab = `<header class="topo"><button class="ib so-cel seta" data-a="voltar" aria-label="Voltar">${ic('voltar')}</button><button class="bt-ic" data-a="icone-quadro" data-id="${esc(q.id)}" aria-label="Trocar ícone">${azulejo({ ic: iconeQuadro(q), icor: q.icor || '#7D92B5' })}</button><h1>${esc(q.nome)}</h1>${temBlocos(q) ? botoesVisao(q) : SEM_CARTAO.includes(q.m) || !A.E.itens.some((t) => t.q === q.id) ? '' : botaoVarios()}${botaoComent(q)}<button class="ib" data-a="ajustar" data-id="${esc(q.id)}" aria-label="Ajustar quadro">${ic('ajustes')}</button></header><div id="sinc" class="sinc"></div>`;
  if (q.m === 'checkins') return cab + telaCheckins(q);
  if (q.m === 'treino') return cab + telaTreino(q);
  if (q.m === 'cv') return cab + telaCurriculo(q);
  if (temBlocos(q)) return cab + telaVisao(q);
  const mat = MODELOS[q.m].mat; const xs = A.E.itens.filter((t) => t.q === q.id).sort(porOrd);
  return cab + `<div class="${mat ? 'matriz' : 'colunas'}">${q.cols.map((c, i) => { const ys = xs.filter((t) => colDe(q, t) === c.id); const lim = c.fim && !A.todosFeitos ? ys.slice().sort((a, b) => ((a.feito || '') < (b.feito || '') ? 1 : -1)).slice(0, 15) : ys;
    return `<section class="col ${mat ? 'm' + i : c.fim ? 'm0' : ''}" data-col="${esc(c.id)}"><h2>${c.ic ? `<span class="ict">${ic(c.ic)}</span>` : ''}${esc(c.nome)}${ys.length ? ` · ${ys.length}` : ''}</h2>${lim.map((t) => cartao(t)).join('')}${lim.length < ys.length ? `<button class="add" data-a="ver-feitos">Ver todos (${ys.length})</button>` : ''}${c.fim && ys.filter((t) => t.ok).length > 2 ? `<button class="add" data-a="arq-feitos" data-c="${esc(c.id)}">${ic('guardar')} Arquivar concluídos</button>` : ''}<button class="add" data-a="adicionar" data-c="${esc(c.id)}">${ic('mais')} Adicionar</button></section>`; }).join('')}</div>`;
}
const cartao = (t) => { const d = detalhe(t); return `<div class="cartao${t.ok ? ' feito' : ''}${A.sel?.has(t.id) ? ' sel' : ''}${t.capa ? ' cc' : ''}" data-cartao="${esc(t.id)}">${capaHtml(t)}${ehTarefa(A.E, t) ? caixa(t) : ''}<button class="tx" data-a="abrir" data-id="${esc(t.id)}"><b>${iconinho(t)}${esc(t.nome)}</b>${d ? `<small>${d}</small>` : ''}</button></div>`; };

// ------------------------------------------------------------------ check-ins
function telaCheckins(q) {
  const h = hojeISO(); const seg = inicioSemana(h); const hs = A.E.habitos.filter((x) => x.q === q.id).sort(porOrd);
  if (!hs.length) return vazioHtml('Nenhum hábito ainda.', '<button class="btn pri" data-a="adicionar">Adicionar hábito</button>');
  const linha = (x, sub, celas) => `<div class="semana" style="--c:${cor(x.cor)}"><button class="cabh" data-a="habito" data-id="${esc(x.id)}"><span class="bol">${ic(x.ic)}</span><span class="tx"><b>${esc(x.nome)}</b><small>${[sub, seloComent(x.id)].filter(Boolean).join(' · ')}</small></span>${ic('dir')}</button><div class="dias7">${celas}</div></div>`;
  const dias = hs.filter((x) => !x.freq).map((x) => { const s = semanaDe(A.E, x, seg);
    return linha(x, `${s.feitos} de ${metaDias(A.E, x)} dias${diasDo(A.E, x).length ? ` · ${txtDias(diasDo(A.E, x))}` : ''}${x.un ? ` · ${num(s.soma)} ${esc(x.un)}` : ''}`, s.dias.map((y) => { const tr = x.treino && sessaoDia(A.E, y.d, x); const ok = cumpriu(x, y.v); const fol = !y.v && ehFolga(A.E, x, y.d); const qt = !tr && !y.v && y.d >= h ? treinoDoHabito(A.E, x) : null; const vem = temAgenda(qt) && divisaoDoDia(qt, y.d);
      return `<button class="d7${ok ? ' on' : y.v ? ' meio' : ''}${y.d === h ? ' hj' : ''}${tr ? ' tr' : ''}${fol ? ' fol' : ''}${vem ? ' vem' : ''}" ${y.d > h ? 'disabled' : ''} data-a="${tr ? 'sessao' : 'dia'}" data-id="${esc(tr ? tr.id : x.id)}" data-d="${y.d}" aria-label="${esc(x.nome)}, ${SEMANA[diaSemana(y.d)]} ${ddmm(y.d)}: ${tr ? esc(tr.div) : y.v ? `${num(y.v)} ${esc(x.un)}` : 'não feito'}"><small>${SEMANA[diaSemana(y.d)][0]}</small><i>${tr ? corpo(focoSessao(A.E, quadroDe(A.E, tr.q), tr), 'd') : vem ? corpo(focoDe(A.E, qt, vem), 'd') : ok ? ic('ok') : +y.d.slice(8)}</i></button>`; }).join('')); });
  // meta por semana ou por mês: os sete últimos períodos. O de agora marca hoje; os outros abrem o histórico
  const periodos = (f) => hs.filter((x) => x.freq === f).map((x) => { const at = progresso(A.E, x, h); const ps = []; let ini = iniPeriodo(x, h); for (let i = 0; i < 7; i++) { ps.unshift(ini); ini = antesPeriodo(x, ini); } const de = x.max && iniPeriodo(x, nasceuHabito(A.E, x));
    return linha(x, `${num(at.v)}${at.alvo ? ` de ${at.max ? 'até ' : ''}${num(at.alvo)}` : ''} ${x.un ? esc(x.un) : at.alvo === 1 ? 'vez' : 'vezes'} ${f === 'mes' ? 'neste mês' : 'nesta semana'}`, ps.map((d, i) => { const z = progresso(A.E, x, d); const rot = f === 'mes' ? MESES_LONGOS[+d.slice(5, 7) - 1].slice(0, 3) : ddmm(d); const vz = x.max && d < de; return `<button class="d7${vz ? '' : z.passou ? ' passou' : z.ok && !(x.max && i === 6) ? ' on' : z.v ? ' meio' : ''}${i === 6 ? ' hj' : ''}" data-a="${i === 6 ? 'check' : 'habito'}" data-id="${esc(x.id)}" aria-label="${esc(x.nome)}, ${rot}: ${num(z.v)}"><small>${rot}</small><i>${vz ? '–' : x.max ? (i === 6 || z.passou ? num(z.v) : ic('ok')) : z.ok ? ic('ok') : z.v ? num(z.v) : '–'}</i></button>`; }).join('')); });
  const bl = (t, xs) => (xs.length ? `<h2 class="sec">${t}</h2><div class="lista larga">${xs.join('')}</div>` : '');
  return `<h2 class="sec">Hoje</h2><div class="habs" style="--n:${hs.length}">${hs.map((x) => tijolo(x, h)).join('')}</div>${bl('Esta semana', dias)}${bl('Por semana', periodos('sem'))}${bl('Por mês', periodos('mes'))}`;
}
/** Barras com o valor em cima (sem grade nem eixos). xs: [{r: rótulo, v: valor, t: texto}] */
/** Com mês negativo: as barras dele descem a partir do zero. */
const barrasZero = (xs, c) => { const H = 78; const alto = Math.max(...xs.map((x) => x.v), 0); const baixo = -Math.min(...xs.map((x) => x.v)); const u = H / (alto + baixo); const px = (v) => Math.max(4, Math.round(Math.abs(v) * u)); return `<div class="barras zero" style="--c:${c}">${xs.map((x) => `<div${x.cls ? ` class="${x.cls}"` : ''}><span class="bz-a" style="height:${Math.round(alto * u) + (alto ? 20 : 0)}px">${x.v < 0 ? '' : `<b>${x.t}</b><i style="height:${x.v ? px(x.v) : 2}px"></i>`}</span><span class="bz-b" style="height:${Math.round(baixo * u) + 20}px">${x.v < 0 ? `<i style="height:${px(x.v)}px"></i><b>${x.t}</b>` : ''}</span><small>${x.r}</small></div>`).join('')}</div>`; };
const barras = (xs, c) => { if (xs.some((x) => x.v < 0)) return barrasZero(xs, c); const m = Math.max(...xs.map((x) => x.v), 0) || 1; return `<div class="barras" style="--c:${c}">${xs.map((x) => `<div${x.cls ? ` class="${x.cls}"` : ''}><b>${x.t}</b><i style="height:${Math.max(x.v ? 6 : 2, (x.v / m) * 96)}px"></i><small>${x.r}</small></div>`).join('')}</div>`; };

const focoSessao = (E, q, s) => { const c = q.cols.find((x) => x.id === s.c); return c ? focoDe(E, q, c) : [...new Set(s.ex.map((x) => parteDe(x.nome)).filter((x) => PARTES[x]))]; };
// ------------------------------------------------------------------ treino
function telaTreino(q) {
  const E = A.E; if (!q.cols.length) return vazioHtml('Este treino está sem divisões. Crie uma em Ajustar quadro.');
  const sel = q.cols.some((c) => c.id === A.div[q.id]) ? A.div[q.id] : proximaDivisao(E, q); const c = q.cols.find((x) => x.id === sel);
  const xs = E.exercicios.filter((x) => x.q === q.id && x.c === sel).sort(porOrd); const ss = sessoesDe(E, q.id); const and = A.treino && A.treino.q === q.id;
  return `<div class="chips" role="group" aria-label="Divisão">${q.cols.map((x) => `<button class="chip${x.id === sel ? ' on' : ''}" aria-pressed="${x.id === sel}" data-a="div" data-v="${esc(x.id)}">${corpo(focoDe(E, q, x), 'm')}${esc(x.nome)}</button>`).join('')}<button class="chip" data-a="div-nova">${ic('mais')} Treino</button></div>
    ${emColunas(`<div class="tr-cab">${corpo(focoDe(E, q, c), 'g')}<span class="tx"><b>${esc(c.nome)}</b><small>${esc(nomeFoco(focoDe(E, q, c)) || 'Toque em editar para dizer as partes do corpo')} · ${xs.length} ${xs.length === 1 ? 'exercício' : 'exercícios'}</small></span><button class="btn" data-a="div-editar" data-v="${esc(sel)}">${ic('lapis')} Editar</button></div><button class="ag-b" data-a="tr-dias">${ic('cal')}<span>${temAgenda(q) ? SEMANA_ORD.filter((d) => q.cols.some((x) => x.dias?.includes(d))).map((d) => `<i>${SEMANA[d]} <b>${esc(q.cols.find((x) => x.dias?.includes(d)).nome.replace(/^treino /i, ''))}</b></i>`).join('') : 'Em sequência, em qualquer dia'}</span><em>${ic('ok')} ${esc(E.habitos.find((x) => treinoDoHabito(E, x)?.id === q.id)?.nome || 'sem check-in')}</em>${ic('dir')}</button>${and ? `<button class="btn pri largo mg" data-a="retomar">Continuar ${esc(A.treino.div)}</button>` : xs.length ? `<button class="btn pri largo mg" data-a="iniciar" data-v="${esc(sel)}">Iniciar ${esc(c.nome)}</button>` : ''}
    ${xs.length ? `<div class="lista">${xs.map((x) => { const hi = historico(E, x.id, q.id); const u = hi[0]; const a = hi[1]; const dv = u && a ? u.m[1] - a.m[1] : 0;
      return `<button class="item sozinho" data-a="exercicio" data-id="${esc(x.id)}"><span class="tx"><b>${esc(x.nome)}</b><small>${[planoEx(x), seloComent(x.id)].filter(Boolean).join(' · ')}</small></span>${u ? `<span class="vl">${txtSerie(u.m)}<small class="${dv > 0 ? 'pos' : ''}">${dv ? `${dv > 0 ? '+' : '−'}${num(Math.abs(dv))} kg` : diaCurto(u.d)}</small></span>` : ''}${ic('dir')}</button>`; }).join('')}</div>` : vazioHtml(`Nenhum exercício em ${esc(c.nome)}.`)}
    <button class="btn largo mg" data-a="adicionar">${ic('mais')} Adicionar exercício</button>`, `${ss.length ? `<h2 class="sec">Treinos feitos · ${ss.length}</h2><div class="lista">${ss.slice(0, A.todasSessoes ? 999 : 8).map((s) => `<button class="item sozinho" data-a="sessao" data-id="${esc(s.id)}">${corpo(focoSessao(E, q, s))}<span class="tx"><b>${esc(s.div)}</b><small>${s.ex.length} ${s.ex.length === 1 ? 'exercício' : 'exercícios'} · ${num(s.ex.reduce((n, x) => n + x.s.reduce((m, y) => m + y[0] * y[1], 0), 0))} kg no total</small></span><span class="vl">${diaCurto(s.d)}</span>${ic('dir')}</button>`).join('')}</div>${ss.length > 8 && !A.todasSessoes ? '<button class="btn largo mg" data-a="ver-sessoes">Ver todos</button>' : ''}` : ''}`)}`;
}

// ------------------------------------------------------------------ notas e busca
function telaNotas() {
  const xs = A.E.itens.filter((t) => !t.q && !t.ok && naTag(t)).sort((a, b) => ((a.upd || '') < (b.upd || '') ? 1 : -1));
  return topo('Notas', xs.length ? botaoVarios() : '') + filtro() + (xs.length ? `<div class="grade notas">${xs.map((t) => { const l = t.lista || []; return `<button class="nota${A.sel?.has(t.id) ? ' sel' : ''}${t.capa ? ' cc' : ''}" data-a="abrir" data-id="${esc(t.id)}">${capaHtml(t)}<b>${iconinho(t)}${esc(t.nome)}</b>${t.txt && t.txt !== t.nome ? `<p>${mdCurto(t.txt)}</p>` : ''}${l.slice(0, 5).map((x) => `<span class="li${x.ok ? ' ok' : ''}">${esc(x.t)}</span>`).join('')}${l.length > 5 ? `<small>mais ${l.length - 5}</small>` : ''}${t.d || t.tags?.length || t.anexos?.length || seloComent(t.id) ? `<small>${[t.d && diaCurto(t.d), seloAnexo(t), seloComent(t.id), ...(t.tags || []).map((x) => `<span class="tag">${esc(x)}</span>`)].filter(Boolean).join(' · ')}</small>` : ''}</button>`; }).join('')}</div>` : vazioHtml('Nenhuma nota solta.', '<button class="btn pri" data-a="adicionar">Escrever nota</button>')) + linkArquivo();
}
function resultados() {
  const b = norm(A.busca).trim(); if (!b) return '<p class="txt">Procura em cartões, notas, listas, quadros, hábitos, exercícios, currículo e comentários.</p>'; const tem = (...t) => t.some((x) => norm(x).includes(b)); const E = A.E;
  const it = E.itens.filter((t) => tem(t.nome, t.txt, ...tagsDe(E, t), ...(t.lista || []).map((l) => l.t), ...comentariosDe(E, t.id).map((c) => c.t))).sort((a, c) => (!!a.ok - !!c.ok) || ((a.upd || '') < (c.upd || '') ? 1 : -1));
  const outros = [...E.quadros.filter((q) => tem(q.nome, q.pasta, ...(q.tags || []))).map((q) => ['ir', `q-${q.id}`, q.nome, MODELOS[q.m].nome, iconeQuadro(q)]), ...E.blocos.filter((b) => tem(b.nome, b.txt) && quadroDe(E, b.q)).map((b) => ['ir', `q-${b.q}`, b.nome || b.txt.slice(0, 80), quadroDe(E, b.q).nome, { foto: 'foto', frase: 'frase', meta: 'alvo', txt: 'texto', kpi: 'kpi', lista: 'lista', quadro: 'quadros' }[b.t] || 'liga']), ...E.habitos.filter((h) => tem(h.nome)).map((h) => ['habito', h.id, h.nome, 'Check-in', h.ic]), ...E.exercicios.filter((x) => tem(x.nome)).map((x) => ['exercicio', x.id, x.nome, 'Exercício', 'halter']), ...E.curriculo.filter((r) => !['dados', 'versao'].includes(r.s) && tem(...cvTexto(r))).map((r) => ['cv-abrir', r.id, cvTexto(r)[0], 'Currículo', 'curriculo']), ...E.comentarios.filter((c) => tem(c.t)).map((c) => [c, donoDe(E, c.de)]).filter(([, d]) => d && d[0] !== 'itens').map(([c, d]) => ['dono', c.de, c.t.slice(0, 90), `Comentário em ${esc(d[2])}`, 'idioma']), ...E.arquivo.filter((a) => a.junto.some(([, r]) => tem(r.nome, r.txt))).map((a) => ['ir', 'arquivo', a.nome, 'Arquivado', 'guardar'])];
  return emColunas(outros.length ? `<div class="lista">${outros.map((o) => `<button class="item sozinho" data-a="${o[0]}" data-id="${esc(o[1])}" data-v="${esc(o[1])}"><span class="bol">${ic(o[4])}</span><span class="tx"><b>${esc(o[2])}</b><small>${o[3]}</small></span></button>`).join('')}</div>` : '', bloco('Cartões e notas', it.slice(0, 80))) || '<p class="txt">Nada encontrado.</p>';
}
const telaBusca = () => topo('Buscar') + `<div class="campo-busca"><input id="busca" class="inp" aria-label="Buscar em tudo" placeholder="Buscar em tudo" value="${esc(A.busca)}" autocomplete="off"></div><div id="res">${resultados()}</div>`;
aoMudarFormato(() => { if (A.E) render(); });
