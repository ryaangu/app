// =====================================================================================
//  Gastos por categoria: mapa de blocos (Totais), faixa (Saldos e fatura) e janela da categoria
// =====================================================================================
Object.assign(IC, {
  carro: '<path d="M4 16v-3.5l2-5.5h12l2 5.5V16z"/><path d="M4.5 12h15M6 16v2.5M18 16v2.5M7.5 14h1M15.5 14h1"/>', celular: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 18h2"/>',
  ingresso: '<path d="M3 7h18v3.5a1.5 1.5 0 0 0 0 3V17H3v-3.5a1.5 1.5 0 0 0 0-3z"/><path d="M14 7v2M14 11v2M14 15v2"/>',
  pata: '<path d="M12 12c-3 0-5 2.6-5 4.8 0 1.6 1.2 2.4 2.6 2.2 1-.1 1.6-.5 2.4-.5s1.4.4 2.4.5c1.4.2 2.6-.6 2.6-2.2 0-2.2-2-4.8-5-4.8z"/><circle cx="6" cy="10.5" r="1.5"/><circle cx="9.5" cy="6.5" r="1.6"/><circle cx="14.5" cy="6.5" r="1.6"/><circle cx="18" cy="10.5" r="1.5"/>',
  talher: '<path d="M7 3v18M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M17 21v-7M17 14h-2.5c0-5 .5-9 2.5-11z"/>', livro: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13C17 4 14 4.5 12 6zM12 6v13"/>',
  camisa: '<path d="M8 4L3.5 7l2 4L8 10v10h8V10l2.5 1 2-4L16 4a4 4 0 0 1-8 0z"/>', casa: '<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
  cruz: '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"/>', bomba: '<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3.5 20h12M8 8h3M14 12h2a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V9L17.5 6"/>',
  pino: '<path d="M12 21c4-4.5 6-7.7 6-11a6 6 0 0 0-12 0c0 3.3 2 6.5 6 11z"/><circle cx="12" cy="10" r="2"/>', porcento: '<path d="M18 6L6 18"/><circle cx="7.5" cy="7.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>', grade4: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M16.8 14v6M13.8 17h6"/>',
});
const SEM_CAT = 'Sem categoria';
// trecho do nome → ícone e cor; o que não casa ganha uma etiqueta e uma cor fixa pelo nome
const CAT_VISUAL = [[/mercado|feira/, 'cesta', '#4FA37A'], [/deliver|restaur|comida|lanche|alimenta/, 'talher', '#D9864F'], [/combust|gasolina/, 'bomba', '#B0903A'], [/aplicativ|uber|taxi/, 'pino', '#5B8FC9'],
  [/transport|carro|moto|veicul/, 'carro', '#4E86B8'], [/eletron|celular|tecnolog/, 'celular', '#6C7FD0'], [/lazer|viage|divers/, 'ingresso', '#C46A9A'], [/\bpet/, 'pata', '#A97C5B'], [/educa|curso|estudo/, 'livro', '#8A75CC'],
  [/vestu|roupa|compras/, 'camisa', '#C77487'], [/assinat|stream/, 'repete', '#3E9FA6'], [/morad|casa|alugu|conta/, 'casa', '#7D92B5'], [/saude|farma|cuidad/, 'cruz', '#CC6A63'], [/encarg|juros|tarifa/, 'porcento', '#9A8F86'], [/impost|taxa/, 'banco', '#8C8F6E'], [/invest|poup/, 'porco', '#2F9F94'], [/salar|renda|entrada|reembols|comiss/, 'entrada', '#4FA37A'], [/present/, 'sacola', '#BB6FB0']];
