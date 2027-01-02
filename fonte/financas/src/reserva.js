// =====================================================================================
//  Finanças: calculadora da reserva de emergência. Quanto custa um mês essencial (pela média dos gastos reais), quantos meses guardar, quanto já tem e quando chega lá
//  A conta é contaReserva, no core.js. As escolhas ficam em E.config.reserva = {meses, fora: [categoria], v: {categoria: valor}, pqs: [porquinho], porMes}, gravadas ao fechar
//  Nada vira meta sem o dono tocar em "Virar meta"; rendimento não entra na conta
// =====================================================================================
const cobreTxt = (n) => `${fmt1(n)} ${n >= 2 ? 'meses' : 'mês'}`; const fmt1 = (n) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(Math.floor(n * 10 + 1e-6) / 10);
const FASES_RES = { 6: 'O começo: segura um aperto ou uma troca de emprego com carteira assinada.', 8: 'Mais folga para procurar com calma.', 10: 'Aguenta quase um ano sem renda.', 12: 'Um ano inteiro. O mais indicado para quem tem renda que varia.', 24: 'Dois anos. Daqui em diante, vale pensar em investir o resto.' };
function abrirReserva() {
  if (soOlhar()) return; let s = structuredClone(A.E.config.reserva || {}); const era = JSON.stringify(s); let pronto = false;
  const conta = () => contaReserva(A.C, s);
  const html = () => {
    const r = conta(); const pqs = pqAtivos(); const quase = r.cats.filter((x) => x.on).length;
    if (!r.cats.length) return `<p class="txt li-t">Ainda não há um mês inteiro de gastos para usar. Dá para informar à mão.</p><div class="acoes"><button type="button" class="btn pri" data-rs="novo">${ic('mais')} Incluir um gasto</button></div>`;
    const linha = (x) => { const vi = visualCat(x.c); return `<div class="item pl-i or-i${x.on ? ' on' : ''}"><button type="button" class="or-a" data-rs="cat" data-v="${esc(x.c)}" role="checkbox" aria-checked="${x.on}"><span class="cat-ic" style="--c:${vi.cor}">${ic(x.on ? vi.ic : 'mais')}</span><span class="tx"><b>${esc(x.c)}</b><small>${!x.on ? `fora da conta${x.med ? `, costuma dar ${brl(x.med)}` : ''}` : !x.med ? 'incluído por você' : x.v !== x.med ? `você ajustou, costuma dar ${brl(x.med)}` : 'sua média por mês'}</small></span></button>${x.on ? `<button type="button" class="or-v rs-v" data-rs="valor" data-v="${esc(x.c)}" aria-label="Mudar o valor de ${esc(x.c)}">${brl(x.v)}</button>` : `<button type="button" class="btn mini" data-rs="cat" data-v="${esc(x.c)}">incluir</button>`}</div>`; };
    const quando = r.falta <= 0 ? 'Você já tem a reserva inteira.' : r.fim ? `Guardando ${brl(r.porMes)} por mês, fica pronta em <b>${mesNome(r.fim)}</b> (${r.n} ${r.n === 1 ? 'mês' : 'meses'}).` : r.porMes > 0 ? 'Nesse ritmo, leva mais de 50 anos.' : 'Diga quanto dá para guardar por mês e veja quando fica pronta.';
    return `<section class="pl-topo ${r.falta <= 0 ? 'bom' : 'neutro'} li-topo"><small>Sua reserva deve ter</small><strong>${brl(r.alvo)}</strong><span>${r.meses} ${r.meses === 1 ? 'mês' : 'meses'} de ${brl(r.custo)}</span><span class="trilho"><i style="width:${r.pct}%"></i></span><span>${r.falta <= 0 ? `Você tem ${brl(r.tem)}` : `Você tem ${brl(r.tem)}, faltam ${brl(r.falta)}`}${r.custo ? `. Cobre ${cobreTxt(r.cobre)}` : ''}</span></section>
      <div class="sec">Quantos meses guardar</div><div class="chips rs-m">${Object.keys(FASES_RES).map(Number).map((n) => `<button type="button" class="chip${r.meses === n ? ' on' : ''}" data-rs="meses" data-v="${n}" aria-pressed="${r.meses === n}" aria-label="${n} meses">${n}</button>`).join('')}</div><p class="txt">${FASES_RES[r.meses] || ''}</p>
      <div class="sec">Onde está a reserva</div>${pqs.length ? `<div class="chips rs-m">${pqs.map((p) => { const on = r.pqs.includes(p.id); return `<button type="button" class="chip${on ? ' on' : ''}" data-rs="pq" data-v="${esc(p.id)}" aria-pressed="${on}">${esc(p.nome)} · ${brl(A.C.saldoPorquinho(p.id))}</button>`; }).join('')}</div>` : ''}<p class="txt">${pqs.length ? (r.pqs.length ? 'Só conta o que você marcou.' : 'Marque os porquinhos que você usaria numa emergência.') : 'Você ainda não tem porquinho: "Virar meta" cria um.'}</p>
      ${r.falta > 0 ? `<div class="sec">Quanto guardar por mês</div><div class="item pl-i or-i on"><span class="or-a"><span class="cat-ic" style="--c:#2F9F94">${ic('porco')}</span><span class="tx"><b>Por mês</b><small>${s.porMes > 0 ? `nos últimos meses você guardou ${brl(r.costuma)} em média` : r.costuma > 0 ? 'é o que você tem guardado, em média' : 'toque para informar'}</small></span></span><button type="button" class="or-v rs-v" data-rs="porMes" aria-label="Mudar quanto guardar por mês">${brl(r.porMes)}</button></div><p class="txt">${quando}</p>` : `<p class="txt">${quando}</p>`}
      <div class="sec">Custo de um mês · ${brl(r.custo)}</div><p class="txt">${quase === r.cats.length ? 'Tire o que você cortaria num aperto: toque no nome.' : 'Ficou só o essencial. Toque no nome para tirar ou incluir.'}</p><div class="lista">${r.cats.map(linha).join('')}</div><div class="acoes"><button type="button" class="btn" data-rs="novo">${ic('mais')} Incluir um gasto</button></div>
      <div class="pl-pe li-pe"><button type="button" class="btn pri largo" data-rs="meta"${r.alvo > 0 ? '' : ' disabled'}>Virar meta</button></div>`;
  };
  const el = abrirViva(html, { titulo: 'reserva de emergência', ajuda: '<p class="txt">O custo do mês vem dos seus gastos: a média dos últimos meses inteiros, até 3.</p><p class="txt">Compra grande que não se repete puxa a média para cima: toque no valor e ajuste.</p><p class="txt">O rendimento não entra na conta. Por isso, na prática, pode ficar pronta um pouco antes.</p><p class="txt">"Virar meta" põe o valor e o prazo no porquinho, e Economias passa a acompanhar.</p>',
    aoFechar: () => { if (!pronto && JSON.stringify(s) !== era) alterar((E) => { E.config.reserva = s; return [E.config]; }); } });
  const pinta = () => { if (el.isConnected) atualizarVivas(); };
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rs]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.rs; const v = b.dataset.v; const r = conta();
    if (k === 'meses') s.meses = +v; else if (k === 'cat') { const f = new Set(s.fora || []); if (f.has(v)) f.delete(v); else f.add(v); s.fora = [...f]; }
    else if (k === 'pq') { const f = new Set(r.pqs); if (f.has(v)) f.delete(v); else f.add(v); s.pqs = [...f]; }
    else if (k === 'valor') { const x = r.cats.find((y) => y.c === v); formSimples(x.c, [{ k: 'valor', r: 'Quanto custa por mês (R$)', tipo: 'num', vazio: true, dica: x.med ? `Em branco, volta para a sua média: ${brl(x.med)}.` : 'Em branco, sai da lista.' }], { valor: x.v }, { aoSalvar: async (d) => { s.v = { ...(s.v || {}) }; if (d.valor === null || arred(d.valor) === x.med) delete s.v[v]; else s.v[v] = arred(Math.max(0, d.valor)); setTimeout(pinta, 0); } }); return; }
    else if (k === 'novo') { formSimples('incluir um gasto', [{ k: 'nome', r: 'O que é', obrig: true }, { k: 'valor', r: 'Quanto custa por mês (R$)', tipo: 'num', obrig: true }], {}, { extra: '<p class="mut">Para o que você ainda não lança aqui. Só entra nesta conta.</p>', aoSalvar: async (d) => { const n = d.nome.trim(); if (!(d.valor > 0)) return 'Informe um valor maior que zero'; if (r.cats.some((y) => norm(y.c) === norm(n))) return 'Já está na lista: toque no valor para mudar'; s.v = { ...(s.v || {}), [n]: arred(d.valor) }; setTimeout(pinta, 0); } }); return; }
    else if (k === 'porMes') { formSimples('guardar por mês', [{ k: 'valor', r: 'Quanto dá para guardar por mês (R$)', tipo: 'num', vazio: true }], { valor: r.porMes || null }, { extra: r.costuma > 0 ? `<p class="mut">Nos últimos meses você guardou ${brl(r.costuma)} em média.</p>` : '', aoSalvar: async (d) => { if (d.valor > 0) s.porMes = arred(d.valor); else delete s.porMes; setTimeout(pinta, 0); } }); return; }
    else if (k === 'meta') {
      const ps = pqAtivos().filter((p) => r.pqs.includes(p.id)); let id = ps[0]?.id || null; if (ps.length > 1) { id = await escolher('pôr a meta em qual?', ps.map((p) => ({ valor: p.id, rotulo: p.nome }))); if (!id) return; }
      const outros = arred(ps.filter((p) => p.id !== id).reduce((a, p) => a + A.C.saldoPorquinho(p.id), 0)); const meta = arred(Math.max(r.alvo - outros, 0)); const novo = !id; pronto = true; fecharCamada();
      await alterar((E) => { let p = E.porquinhos.find((y) => y.id === id); if (!p) { p = { id: uid('P'), nome: 'Reserva de emergência', ordem: E.porquinhos.length }; E.porquinhos.push(p); id = p.id; } p.meta = meta; p.data_meta = r.falta > 0 && r.fim ? fimDoMes(r.fim) : null; E.config.reserva = { ...s, pqs: novo ? [id] : r.pqs }; return [p, E.config]; }, novo ? 'Porquinho criado com a meta' : 'A reserva virou meta');
      A.ui.pq = id; irPara('#economias'); render(); return;
    }
    pinta();
  });
  return el;
}
/** Em Economias: quanto a reserva cobre. Antes de a pessoa dizer onde ela está, só o convite. */
function blocoReserva() {
  const cfg = A.E.config.reserva; const r = contaReserva(A.C, cfg || {}); if (!r.cats.length) return ''; const bt = (t) => `<div class="acoes"><button class="btn" data-a="reserva">${ic('boia')} ${t}</button></div>`;
  if (!cfg || !r.pqs.length || !r.custo) return `<div class="sec">Reserva de emergência</div><p class="txt">Veja quanto você precisa guardar, pelo que gasta de verdade.</p>${bt('Calcular')}`;
  const txt = r.falta > 0 ? `de ${r.meses} meses de gastos; faltam ${brl(r.falta)}` : `de gastos cobertos; a reserva está completa`;
  return `${sobrio() ? numero('reserva', 'Reserva de emergência', cobreTxt(r.cobre), r.falta > 0 ? '' : 'pos', txt) : `<div class="sec">Reserva de emergência</div><p class="txt"><b>${cobreTxt(r.cobre)}</b> ${txt}.</p>`}${bt('Ver a conta')}`;
}
