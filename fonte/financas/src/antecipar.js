// =====================================================================================
//  Antecipar parcelas: com quanto você tem e quando, mostra o que dá para quitar, o efeito nas faturas, no saldo e no respiro, e só muda ao confirmar.
//  No banco, a parcela antecipada entra na fatura aberta daquele dia; aqui é o mesmo: ela muda de fatura (l.fatura), com o desconto já no valor. As contas ficam em nucleo/parcelas.js
//  Desconto do banco por compra, em %: E.config.descontos[chave da compra]
// =====================================================================================
const temParcelas = (cid) => comprasPorParcela(A.C, A.hoje, (c) => refDaCompra(c, A.hoje), { so: 'fut', cid }).length > 0;
/** O estado como ficaria depois de antecipar. Usado na prévia (numa cópia) e ao aplicar. Devolve os registros tocados. */
function mexerParcelas(E, ys, dia) {
  const m = new Map(ys.map((y) => [y.l.id, y])); const out = [];
  for (const l of E.lancamentos) { const y = m.get(l.id); const c = y && E.cartoes.find((k) => k.id === l.cartao_id); if (!c) continue; l.fatura = refDaCompra(c, dia); l.valor = y.p; l.tags = [...new Set([...(l.tags || []), 'antecipada'])]; out.push(l); }
  return out;
}
/** p: {valor, dia, ordem, cid}. Vem do Notas (hub:antecipar) ou da tela de cartões. */
function abrirAntecipar(p = {}) { if (soOlhar()) return;
  const s = { valor: Number(p.valor) || 0, dia: /^\d{4}-\d\d-\d\d$/.test(p.dia || '') && p.dia > A.hoje ? p.dia : A.hoje, ordem: ORDEM_DIV[p.ordem] ? p.ordem : 'fim', fora: new Set(), desc: { ...(A.E.config.descontos || {}) } };
  const v = { soReal: A.ui.soReal, semGuardar: A.ui.aGuardar === false }; const C0 = calcular(comVisao(A.E, v), A.hoje); // sem o plano de socorro: compara só o efeito das parcelas
  const xsDe = () => comprasPorParcela({ ...C0, E: { ...C0.E, config: { ...C0.E.config, descontos: s.desc } } }, A.hoje, (c) => refDaCompra(c, s.dia), { so: 'fut', cid: p.cid }).sort((ORDEM_DIV[s.ordem] || ORDEM_DIV.fim)[1]);
  if (!xsDe().length) { toast('Nenhuma parcela para antecipar'); return; }
  const el = abrirCamada(`<form class="sim gr at">
    <div class="valor"><span>R$</span><input data-t="valor" inputmode="decimal" placeholder="0,00" value="${s.valor ? fmtNum.format(s.valor) : ''}" aria-label="Quanto você tem para antecipar" autocomplete="off"></div>
    <label class="campo">${ic('cal')}<span class="rot">quando</span><span class="esp"></span><input type="date" data-t="dia" value="${s.dia}"></label>
    <label class="campo">${ic('ordem')}<span class="rot">priorizar</span><span class="esp"></span><select data-t="ordem"></select></label>
    <p class="txt at-r" aria-live="polite"></p><div class="at-cab"><span>compras</span><span>desconto do banco</span></div><div class="at-l"></div><div class="at-e"></div>
    <p class="txt">O app só registra. A antecipação de verdade é feita no app do banco.</p><div class="form-pe"><button class="btn largo salvar" disabled>antecipar</button></div></form>`, { titulo: 'antecipar parcelas', ajuda: 'Cada parcela antecipada sai da fatura dela e entra na fatura que estiver aberta no dia escolhido, como no banco. Primeiro o app quita as compras que cabem inteiras; com o que sobra, antecipa as últimas parcelas das outras. As parcelas que já estão nessa fatura, ou antes, seguem normais. Se o banco der desconto, informe a porcentagem ao lado da compra: ela fica guardada. Nada muda até você tocar em antecipar.' });
  const q = (k) => el.querySelector(`[data-t=${k}]`); const lista = el.querySelector('.at-l'); let ys = []; let tm = null;
  const medir = (C) => { const d = saldoDiario(C, A.hoje, addMeses(A.hoje, 12)); return { menor: d.reduce((m, x) => (x.saldo < m.saldo ? x : m)), respiro: respiro(C).valor, serie: d }; }; const antes = medir(C0);
  const ordens = (xs) => { const os = ordensDiv(xs); if (!os.some(([k]) => k === s.ordem)) s.ordem = 'fim'; q('ordem').innerHTML = os.map(([k, [n]]) => `<option value="${k}"${k === s.ordem ? ' selected' : ''}>${n.toLowerCase()}</option>`).join(''); };
  /** Monta as linhas (ao abrir e quando muda a ordem ou o dia). Digitar só atualiza os textos, para o campo não perder o foco. */
  const montar = () => { ordens(xsDe()); lista.innerHTML = xsDe().map((x) => `<div class="campo gr-pq" data-ch="${esc(x.ch)}"><label class="gr-nome"><input type="checkbox" data-t="usa"${s.fora.has(x.ch) ? '' : ' checked'}><span><b>${esc(x.nome)}</b><small class="at-s"></small><small class="at-p"></small></span></label><span class="at-d"><input class="gr-v" data-t="desc" inputmode="decimal" placeholder="0" value="${s.desc[x.ch] ? String(s.desc[x.ch]).replace('.', ',') : ''}" aria-label="Desconto do banco em ${esc(x.nome)}, em porcentagem" autocomplete="off"><i>%</i></span></div>`).join(''); contar(); };
  const contar = () => {
    const xs = xsDe(); const Q = quitarCom(xs.filter((x) => !s.fora.has(x.ch)), s.valor); ys = [...[...Q.cabe].flatMap((x) => x.ls), ...Q.ants];
    for (const n of lista.children) { const x = xs.find((y) => y.ch === n.dataset.ch); if (!x) continue; const pt = Q.partes.get(x); const cb = Q.cabe.has(x); n.classList.toggle('gr-fora', s.fora.has(x.ch)); n.classList.toggle('at-on', cb || !!pt);
      n.querySelector('.at-s').textContent = `${x.ls.length === 1 ? 'última parcela' : `${x.ls.length} parcelas`}, ${brl(x.mes || x.ls[0].v)} por mês, até ${mesCurto(x.ate)} · ${x.cartao}`; n.querySelector('.at-p').textContent = cb ? `Quita por ${brl(x.p)}${x.v - x.p > 0.004 ? `, economiza ${brl(x.v - x.p)}` : ''}` : pt ? `Antecipa ${pt.n === 1 ? 'a última' : `as ${pt.n} últimas`} por ${brl(pt.v)}: acaba em ${mesCurto(pt.ate)}` : ''; }
    const alvos = [...new Set(ys.map((y) => y.l.cartao_id))].map((id) => { const c = A.E.cartoes.find((k) => k.id === id); const r = refDaCompra(c, s.dia); return `${nomeCurtoCartao(id)}, ${mesCurto(r)}, vence ${ddmm(datasDaFatura(c, r).vencimento)}`; });
    el.querySelector('.at-r').innerHTML = !(s.valor > 0) ? 'Digite quanto você tem para ver o que dá para antecipar.' : !ys.length ? 'Ainda não cobre nenhuma parcela inteira.' : `${Q.n ? `Quita <b>${Q.n} compra${Q.n > 1 ? 's' : ''}</b> e libera <b>${brl(Q.mes)} por mês</b>. ` : ''}${Q.np ? `${Q.n ? 'Também antecipa' : 'Antecipa'} <b>${Q.np} parcela${Q.np > 1 ? 's' : ''}</b> de outras. ` : ''}Total: <b>${brl(Q.usa + Q.usaP)}</b>.${Q.eco > 0.004 ? ` Economiza <b class="pos">${brl(Q.eco)}</b>.` : ''}${Q.resta > 0.004 ? ` Sobram ${brl(Q.resta)}.` : ''}<br><small class="mut">Entra na fatura: ${esc(alvos.join('; '))}.</small>`;
    const bt = el.querySelector('.salvar'); bt.disabled = !ys.length; bt.textContent = ys.length ? `antecipar ${ys.length} parcela${ys.length > 1 ? 's' : ''}` : 'antecipar'; el.querySelector('.at-e').innerHTML = ys.length ? efeito() : '';
  };
  const efeito = () => {
    const E = JSON.parse(JSON.stringify(A.E)); mexerParcelas(E, ys, s.dia); const C = calcular(comVisao(E, v), A.hoje); const d = medir(C); const lim = limiteContas(A.E); const col = Number(A.E.config.respiro?.colchao) || 0;
    const tot = (K) => { const m = new Map(); for (const f of K.faturas) if (!f.deles) m.set(f.ref, arred((m.get(f.ref) || 0) + f.total)); return m; }; const a = tot(C0); const b = tot(C); const mud = [...new Set([...a.keys(), ...b.keys()])].sort().map((r) => [r, a.get(r) || 0, b.get(r) || 0]).filter(([, x, y]) => Math.abs(x - y) > 0.004); const menos = mud.filter(([, x, y]) => y < x);
    const lin = (n, sub, x, y, cls = '') => `<div class="item"><span class="tx"><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="vl"><small class="mut">${brl(x)} →</small> <b class="${cls}">${brl(y)}</b></span></div>`;
    const V = d.menor.saldo < -lim - 0.004 ? ['neg', 'alerta', antes.menor.saldo < -lim - 0.004 && d.menor.saldo >= antes.menor.saldo - 0.004 ? 'O saldo já ficava negativo' : 'Vai faltar dinheiro', `O saldo chega a ${brl(d.menor.saldo)} em ${ddmmA(d.menor.data)}. Tente um valor menor ou outra data.`] : d.menor.saldo < -0.004 ? ['av', 'banco', 'Usa o limite da conta', `O saldo chega a ${brl(d.menor.saldo)} em ${ddmmA(d.menor.data)}, dentro do limite de ${brl(lim)}.`] : d.menor.saldo < col - 0.004 ? ['av', 'alerta', 'Cabe, mas aperta', `O menor saldo fica em ${brl(d.menor.saldo)}, em ${ddmmA(d.menor.data)}, abaixo do colchão de ${brl(col)}.`] : ['pos', 'ok', 'Cabe no seu saldo', `O menor saldo em 12 meses fica em ${brl(d.menor.saldo)}, em ${ddmmA(d.menor.data)}.`];
    return `<div class="veredito ${V[0]}"><span class="ico">${ic(V[1])}</span><span><b>${V[2]}</b>${V[3]}</span></div><div class="lista">${lin('menor saldo', 'próximos 12 meses', antes.menor.saldo, d.menor.saldo, corSaldo(d.menor.saldo))}${lin('respiro', 'quanto daria para guardar', antes.respiro, d.respiro)}${mud.filter(([, x, y]) => y > x).map(([r, x, y]) => lin(`faturas de ${mesCurto(r)}`, 'recebe as parcelas', x, y)).join('')}${menos.slice(0, 4).map(([r, x, y]) => lin(`faturas de ${mesCurto(r)}`, '', x, y, 'pos')).join('')}</div>${menos.length > 4 ? `<p class="txt">E mais ${menos.length - 4} ${menos.length > 5 ? 'meses' : 'mês'} com fatura menor, até ${mesCurto(menos.at(-1)[0])}.</p>` : ''}${graficoPrevisto('antecipar', d.serie.filter((x) => x.data <= addMeses(A.hoje, 6)), { movimentos: false })}`;
  };
  const depois = () => { clearTimeout(tm); tm = setTimeout(() => { if (el.isConnected) contar(); }, 220); };
  el.addEventListener('input', (e) => { const k = e.target.dataset.t; if (k === 'valor') { s.valor = lerNumero(e.target.value) || 0; depois(); } else if (k === 'desc') { const ch = e.target.closest('[data-ch]').dataset.ch; const n = Math.max(0, Math.min(90, lerNumero(e.target.value) || 0)); if (n) s.desc[ch] = n; else delete s.desc[ch]; depois(); } });
  el.addEventListener('change', (e) => { const k = e.target.dataset.t; if (k === 'usa') { const ch = e.target.closest('[data-ch]').dataset.ch; if (e.target.checked) s.fora.delete(ch); else s.fora.add(ch); contar(); } else if (k === 'ordem') { s.ordem = e.target.value; montar(); } else if (k === 'dia') { s.dia = q('dia').value > A.hoje ? q('dia').value : A.hoje; montar(); } else if (k === 'desc') ordens(xsDe()); });
  /** O desconto informado fica guardado mesmo sem antecipar: serve para o Notas ordenar pelo maior. */
  const guardarDesc = (E) => { if (JSON.stringify(E.config.descontos || {}) === JSON.stringify(s.desc)) return []; E.config.descontos = { ...s.desc }; return [E.config]; };
  let feito = false; el._aoFechar = () => { clearTimeout(tm); if (!feito && JSON.stringify(A.E.config.descontos || {}) !== JSON.stringify(s.desc)) setTimeout(() => alterar(guardarDesc, 'Descontos guardados'), 0); };
  el.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); clearTimeout(tm); contar(); if (!ys.length) return; const vai = ys;
    feito = true; fecharCamada(); await alterar((E) => [...mexerParcelas(E, vai, s.dia), ...guardarDesc(E)], `${vai.length} parcela${vai.length > 1 ? 's antecipadas' : ' antecipada'}`);
  };
  montar(); if (!s.valor) setTimeout(() => q('valor')?.focus(), 60);
}