const CORES_CAT = ['#5B8FC9', '#4FA37A', '#C46A9A', '#B0903A', '#8A75CC', '#D9864F', '#3E9FA6', '#A97C5B'];
const visualCat = (cat) => (cat !== SEM_CAT && window.Ajustes?.cat(cat)) || visualAuto(cat); // o que o dono escolheu vem antes do automático
function visualAuto(cat) {
  if (cat === SEM_CAT) return { ic: 'tag', cor: '#8892A3' };
  const k = norm(cat); const v = CAT_VISUAL.find(([r]) => r.test(k)); if (v) return { ic: v[1], cor: v[2] };
  let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { ic: 'tag', cor: CORES_CAT[h % CORES_CAT.length] };
}
for (const k in window.IC_HUB || {}) IC[k] ||= window.IC_HUB[k]; // desenhos do Notas que faltam aqui (postos pelo build)
const ICONES_CAT = [['Casa e compras', ['casa', 'cesta', 'talher', 'cafe', 'sacola', 'camisa', 'celular', 'pata']], ['Transporte e lazer', ['carro', 'bomba', 'pino', 'bike', 'ingresso', 'musica', 'foto', 'sol']], ['Saúde e estudo', ['cruz', 'remedio', 'halter', 'coracao', 'livro', 'estudo', 'idioma', 'lampada']], ['Dinheiro', ['cifrao', 'porco', 'banco', 'cartao', 'porcento', 'entrada', 'saida', 'repete']], ['Outros', ['tag', 'pessoas', 'alvo', 'cal', 'gota', 'lua', 'boia', 'grade4']]];
const CORES_ESC = ['#5B8FC9', '#4E86B8', '#6C7FD0', '#8A75CC', '#BB6FB0', '#C46A9A', '#C77487', '#CC6A63', '#D9864F', '#B0903A', '#8C8F6E', '#4FA37A', '#2F9F94', '#3E9FA6', '#A97C5B', '#7D92B5'];
/** Janela do ícone e da cor de uma categoria. Vale em todos os módulos e aparelhos (Ajustes.cats); "automático" tira a escolha. */
function escolherVisual(cat) {
  let v = visualCat(cat); const el = abrirCamada('', { titulo: esc(cat) }); const corpo = el.querySelector('.fcorpo'); const pinta = () => { const meu = !!Ajustes.cat(cat); const y = corpo.scrollTop; corpo.innerHTML = `<div class="cv" style="--c:${v.cor}"><div class="cv-t"><span class="cat-ic g">${ic(v.ic)}</span><span><b>${esc(cat)}</b><small>${meu ? 'escolhido por você' : 'automático, pelo nome'}</small></span>${meu ? '<button type="button" class="btn mini" data-auto>automático</button>' : ''}</div><div class="cv-c" role="group" aria-label="Cor">${CORES_ESC.map((c, i) => `<button type="button" class="${c.toLowerCase() === v.cor.toLowerCase() ? 'on' : ''}" aria-pressed="${c.toLowerCase() === v.cor.toLowerCase()}" aria-label="Cor ${i + 1}" data-cor="${c}" style="--k:${c}"></button>`).join('')}</div>${ICONES_CAT.map(([n, xs]) => `<div class="sec">${n}</div><div class="cv-i">${xs.filter((k) => IC[k]).map((k) => `<button type="button" class="${k === v.ic ? 'on' : ''}" aria-pressed="${k === v.ic}" aria-label="${k}" data-ico="${k}">${ic(k)}</button>`).join('')}</div>`).join('')}<div class="form-pe"><button type="button" class="btn pri largo" data-ok>pronto</button></div></div>`; corpo.scrollTop = y; };
  pinta(); corpo.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ok !== undefined) { fecharCamada(); return; } if (b.dataset.auto !== undefined) { Ajustes.parte('cats', { [cat]: null }); v = visualCat(cat); } else { v = { ic: b.dataset.ico || v.ic, cor: b.dataset.cor || v.cor }; Ajustes.parte('cats', { [cat]: v }); } pinta(); });
}
const mesNome = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1).toLocaleDateString('pt-BR', { month: 'long' }) + (ym.slice(0, 4) === A.hoje.slice(0, 4) ? '' : ` de ${ym.slice(0, 4)}`);
const somaV = (L) => arred(L.reduce((a, l) => a + (Number(l.valor) || 0), 0));
const catDe = (l) => l.categoria || SEM_CAT;
/** Gastos lançados do mês (saídas, diários e compras no cartão pelo dia da compra), sem previsões. */
function gastosDoMes(ym, sel) { return lancsDoMes(A.C, ym).filter((l) => ['saida', 'diario', 'cartao'].includes(l.tipo) && !l.prevista && daConta(l, sel)); }
function agruparCats(L) {
  const m = new Map(); for (const l of L) m.set(catDe(l), (m.get(catDe(l)) || 0) + (Number(l.valor) || 0));
  const cats = [...m].map(([categoria, v]) => ({ categoria, valor: arred(v) })).filter((c) => c.valor > 0.004).sort((a, b) => b.valor - a.valor);
  const tot = cats.reduce((a, c) => a + c.valor, 0) || 1; for (const c of cats) c.p = c.valor / tot;
  return cats;
}
const pctTxt = (p) => (p > 0 && p < 0.01 ? '<1%' : `${Math.round(p * 100)}%`);
const limiteDe = (cat, ym) => A.E.orcamento.find((o) => o.mes === ym && o.categoria === cat);
/** Compara com a média dos 3 meses anteriores; no mês atual, só até o mesmo dia. Devolve null se não houver com o que comparar. */
function ritmo(ym, cat, sel) {
  const mesHoje = ymDe(A.hoje); if (ym > mesHoje) return null;
  const dia = ym === mesHoje ? +A.hoje.slice(8) : 31;
  const ate = (m) => { const L = gastosDoMes(m, sel); return { tem: L.length > 0, v: somaV(L.filter((l) => +l.data.slice(8) <= dia && (!cat || catDe(l) === cat))) }; };
  const ant = [1, 2, 3].map((i) => ate(somaMes(ym, -i))).filter((x) => x.tem); if (!ant.length) return null;
  const media = arred(ant.reduce((a, x) => a + x.v, 0) / ant.length); if (media < 1) return null;
  const dif = arred(ate(ym).v - media); const quando = dia < 31 ? ` até o dia ${dia}` : '';
  if (Math.abs(dif) < media * 0.05) return { cls: '', txt: `no ritmo de sempre${quando}`, media };
  return { cls: dif > 0 ? 'mais' : 'menos', txt: `${brl(Math.abs(dif))} ${dif > 0 ? 'acima' : 'abaixo'} do normal${quando}`, media };
}
const ritmoHtml = (r) => (r ? `<span class="ritmo ${r.cls}" data-dica="média dos meses anteriores: ${brl(r.media)}">${r.txt}</span>` : '');

