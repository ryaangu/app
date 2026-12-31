// =====================================================================================
//  Cartões e faturas: deck de cartões, linha do tempo das faturas e a fatura escolhida na própria tela
//  A.ui.cartao: id ou '*' (todos). A.ui.fatRef: mês da fatura (o do vencimento). A.ui.fatSo: categoria filtrada.
// =====================================================================================
const cartoesAtivos = () => A.E.cartoes.filter((c) => c.ativo !== false);
const corDoCartao = (id) => { const xs = cartoesAtivos(); const i = xs.findIndex((c) => c.id === id); return corCartao(xs[i] || A.E.cartoes.find((c) => c.id === id) || {}, Math.max(0, i)); };
const nomeCurtoCartao = (id) => nomeCartao(id).replace(/^cart[aã]o\s+(?=\S)/i, '');
const diasAte = (iso) => Math.round((dataDe(iso) - dataDe(A.hoje)) / 864e5);
const diaMes = (iso) => `${+iso.slice(8)} ${MESES[+iso.slice(5, 7) - 1]}`;
const SIT_FAT = { aberta: ['', 'aberta'], fechada: ['av', 'fechada'], vencida: ['neg', 'vencida'], paga: ['pos', 'paga'] };
function quandoVence(f) {
  if (f.situacao === 'paga') return 'paga'; const d = diasAte(f.vencimento);
  return d === 0 ? 'vence hoje' : d === 1 ? 'vence amanhã' : d === -1 ? 'venceu ontem' : d < 0 ? `há ${-d} dias` : d <= 45 ? `em ${d} dias` : `em ${Math.round(d / 30.4)} meses`;
}
const precisaPagar = (f) => ['fechada', 'vencida'].includes(f.situacao) && f.devedor > 0.004;

/** Quadros das faturas, por vencimento (Totais e "todos" em Cartões). */
function quadrosFaturas(fs) {
  return `<div class="fq" style="--n:${fs.length}">${[...fs].sort((a, b) => a.vencimento.localeCompare(b.vencimento) || b.total - a.total).map((f) => { const [cls, rot] = SIT_FAT[f.situacao]; const chave = `${esc(f.cartao_id)}|${f.ref}`; const pct = f.total > 0 ? Math.min(100, (f.pago / f.total) * 100) : 0;
    return `<div class="fq-q${f.situacao === 'paga' ? ' paga' : ''}" role="button" tabindex="0" style="--c:${corDoCartao(f.cartao_id)}" data-ver-fatura="${chave}" aria-label="Fatura ${esc(nomeCartao(f.cartao_id))}, ${brl(f.total)}, ${rot}"><span class="fq-t"><span class="fq-dia"><b>${+f.vencimento.slice(8)}</b><small>${MESES[+f.vencimento.slice(5, 7) - 1]}</small></span><span class="fq-n"><b>${esc(nomeCurtoCartao(f.cartao_id))}</b><small class="${cls}">${f.deles ? `${esc(A.C.cartoes[f.cartao_id].pagador)} · ` : ''}${f.situacao === 'paga' ? `${ic('ok')} paga` : quandoVence(f)}</small></span></span>
      <strong>${brl(f.total)}</strong>${f.previsto > 0.004 ? `<small class="fq-p">${brl(f.previsto)} previsto</small>` : ''}${pct > 0 && pct < 100 ? `<small class="fq-p">pago ${brl(f.pago)}, falta ${brl(f.devedor)}</small>` : ''}${precisaPagar(f) ? `<span class="btn mini fq-b" role="button" tabindex="0" data-pagar-fatura="${chave}">pagar</span>` : ''}${pct > 0 && pct < 100 ? `<i class="fq-l"><i style="width:${pct}%"></i></i>` : ''}</div>`; }).join('')}</div>`;
}
function blocoFaturas(ym) {
  const fs = A.C.faturas.filter((f) => f.ref === ym && f.total > 0.004); if (!fs.length) return ''; const soMeus = fs.filter((f) => !f.deles); const meus = soMeus.length ? soMeus : fs; const tot = arred(meus.reduce((a, f) => a + f.total, 0)); const falta = arred(meus.reduce((a, f) => a + Math.max(0, f.devedor), 0));
  return `<div class="sec">Faturas de ${mesNome(ym)}</div><div class="gt"><b>${brl(tot)}</b><span class="ritmo ${falta > 0.004 ? '' : 'menos'}">${falta > 0.004 ? (falta < tot - 0.004 ? `falta pagar ${brl(falta)}` : fs.every((f) => f.situacao === 'aberta') ? `${brl(meus.reduce((a, f) => a + f.real, 0))} já lançado` : 'nada pago ainda') : 'tudo pago'}</span></div>${quadrosFaturas(fs)}`;
}

