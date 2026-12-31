// =====================================================================================
//  Plano para sair do vermelho: medidas que você liga e desliga, com o saldo previsto recalculado na hora.
//  A conta é a do próprio app, com o estado que ficaria depois de aplicar: o que aparece aqui é o que acontece.
//  A.ui.plano: { cats: { categoria: quanto a menos por mês }, series: [ids], mover: [ids], eco, pq }
// =====================================================================================
const FIXAS = /morad|alug|condom|saude|impost|educa|encarg|combust|transport|mercado|seguro|pet|racao/; // repetições que não faz sentido sugerir pausar
const mesesPlano = () => [1, 2, 3].map((i) => somaMes(ymDe(A.hoje), i));
const passoDe = (v) => (v >= 400 ? 50 : v >= 150 ? 20 : 10);
/** O que dá para mexer, a partir dos dados de hoje. */
function medidas() {
  const E = A.E; const fim = addMeses(A.hoje, 3); const lancs = semDeles(E, E.lancamentos.filter((l) => !l.cancelado && !estaCongelado(E, l))); const jaTem = new Set(E.orcamento.filter((o) => mesesPlano().includes(o.mes)).map((o) => o.categoria));
  const M = mediasPrevisao(E, lancs, A.hoje); const mes = (m) => (m.calcD + Object.values(m.calcC).reduce((a, v) => a + v, 0)) * 30.4; const cheio = mes(M);
  const nomes = [...new Set(lancs.filter(M.naJanela).map(catDe))].filter((c) => c !== SEM_CAT && !jaTem.has(c));
  const cats = nomes.map((c) => ({ cat: c, media: Math.floor(cheio - mes(mediasPrevisao(E, lancs, A.hoje, [c]))) })).filter((x) => x.media >= 40).sort((a, b) => b.media - a.media).slice(0, 5);
  const futuros = lancs.filter((l) => !l.pago && l.data > A.hoje && l.data <= fim);
  const series = E.series.filter((s) => !E.cartoes.find((c) => c.id === s.cartao_id)?.pagador && !s.congelada && !s.pausada && ['saida', 'cartao', 'diario'].includes(s.tipo) && !FIXAS.test(norm(`${s.categoria || ''} ${s.descricao}`)) && futuros.some((l) => l.serie_id === s.id)).sort((a, b) => b.valor - a.valor).slice(0, 5);
  const mover = futuros.filter((l) => l.tipo === 'saida' && !l.serie_id && !l.grupo && !l.parcela && l.valor >= 50).sort((a, b) => b.valor - a.valor).slice(0, 3);
  const eco = lancs.filter((l) => l.tipo === 'economia' && !l.pago && l.data <= fim); const pq = arred(pqAtivos().filter((p) => !(E.config.socorro?.excluir || []).includes(p.id)).reduce((a, p) => a + Math.max(0, disponivelPorquinho(A.C, p.id)), 0));
  return { cats, series, mover, eco, pq };
}
/** Muda o estado E como o plano mandar. Usado na simulação (numa cópia) e ao aplicar. Devolve os registros tocados. */
function mexerPlano(E, p, dia, t) {
  const out = [];
  for (const [cat, menos] of Object.entries(p.cats)) if (menos > 0) { const x = p.base.cats.find((c) => c.cat === cat); if (!x) continue;
    for (const ym of mesesPlano()) { const ja = semDeles(E, E.lancamentos).filter((l) => !l.cancelado && !estaCongelado(E, l) && ['saida', 'diario', 'cartao'].includes(l.tipo) && ymDe(l.data) === ym && catDe(l) === cat).reduce((a, l) => a + (Number(l.valor) || 0), 0); const o = { id: `O-${ym}-${norm(cat).replace(/ /g, '-')}`, mes: ym, categoria: cat, valor: Math.max(1, Math.round(ja + x.media - menos)) }; E.orcamento = [...E.orcamento.filter((y) => y.id !== o.id), o]; delete E.excluidos[o.id]; out.push(o); } }
  for (const id of p.series) { const s = E.series.find((y) => y.id === id); if (!s) continue; s.congelada = true; s.v = (s.v || 0) + 1; for (const l of [...E.lancamentos]) if (l.serie_id === id && l.data >= A.hoje && !l.pago) excluirRegistro(E, 'lancamentos', l.id, t); s.gerado_ate = addDias(A.hoje, -1) < s.inicio ? addDias(s.inicio, -1) : addDias(A.hoje, -1); out.push(s); }
  for (const id of p.mover) { const l = E.lancamentos.find((y) => y.id === id); if (l) { l.data = addMeses(l.data, 1); out.push(l); } }
  if (p.eco) for (const e of p.base.eco) { const l = E.lancamentos.find((y) => y.id === e.id); if (l && !l.pago) { l.congelado = true; out.push(l); } }
  if (p.pq > 0) { const ps = pqAtivos().filter((x) => !(A.E.config.socorro?.excluir || []).includes(x.id)).map((x) => ({ id: x.id, tem: Math.max(0, disponivelPorquinho(A.C, x.id)) })).filter((x) => x.tem > 0.5); const tot = ps.reduce((a, x) => a + x.tem, 0); let resta = Math.min(p.pq, tot);
    ps.forEach((x, i) => { const v = i === ps.length - 1 ? arred(resta) : Math.min(arred(resta), arred(Math.round((Math.min(p.pq, tot) * x.tem) / tot))); if (v > 0) { const l = { id: uid('L'), tipo: 'resgate', valor: v, descricao: `Plano · retirada de ${nomePq(x.id)}`, data: dia, pago: false, conta_id: A.C.principal, porquinho_id: x.id, categoria: 'Investimentos', tags: [] }; E.lancamentos.push(l); out.push(l); } resta -= v; }); }
  return out;
}
function simularPlano(p) {
  const E = JSON.parse(JSON.stringify(A.E)); mexerPlano(E, p, p.dia, agoraISO()); const serie = saldoDiario(calcular(E, A.hoje), A.hoje, addMeses(A.hoje, 3)); return { serie, menor: serie.reduce((m, d) => (d.saldo < m.saldo ? d : m)) };
}
const planoVazio = (base, dia) => ({ base, dia, cats: {}, series: [], mover: [], eco: false, pq: 0 });
/** Começa pelo que dói menos: adiar economias, cortar um pouco dos gastos e só então o porquinho. O resto é escolha sua. */
function sugerirPlano(base, dia) {
  const p = planoVazio(base, dia); let r = simularPlano(p); const ok = () => r.menor.saldo >= 0; if (ok()) return p;
  if (base.eco.length) { p.eco = true; const r2 = simularPlano(p); if (r2.menor.saldo > r.menor.saldo + 1) r = r2; else p.eco = false; }
  for (const c of base.cats.slice(0, 3)) { if (ok()) break; const s = passoDe(c.media); p.cats[c.cat] = Math.max(s, Math.round((c.media * 0.2) / s) * s); r = simularPlano(p); }
  if (!ok() && base.pq > 10) { p.pq = Math.min(Math.floor(base.pq), Math.ceil(-r.menor.saldo / 10) * 10); }
  return p;
}
function planoAtual() {
  const chave = A.E.atualizado || ''; if (A.ui.plano && A.ui.plano.chave === chave && A.ui.plano.hoje === A.hoje) return A.ui.plano;
  const base = medidas(); const s0 = simularPlano(planoVazio(base, A.hoje)); const prim = s0.serie.find((d) => d.saldo < -0.004); const dia = prim ? prim.data : A.hoje; const p = sugerirPlano(base, dia);
  A.ui.plano = { ...p, chave, hoje: A.hoje, antes: s0.menor, sugerido: JSON.stringify([p.cats, p.pq, p.eco]) }; return A.ui.plano;
}
const nadaNoPlano = (p) => !p.eco && !p.pq && !p.series.length && !p.mover.length && !Object.values(p.cats).some((v) => v > 0);
function telaPlano() {
  const p = planoAtual(); const r = simularPlano(p); const b = p.base; const bom = r.menor.saldo >= -0.004; const vazio = nadaNoPlano(p); const jaBom = p.antes.saldo >= -0.004;
  const chave = (on, attr) => `<button type="button" class="pl-lig" role="switch" aria-checked="${on}" ${attr}><i></i></button>`;
  const passo = (k, v, max, id) => `<span class="pl-p"><button type="button" data-pl="${k}" data-d="-1" data-v="${esc(id)}" aria-label="Menos"${v <= 0 ? ' disabled' : ''}>−</button><b>${brl(v)}</b><button type="button" data-pl="${k}" data-d="1" data-v="${esc(id)}" aria-label="Mais"${v >= max ? ' disabled' : ''}>+</button></span>`;
  const lin = (ico, cor, nome, dica, dir, on) => `<div class="item pl-i${on ? ' on' : ''}"><span class="cat-ic" style="--c:${cor}">${ic(ico)}</span><span class="tx"><b>${nome}</b><small>${dica}</small></span>${dir}</div>`;
  const bloco = (t, h) => (h ? `<div class="sec">${t[0].toUpperCase() + t.slice(1)}</div><div class="lista">${h}</div>` : '');
  const resultado = `<section class="pl-topo ${bom ? 'bom' : 'mal'}"><small>${jaBom && vazio ? 'próximos 3 meses' : bom ? 'com este plano' : vazio ? 'sem plano' : 'com este plano ainda falta'}</small><strong>${jaBom && vazio ? 'Não falta dinheiro' : bom ? 'Não falta mais dinheiro' : `Faltam ${brl(-r.menor.saldo)}`}</strong><span>menor saldo: ${vazio || Math.abs(p.antes.saldo - r.menor.saldo) < 0.01 ? '' : `de ${brl(p.antes.saldo)} para `}${brl(r.menor.saldo)}, em ${ddmm(r.menor.data)}</span></section>
    ${graficoPrevisto('plano', r.serie, { movimentos: false })}`;
  const cortes = `${bloco('gastar um pouco menos por mês', b.cats.map((c) => { const v = p.cats[c.cat] || 0; const vi = visualCat(c.cat); return lin(vi.ic, vi.cor, esc(c.cat), v ? `de ${brl(c.media)} para ${brl(c.media - v)}` : `costuma dar ${brl(c.media)}`, passo('cat', v, c.media, c.cat), v > 0); }).join(''))}`;
  const outros = `${b.eco.length ? bloco('economias programadas', lin('porco', '#2F9F94', `Adiar ${b.eco.length === 1 ? 'a economia' : `as ${b.eco.length} economias`}`, `${brl(somaV(b.eco))} ficam congelados até você decidir`, chave(p.eco, 'data-pl="eco"'), p.eco)) : ''}
    ${b.pq > 10 ? bloco('porquinhos', lin('porco', '#2F9F94', 'Tirar dos porquinhos', `em ${ddmm(p.dia)}, de ${brl(b.pq)} disponíveis`, passo('pq', p.pq, Math.floor(b.pq), 'pq'), p.pq > 0)) : ''}
    ${bloco('adiar um mês', b.mover.map((l) => lin('cal', '#D9864F', esc(l.descricao), `${brl(l.valor)}, de ${ddmm(l.data)} para ${ddmm(addMeses(l.data, 1))}`, chave(p.mover.includes(l.id), `data-pl="mover" data-v="${esc(l.id)}"`), p.mover.includes(l.id))).join(''))}
    ${bloco('pausar uma repetição', b.series.map((s) => { const vi = visualCat(s.categoria || SEM_CAT); return lin(vi.ic, vi.cor, esc(s.descricao), `${brl(s.valor)} ${{ mensal: 'por mês', semanal: 'por semana', diaria: 'por dia', anual: 'por ano' }[s.freq] || ''}`, chave(p.series.includes(s.id), `data-pl="serie" data-v="${esc(s.id)}"`), p.series.includes(s.id)); }).join(''))}`;
  const pe = `<div class="pl-pe"><button type="button" class="btn pri largo" data-pl="aplicar"${vazio ? ' disabled' : ''}>Aplicar o plano</button><button type="button" class="btn largo" data-pl="${JSON.stringify([p.cats, p.pq, p.eco]) === p.sugerido && !p.series.length && !p.mover.length ? 'limpar' : 'sugerir'}"${jaBom && vazio ? ' hidden' : ''}>${JSON.stringify([p.cats, p.pq, p.eco]) === p.sugerido && !p.series.length && !p.mover.length ? 'Começar do zero' : 'Voltar à sugestão'}</button></div>
    <p class="txt">É uma projeção com a média dos seus gastos, não uma garantia. Aplicar não paga nem cancela nada no banco.</p>`;
  const n = colunas(); const topo = topoVoltar('plano');
  if (n === 1) return topo + resultado + cortes + outros + pe;
  if (pc()) return topo + (n === 3 && outros.trim() ? principalELado(cortes, outros, resultado + pe) : principalELado(cortes + outros, resultado + pe));
  return topo + (n === 3 && outros.trim() ? emColunas(resultado + pe, cortes, outros) : emColunas(resultado + pe, cortes + outros));
}
async function aplicarPlano() {
  const p = planoAtual(); const L = []; const cortes = Object.entries(p.cats).filter(([, v]) => v > 0);
  if (cortes.length) L.push(`criar limite de ${cortes.map(([c]) => c).join(', ')} nos próximos 3 meses`); if (p.eco) L.push(`congelar ${p.base.eco.length} economia${p.base.eco.length > 1 ? 's' : ''}`); if (p.pq) L.push(`programar a retirada de ${brl(p.pq)} dos porquinhos`); if (p.mover.length) L.push(`adiar ${p.mover.length} conta${p.mover.length > 1 ? 's' : ''} em um mês`); if (p.series.length) L.push(`congelar ${p.series.length} repetiç${p.series.length > 1 ? 'ões' : 'ão'} (cancele também no serviço)`);
  if (!(await confirmar(`O app vai ${L.join('; ')}. Dá para desfazer depois.`, 'Aplicar'))) return;
  A.ui.plano = null; await alterar((E, t) => mexerPlano(E, p, p.dia, t), 'Plano aplicado'); irPara('#saldos'); setTimeout(() => toast('Plano aplicado', 'desfazer'), 350);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-pl]'); if (!b || b.disabled) return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.pl; if (k === 'aplicar') { aplicarPlano(); return; } const p = planoAtual(); const { v } = b.dataset; const d = +b.dataset.d;
  const muda = (x, max) => { const s = k === 'pq' ? 50 : passoDe(max); return Math.max(0, Math.min(max, d > 0 ? Math.floor(x / s + 1.0001) * s : Math.ceil(x / s - 1.0001) * s)); }; const troca = (xs) => (xs.includes(v) ? xs.filter((i) => i !== v) : [...xs, v]);
  if (k === 'cat') p.cats[v] = muda(p.cats[v] || 0, p.base.cats.find((c) => c.cat === v).media); else if (k === 'pq') p.pq = muda(p.pq, Math.floor(p.base.pq)); else if (k === 'eco') p.eco = !p.eco; else if (k === 'mover') p.mover = troca(p.mover); else if (k === 'serie') p.series = troca(p.series); else if (k === 'limpar') Object.assign(p, planoVazio(p.base, p.dia)); else if (k === 'sugerir') { A.ui.plano = null; }
  const y = scrollY; render(); window.scrollTo(0, y);
}, true);