/** Divide um retângulo W×H em blocos proporcionais, o mais quadrados possível. */
function ladrilhar(vals, W, H) {
  const tot = vals.reduce((a, v) => a + v, 0) || 1; const areas = vals.map((v) => (v / tot) * W * H); const out = [];
  let x = 0; let y = 0; let w = W; let h = H; let i = 0;
  const pior = (fila, lado) => { const s = fila.reduce((a, v) => a + v, 0); return Math.max(...fila.map((v) => Math.max((lado * lado * v) / (s * s), (s * s) / (lado * lado * v)))); };
  while (i < areas.length) {
    const lado = Math.min(w, h); const fila = [areas[i]]; let j = i + 1;
    while (j < areas.length && pior([...fila, areas[j]], lado) <= pior(fila, lado)) fila.push(areas[j++]);
    const s = fila.reduce((a, v) => a + v, 0); const esp = s / lado; let p = 0;
    for (const v of fila) { const c = v / esp; out.push(w >= h ? { x, y: y + p, w: esp, h: c } : { x: x + p, y, w: c, h: esp }); p += c; }
    if (w >= h) { x += esp; w -= esp; } else { y += esp; h -= esp; }
    i = j;
  }
  return out;
}
/** No sóbrio, o mapa vira lista: uma cor só, barra pelo maior gasto e, onde há limite, a marca dele. */
function listaGastos(cats, ym) {
  const maior = cats[0].valor || 1; const n = 6; const on = !!A.ui.gastosOutras; const cabe = cats.length <= n + 1; const vis = cabe || on ? cats : cats.slice(0, n); const resto = cats.slice(n);
  const linha = (c) => { const o = limiteDe(c.categoria, ym); const est = o && c.valor > o.valor; return `<button class="item gl" data-gasto="${esc(c.categoria)}" data-ym="${ym}"><span class="gl-i">${ic(visualCat(c.categoria).ic)}</span><span class="tx"><b>${esc(c.categoria)}</b><span class="gl-b"><i${est ? ' class="est"' : ''} style="width:${Math.max(1.5, (c.valor / maior) * 100)}%"></i></span>${o ? `<small class="${est ? 'neg' : ''}">${est ? `${brl(arred(c.valor - o.valor))} acima do limite` : `limite de ${brl(o.valor)}`}</small>` : ''}</span><span class="vl"><b>${brl(c.valor)}</b><small>${pctTxt(c.p)}</small></span></button>`; };
  return `<div class="lista gls">${vis.map(linha).join('')}${cabe ? '' : `<button class="item lc-mais" data-a="gastos-outras" aria-expanded="${on}">${on ? 'mostrar menos' : `outras ${resto.length} · ${brl(arred(resto.reduce((a, c) => a + c.valor, 0)))}`}</button>`}</div>`;
}
function mapaGastos(ym) {
  const L = gastosDoMes(ym); const cats = agruparCats(L); const total = somaV(L);
  const cab = `<div class="sec">Gastos de ${mesNome(ym)}</div>`;
  if (!cats.length) return `${cab}<p class="txt">Nenhum gasto neste mês.</p>`;
  if (sobrio()) return `${cab}<div class="gt"><b>${brl(total)}</b>${ritmoHtml(ritmo(ym))}</div>${listaGastos(cats, ym)}`;
  const n = colunas(); const larg = pc() ? larguraUtil() - 48 - (n - 1) * (n === 3 ? 428 : 412) : (larguraUtil() - 12) / n - 12; // largura da coluna do mapa
  let vis = cats.filter((c, i) => i < (larg >= 760 ? 7 : 5) && c.p >= 0.05); let resto = cats.slice(vis.length);
  if (resto.length === 1) { vis = cats; resto = []; }
  const itens = [...vis]; if (resto.length) itens.push({ outras: true, valor: arred(resto.reduce((a, c) => a + c.valor, 0)), p: resto.reduce((a, c) => a + c.p, 0) });
  itens.sort((a, b) => b.p - a.p); // o encaixe só fica quadrado do maior para o menor
  const W = larg < 480 ? 360 : larg < 640 ? 460 : 720; const H = W > 360 ? 300 : itens.length < 3 ? 220 : 340;
  const pos = ladrilhar(itens.map((c) => Math.max(c.p, itens.length < 3 ? 0.2 : itens.length < 5 ? 0.12 : 0.08)), W, H); const aberto = !!A.ui.gastosOutras;
  const bloco = (c, i) => {
    const r = pos[i]; const v = c.outras ? { ic: 'grade4', cor: '#8892A3' } : visualCat(c.categoria); const o = c.outras ? null : limiteDe(c.categoria, ym); const nome = c.outras ? 'Outras' : c.categoria;
    const est = o && c.valor > o.valor;
    return `<button class="bl" style="--c:${v.cor};left:${(r.x / W) * 100}%;top:${(r.y / H) * 100}%;width:${(r.w / W) * 100}%;height:${(r.h / H) * 100}%" ${c.outras ? `data-a="gastos-outras" aria-expanded="${aberto}"` : `data-gasto="${esc(c.categoria)}" data-ym="${ym}"`} aria-label="${esc(nome)}, ${brl(c.valor)}, ${pctTxt(c.p)}" data-dica="${esc(nome)} · ${brl(c.valor)}">
      <span class="bl-in"><span class="bl-t">${ic(v.ic)}<b>${esc(nome)}${c.outras ? ` <i>${resto.length}</i>` : ''}</b></span><span class="bl-v">${brl(c.valor)}</span><strong>${pctTxt(c.p)}</strong>${o ? `<span class="bl-lim${est ? ' est' : ''}"><i style="width:${Math.min(100, (c.valor / o.valor) * 100)}%"></i></span>` : ''}</span></button>`;
  };
  return `${cab}<div class="gt"><b>${brl(total)}</b>${ritmoHtml(ritmo(ym))}</div>
    <div class="mapa" style="aspect-ratio:${W}/${H}">${itens.map(bloco).join('')}</div>
    ${resto.length && aberto ? `<div class="lista outras">${resto.map((c) => linhaCat(c, ym)).join('')}</div>` : ''}`;
}
function linhaCat(c, ym) {
  const v = visualCat(c.categoria);
  return `<button class="item" data-gasto="${esc(c.categoria)}" data-ym="${ym}"><span class="cat-ic" style="--c:${v.cor}">${ic(v.ic)}</span><span class="tx"><b>${esc(c.categoria)}</b><small>${pctTxt(c.p)}</small></span><span class="vl">${brl(c.valor)}</span></button>`;
}
/** Faixa colorida com as categorias e, embaixo, um botão para cada uma. attr: o que cada botão leva. */
function faixaGastos(cats, attr, atual) {
  return `<div class="faixa" aria-hidden="true">${cats.map((c) => `<i style="--c:${visualCat(c.categoria).cor};flex-grow:${Math.max(c.p, 0.012)}"${atual && atual !== c.categoria ? ' class="fora"' : ''}></i>`).join('')}</div>
    <div class="faixa-cats">${cats.map((c) => { const v = visualCat(c.categoria); return `<button class="${atual === c.categoria ? 'on' : ''}" style="--c:${v.cor}" ${attr(c)}>${ic(v.ic)}<span>${esc(c.categoria)}</span><b>${pctTxt(c.p)}</b></button>`; }).join('')}</div>`;
}
function blocoGastos(ym, sel) {
  const L = gastosDoMes(ym, sel); const cats = agruparCats(L); if (!cats.length) return '';
  return `<div class="gastos-mini"><button class="gm-topo" data-a="ver-gastos" data-ym="${ym}"><span class="tx"><small>gastos de ${mesNome(ym)}</small><b>${brl(somaV(L))}</b></span>${ic('dir')}</button>${ritmoHtml(ritmo(ym, null, sel))}
    ${faixaGastos(cats, (c) => `data-gasto="${esc(c.categoria)}" data-ym="${ym}"${sel ? ' data-ct="1"' : ''}`)}</div>`;
}