// ------------------------------------------------------------------ linha do tempo
function mesesFatura(cid) {
  const m = new Map(); for (const f of A.C.faturas) if ((cid === '*' ? !f.deles && cartoesAtivos().some((c) => c.id === f.cartao_id) : f.cartao_id === cid)) { const x = m.get(f.ref) || { ref: f.ref, fs: [], total: 0, real: 0, devedor: 0 }; x.fs.push(f); x.total += f.total; x.real += f.real; x.devedor += Math.max(0, f.devedor); m.set(f.ref, x); }
  const refs = [...m.keys()].filter((r) => m.get(r).total > 0.004).sort(); if (!refs.length) return []; const h = ymDe(A.hoje);
  const de = refs[0] < somaMes(h, -12) ? somaMes(h, -12) : refs[0]; const ate = refs[refs.length - 1] > somaMes(h, 12) ? somaMes(h, 12) : refs[refs.length - 1]; const out = [];
  for (let r = de; r <= ate; r = somaMes(r, 1)) out.push(m.get(r) || { ref: r, fs: [], total: 0, real: 0, devedor: 0 });
  for (const x of out) { const s = x.fs.map((f) => f.situacao); x.sit = s.includes('vencida') ? 'vencida' : s.includes('fechada') ? 'fechada' : s.includes('aberta') ? 'aberta' : s.length ? 'paga' : ''; }
  return out;
}
const refPadrao = (ms) => (ms.filter((x) => ['vencida', 'fechada'].includes(x.sit) && x.devedor > 0.004).pop() || ms.find((x) => x.sit === 'aberta') || ms[ms.length - 1])?.ref;
/** Os meses ocupam a largura quando todos cabem; senão, rolam de lado. */
function linhaTempo(ms, ref, cor, { attr = 'ref', chave = `${A.ui.cartao}|${A.ui.fatRef}`, oque = '' } = {}) {
  const G = 8; const H = 150; const W = Math.max(98, Math.min(240, Math.floor((larguraUtil() - (pc() ? 48 : 24) + G) / ms.length) - G)); const max = Math.max(1, ...ms.map((x) => x.total)); const cx = (i) => i * (W + G) + W / 2; const cy = (v) => 100 - (v / max) * 52; const larg = ms.length * (W + G) - G;
  const P = ms.map((x, i) => [cx(i), cy(x.total)]); let corte = ms.findIndex((x) => x.sit === 'aberta'); if (corte < 0) corte = ms.length - 1;
  const trecho = (a, b) => { let d = `M${P[a][0]} ${P[a][1].toFixed(1)}`; for (let i = a + 1; i <= b; i++) { const mx = (P[i - 1][0] + P[i][0]) / 2; d += `C${mx} ${P[i - 1][1].toFixed(1)} ${mx} ${P[i][1].toFixed(1)} ${P[i][0]} ${P[i][1].toFixed(1)}`; } return d; };
  const tudo = trecho(0, ms.length - 1);
  return `<div class="lt" data-chave="${esc(chave)}" style="--c:${cor};--lw:${W}px"><div class="lt-in" style="width:${larg}px;height:${H}px">
    <div class="lt-cols">${ms.map((x) => `<button class="lt-m ${x.sit}${x.ref === ref ? ' on' : ''}" data-ct="${attr}" data-v="${x.ref}" aria-pressed="${x.ref === ref}" aria-label="${mesNome(x.ref)}: ${brl(x.total)}, ${oque || x.sit || 'sem fatura'}"><small>${mesCurto(x.ref)}</small><b${x.total - x.real > 0.004 ? ` class="prev" data-dica="inclui ${brl(x.total - x.real)} previsto"` : ''}>${brl(x.total)}</b></button>`).join('')}</div>
    <svg viewBox="0 0 ${larg} ${H}" width="${larg}" height="${H}" aria-hidden="true"><defs><linearGradient id="lt-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cor}" stop-opacity=".34"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></linearGradient></defs>
      ${ms.length > 1 ? `<path d="${tudo}V118H${P[0][0]}Z" fill="url(#lt-g)"/>${corte > 0 ? `<path class="lt-l" d="${trecho(0, corte)}"/>` : ''}${corte < ms.length - 1 ? `<path class="lt-l fut" d="${trecho(corte, ms.length - 1)}"/>` : ''}` : ''}
      ${ms.map((x, i) => `<circle class="lt-p ${x.sit}" cx="${P[i][0]}" cy="${P[i][1].toFixed(1)}" r="${x.ref === ref ? 6.5 : 5}"/>`).join('')}</svg></div></div>`;
}