/** Janela de uma categoria: total, comparação, limite, meses e os gastos (editáveis sem sair dela). */
function abrirGasto(cat, ymIni, sel) {
  let ym = ymIni; let so = null; let v = visualCat(cat);
  const mesHoje = ymDe(A.hoje); const fim = ymIni > mesHoje ? ymIni : mesHoje > somaMes(ymIni, 5) ? somaMes(ymIni, 2) : mesHoje;
  const el = abrirViva(() => {
    v = visualCat(cat); const L = gastosDoMes(ym, sel).filter((l) => catDe(l) === cat).sort((a, b) => b.data.localeCompare(a.data)); const total = somaV(L);
    const prim = A.E.lancamentos.reduce((m, l) => (ymDe(l.data) < m ? ymDe(l.data) : m), fim);
    const meses = Array.from({ length: 6 }, (_, i) => somaMes(fim, i - 5)).filter((m) => m >= prim).map((m) => ({ m, v: somaV(gastosDoMes(m, sel).filter((l) => catDe(l) === cat)) }));
    const max = Math.max(1, ...meses.map((x) => x.v)); const o = limiteDe(cat, ym);
    const grupos = new Map(); for (const l of L) { const k = norm(l.descricao || ''); if (!k) continue; const g = grupos.get(k) || { k, nome: l.descricao, n: 0, v: 0 }; g.n++; g.v += Number(l.valor) || 0; grupos.set(k, g); }
    const locais = [...grupos.values()].filter((g) => g.n > 1).sort((a, b) => b.v - a.v).slice(0, 4); if (so && !grupos.has(so)) so = null;
    const lista = so ? L.filter((l) => norm(l.descricao || '') === so) : L;
    const resta = o ? arred(o.valor - total) : 0; const dias = ym === mesHoje ? +fimDoMes(ym).slice(8) - +A.hoje.slice(8) + 1 : 0;
    return `<div class="gc" style="--c:${v.cor}"><div class="gc-topo">${cat === SEM_CAT ? `<span class="cat-ic g">${ic(v.ic)}</span>` : `<button type="button" class="cat-ic g cat-tr" data-gic aria-label="Trocar o ícone e a cor">${ic(v.ic)}<i>${ic('lapis')}</i></button>`}<span><small>${mesNome(ym)}${sel ? ' · só as contas filtradas' : ''}</small><b>${brl(total)}</b></span></div>${ritmoHtml(ritmo(ym, cat, sel))}
      ${meses.length > 1 ? `<div class="gc-meses">${meses.map((x) => `<button data-gmes="${x.m}" class="${x.m === ym ? 'on' : ''}" aria-label="${mesCurto(x.m)}: ${brl(x.v)}"><span>${x.v ? curto(x.v) : '—'}</span><i style="height:${x.v ? Math.max(4, (x.v / max) * 84) : 2}px"></i><small>${MESES[+x.m.slice(5) - 1]}</small></button>`).join('')}</div>` : ''}
      ${cat === SEM_CAT ? '<p class="gc-dica">Toque em um gasto para dar uma categoria a ele.</p>' : o ? `<button class="gc-lim" data-glim><span><small>limite do mês</small><b class="${resta < 0 ? 'neg' : ''}">${resta < 0 ? `passou ${brl(-resta)}` : `restam ${brl(resta)}`}</b><small>${brl(total)} de ${brl(o.valor)}${resta > 0 && dias > 0 ? ` · dá ${brl(Math.floor((resta / dias) * 100) / 100)} por dia` : ''}</small></span><span class="trilho${resta < 0 ? ' estourou' : ''}"><i style="width:${Math.min(100, (total / o.valor) * 100)}%"></i></span></button>` : `<button class="btn mini" data-glim>${ic('alvo')} definir limite do mês</button>`}</div>
      ${locais.length ? `<div class="sec">Onde se repete</div><div class="faixa-cats solto" style="--c:${v.cor}">${locais.map((g) => `<button data-glocal="${esc(g.k)}" class="${so === g.k ? 'on' : ''}"><span>${esc(g.nome)}</span><b>${g.n}× · ${brl(g.v)}</b></button>`).join('')}</div>` : ''}
      <div class="sec">${lista.length} gasto${lista.length === 1 ? '' : 's'}${so ? ` · ${brl(somaV(lista))}` : ''}</div>${lista.length ? `<div class="lista">${lista.map((l) => linhaLanc(l, { mostrarData: true })).join('')}</div>` : '<p class="txt">Nenhum gasto nesta categoria em ' + mesNome(ym) + '.</p>'}`;
  }, { titulo: esc(cat) });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gmes],[data-glocal],[data-glim],[data-gic]'); if (!b) return; if (b.dataset.gic !== undefined) { escolherVisual(cat); return; }
    if (b.dataset.gmes) { ym = b.dataset.gmes; so = null; atualizarVivas(); } else if (b.dataset.glocal) { so = so === b.dataset.glocal ? null : b.dataset.glocal; atualizarVivas(); } else formLimite(cat, ym);
  });
}
function formLimite(cat, ym, costume = 0) {
  const o = limiteDe(cat, ym);
  formSimples(`limite de ${mesNome(ym)}`, [{ k: 'valor', r: `Quanto quer gastar no máximo em ${esc(cat)} (R$)`, tipo: 'num', obrig: true }], { valor: o ? o.valor : costume ? Math.round(costume / 10) * 10 : '' }, {
    extra: costume ? `<p class="mut">Costuma dar ${brl(costume)} por mês.</p>` : '',
    aoSalvar: async (d) => {
      if (!(d.valor > 0)) return 'Informe um valor maior que zero';
      await alterar((E) => { let x = E.orcamento.find((y) => y.mes === ym && y.categoria === cat); if (x) x.valor = arred(d.valor); else { x = { id: `O-${ym}-${norm(cat).replace(/ /g, '-')}`, mes: ym, categoria: cat, valor: arred(d.valor) }; delete E.excluidos[x.id]; E.orcamento.push(x); } return [x]; }, 'Limite salvo');
    },
    aoExcluir: o ? async () => { await alterar((E, t) => { excluirRegistro(E, 'orcamento', o.id, t); return []; }, 'Limite retirado'); return true; } : null,
  });
}