/** Sóbrio: o número da tela sobe para o alto, uma vez só. Tira de `h` o primeiro título com valor e devolve [título, resto]. */
function destaque(h) { if (!sobrio()) return ['', h]; let d = ''; const r = h.replace(/<div class="sec">[^<]*<\/div><div class="gt">.*?<\/div>|<div class="ct-h">.*?<\/div>/s, (x) => { d = `<section class="ct-topo">${x}</section>`; return ''; }); return [d, r]; }
// ------------------------------------------------------------------ tela
function telaCartoes() {
  const cards = cartoesAtivos(); const topo = topoVoltar('cartões e faturas', `<button class="ib" data-a="novo-cartao" aria-label="Novo cartão">${ic('mais')}</button>`);
  if (!cards.length) return `${topo}<div class="vazio"><div class="ic">${ic('cartao')}</div>Cadastre seu cartão para lançar compras e ver as faturas.<br><br><button class="btn pri" data-a="novo-cartao">Adicionar cartão</button></div>`;
  if (cards.length === 1) A.ui.cartao = cards[0].id; else if (!A.ui.cartao || (A.ui.cartao !== '*' && !cards.some((c) => c.id === A.ui.cartao))) A.ui.cartao = '*';
  const cid = A.ui.cartao; const todos = cid === '*'; const ms = mesesFatura(cid); const cor = todos ? 'var(--pri)' : corDoCartao(cid); const corLinha = todos ? '#6C86D6' : cor;
  if (!ms.some((x) => x.ref === A.ui.fatRef)) A.ui.fatRef = refPadrao(ms); const ref = A.ui.fatRef;
  // no deck, o que pede atenção em cada cartão: a fatura a pagar ou, se não houver, a aberta
  const resumo = (c) => { const fs = A.C.faturas.filter((f) => f.cartao_id === c.id); const pend = fs.filter(precisaPagar); const ab = fs.find((f) => f.situacao === 'aberta'); return pend.length ? { v: arred(pend.reduce((a, f) => a + f.devedor, 0)), t: pend.some((f) => f.situacao === 'vencida') ? 'vencida' : `pagar até ${diaMes(pend[0].vencimento)}`, cls: 'av' } : { v: ab?.real || 0, t: ab ? `aberta · ${mesCurto(ab.ref)}` : 'sem compras', cls: '' }; };
  const rs = cards.map((c) => [c, resumo(c)]);
  const deck = cards.length > 1 ? `<div class="ct-deck" data-deck="ct"><button class="ct-c tudo${todos ? ' on' : ''}" data-ct="cartao" data-v="*" aria-pressed="${todos}">${ic('cartao')}<b>todos</b><strong>${brl(rs.reduce((a, [c, r]) => a + (c.pagador ? 0 : r.v), 0))}</strong><small>${((n) => `${n} ${n === 1 ? 'cartão' : 'cartões'}`)(cards.filter((c) => !c.pagador).length)}</small></button>${rs.map(([c, r]) => `<button class="ct-c${cid === c.id ? ' on' : ''}" style="--c:${corDoCartao(c.id)}" data-ct="cartao" data-v="${esc(c.id)}" aria-pressed="${cid === c.id}">${ic('cartao')}<b>${esc(nomeCurtoCartao(c.id))}</b><strong>${brl(r.v)}</strong><small class="${r.cls}">${r.t}</small></button>`).join('')}</div>` : '';
  if (!ms.length) return `${topo}<div id="sinc" class="sinc"></div>${deck}<div class="vazio"><div class="ic">${ic('cartao')}</div>Nenhuma compra neste cartão ainda.<br><br><button class="btn pri" data-a="gasto-cartao" data-id="${esc(todos ? cards[0].id : cid)}">${ic('mais')} Adicionar compra</button></div>`;
  const [num, corpo] = destaque(todos ? (blocoFaturas(ref) || '<p class="txt">Nenhuma fatura neste mês.</p>') + (temParcelas() ? `<div class="acoes"><button class="btn" data-a="antecipar">${ic('ordem')} antecipar parcelas</button></div>` : '') : acoesCurtas(detalheFatura(cid, ref)));
  return `${topo}<div id="sinc" class="sinc"></div>${num}${deck}${linhaTempo(ms, ref, corLinha)}${corpo}`;
}
/** Cartão que outra pessoa paga: quanto ela já deixou e quanto falta para a próxima fatura. */
function blocoColchao(cid) {
  const s = A.C.situacaoColchao(cid); if (!s) return ''; const f = s.f;
  const nota = s.falta > 0.004 ? `<span>${f?.situacao === 'aberta' ? 'até agora faltam' : 'faltam'} <b>${brl(s.falta)}</b>${botaoCopiar('o valor que falta')}</span><small>${s.cobriu > 0.004 ? `você cobriu ${brl(s.cobriu)}${f ? '; ' : ''}` : ''}${f ? `fatura de ${mesNome(f.ref)}, vence ${ddmm(f.vencimento)}` : ''}</small>` : `<small>${f ? `${ic('ok')} cobre a fatura de ${mesNome(f.ref)}` : 'nenhuma fatura a pagar'}</small>`;
  return `<div class="cl-b"><div class="cl-t"><small>colchão de ${esc(s.nome)}</small><strong>${brl(s.guardado)}</strong></div><div class="cl-n">${nota}</div><button class="btn mini" data-a="colchao" data-id="${esc(cid)}">${ic('mais')} depósito</button></div>`;
}
function detalheFatura(cid, ref) {
  const c = A.E.cartoes.find((x) => x.id === cid); const f = A.C.faturas.find((x) => x.cartao_id === cid && x.ref === ref) || faturaVazia(cid, ref); const chave = `${esc(cid)}|${ref}`; const sit = SIT_FAT[f.situacao] || ['', f.situacao];
  const fs = A.C.faturas.filter((x) => x.cartao_id === cid); const usado = fs.reduce((a, x) => a + Math.max(0, x.compras.filter((l) => !l.serie_id || l.data <= A.hoje).reduce((s, l) => s + (Number(l.valor) || 0), 0) - x.pago), 0); // compras firmes ainda não pagas
  const lim = Number(c.limite) || 0; const disp = lim - usado; const lin = (r, v, cls = '') => `<div><span>${r}</span><b class="${cls}">${v}</b></div>`;
  const det = `<section class="ct-det" data-cid="${esc(cid)}" style="--c:${corDoCartao(cid)}"><div class="ct-h"><span class="${sit[0]}">fatura ${sit[1]}</span><strong>${brl(f.real)}${botaoCopiar('o valor da fatura')}</strong></div>${blocoColchao(cid)}
      <div class="ct-l">${f.previsto > 0.004 ? lin('com o previsto', brl(f.total)) : ''}${f.pago > 0.004 && f.devedor > 0.004 ? lin('já pago', brl(f.pago)) + lin('falta pagar', brl(f.devedor)) : ''}${f.situacao === 'aberta' ? lin('melhor dia de compra', diaMes(f.fechamento)) : lin('fechou em', diaMes(f.fechamento))}${lin('vencimento', `${diaMes(f.vencimento)}${f.situacao === 'paga' ? '' : ` · ${quandoVence(f).replace(/^vence /, '')}`}`, f.situacao === 'vencida' ? 'neg' : '')}</div>
      ${lim > 0 ? `<div class="cc-lim"><span class="trilho"><i style="width:${Math.min(100, Math.max(0, (usado / lim) * 100))}%"></i></span><div><span>usado ${brl(usado)}</span><span class="${disp < 0 ? 'neg' : ''}">disponível <b>${brl(disp)}</b></span></div></div>` : ''}
      <div class="ct-a">${f.devedor > 0.004 && f.real > 0.004 ? `<button class="btn ${precisaPagar(f) ? 'pri' : ''}" data-pagar-fatura="${chave}">${ic('ok')} ${precisaPagar(f) ? 'pagar' : 'antecipar'}</button>` : ''}<button class="btn${precisaPagar(f) ? '' : ' pri'}" data-a="gasto-cartao" data-id="${esc(cid)}" data-ref="${ref}">${ic('mais')} compra</button>
        <button class="btn" data-acertar-fatura="${chave}">${ic('alvo')} acertar com o banco</button><button class="btn" data-a="importar" data-cartao="${esc(cid)}" data-ref="${ref}">${ic('foto')} importar</button>${temParcelas(cid) ? `<button class="btn" data-a="antecipar" data-id="${esc(cid)}">${ic('ordem')} antecipar parcelas</button>` : ''}<button class="btn" data-editar-cartao="${esc(cid)}">${ic('lapis')} cartão</button></div></section>`; const p = pecasFatura(f, cid, ref, A.ui.fatSo); const depois = p.confirmar + p.previsto; const n = colunas();
  if (n === 1) return det + p.compras + depois; if (pc()) return n === 3 && depois ? principalELado(p.compras, det, depois) : principalELado(p.compras, det + depois);
  return n === 3 && depois ? emColunas(det, p.compras, depois) : emColunas(det + depois, p.compras);
}
const faturaVazia = (cid, ref) => ({ cartao_id: cid, ref, compras: [], pagamentos: [], real: 0, previsto: 0, aConfirmar: 0, total: 0, pago: 0, devedor: 0, situacao: 'sem compras', ...datasDaFatura(A.E.cartoes.find((c) => c.id === cid) || {}, ref) });
/** Categorias, compras lançadas, a confirmar e previstas de uma fatura (na tela e na janela). */
const listasFatura = (...a) => { const p = pecasFatura(...a); return p.compras + p.confirmar + p.previsto; };
function pecasFatura(f, cid, ref, so) {
  const lanc = f.compras.filter((l) => !l.prevista && !l._aConfirmar); const cats = agruparCats(lanc); if (so && !cats.some((c) => c.categoria === so)) so = null;
  const ord = (a, b) => b.data.localeCompare(a.data); const vis = (so ? lanc.filter((l) => catDe(l) === so) : lanc).sort(ord); const linhas = (ls) => ls.map((l) => linhaLanc(l, { mostrarData: true })).join('');
  return { compras: `${cats.length > 1 ? `<div class="faixa-fat">${faixaGastos(cats, (c) => `data-fcat="${esc(c.categoria)}"`, so)}</div>` : ''}
    <div class="sec">${so ? `${esc(so)} · ` : ''}${vis.length} compra${vis.length === 1 ? '' : 's'}${so ? ` · ${brl(somaV(vis))}` : ''}</div>${vis.length || f.pagamentos.length ? `<div class="lista">${so ? '' : linhas(f.pagamentos)}${linhas(vis)}</div>` : '<p class="txt">Nenhuma compra lançada ainda.</p>'}`,
    confirmar: f.aConfirmar > 0.004 ? `<div class="sec">A confirmar · ${brl(f.aConfirmar)}</div><p class="txt">Repetições que devem cair nesta fatura. Quando aparecerem no app do banco, clique em "a confirmar" (no celular, arraste para a direita) e passam para lançado.</p><div class="acoes" style="padding:0 16px 10px"><button class="btn mini" data-a="confirmar-fatura" data-id="${esc(cid)}" data-ref="${ref}">${ic('ok')} confirmar todas</button></div><div class="lista prevs">${linhas(f.compras.filter((l) => l._aConfirmar).sort(ord))}</div>` : '',
    previsto: f.previsto - f.aConfirmar > 0.004 ? `<div class="sec">Previsto pela média · ${brl(f.previsto - f.aConfirmar)}</div><p class="txt">Estimativa pela média de gastos; some quando as compras de verdade forem lançadas. <a href="#previsoes">Ajustar</a></p><div class="lista prevs">${linhas(f.compras.filter((l) => l.prevista).sort(ord))}</div>` : '' };
}
/** Depois de cada desenho: a linha do tempo volta para onde estava ou centraliza o mês escolhido. */
let ltVisto = ''; let ltX = 0; let deckX = 0; let deckDe = '';
function ajustarCartoes() {
  const d = document.querySelector('.ct-deck'); if (d) { if (deckDe !== d.dataset.deck) { deckDe = d.dataset.deck; deckX = 0; } d.scrollLeft = deckX; d.addEventListener('scroll', () => { deckX = d.scrollLeft; }, { passive: true }); }
  const lt = document.querySelector('.lt'); if (!lt) { ltVisto = ''; return; } const chave = lt.dataset.chave; const on = lt.querySelector('.on');
  if (chave !== ltVisto && on) { const alvo = on.offsetLeft - (lt.clientWidth - on.offsetWidth) / 2; const suave = ltVisto.split('|')[0] === chave.split('|')[0]; lt.scrollLeft = suave ? ltX : alvo; if (suave) lt.scrollTo({ left: alvo, behavior: 'smooth' }); ltX = alvo; ltVisto = chave; } else lt.scrollLeft = ltX;
  lt.addEventListener('scroll', () => { ltX = lt.scrollLeft; }, { passive: true });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('#raiz [data-ct], #raiz [data-fcat]'); if (!b || b.dataset.gasto) return;
  if (b.dataset.fcat) A.ui.fatSo = A.ui.fatSo === b.dataset.fcat ? null : b.dataset.fcat;
  else if (b.dataset.ct === 'ref') { A.ui.fatRef = b.dataset.v; A.ui.fatSo = null; }
  else if (b.dataset.ct === 'pqref') A.ui.pqRef = b.dataset.v; else if (b.dataset.ct === 'pq') { A.ui.pq = b.dataset.v; A.ui.pqRef = null; }
  else { A.ui.cartao = b.dataset.v; A.ui.fatRef = null; A.ui.fatSo = null; }
  render();
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.fq-q, .fq-b')) { e.preventDefault(); e.target.click(); } });
// deslizar o resumo do cartão: para a esquerda, a próxima fatura; para a direita, a anterior (o mesmo que tocar na linha do tempo)
(() => {
  let g = null; document.addEventListener('touchstart', (e) => { const p = e.touches[0]; g = e.touches.length === 1 && !pilha.length && e.target.closest('#raiz .ct-det') ? { x: p.clientX, y: p.clientY, em: Date.now() } : null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!g) return; const p = e.changedTouches[0]; const dx = p.clientX - g.x; const dy = p.clientY - g.y; const vale = Date.now() - g.em < 600 && Math.abs(dx) > 64 && Math.abs(dy) < Math.abs(dx) * 0.5; g = null; if (!vale) return;
    const s = dx < 0 ? 1 : -1; const refs = mesesFatura(A.ui.cartao).map((m) => m.ref); const r = refs[refs.indexOf(A.ui.fatRef) + s]; if (r) { A.ui.fatRef = r; A.ui.fatSo = null; render(); }
    document.querySelector('.ct-det')?.animate(r ? [{ transform: `translateX(${s * 48}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }] : [{ transform: 'none' }, { transform: `translateX(${s * -14}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
  }, { passive: true });
  document.addEventListener('touchcancel', () => { g = null; }, { passive: true });
})();
