// =====================================================================================
//  Parcelas dos cartões que ainda não foram pagas: por fatura, por compra, em que ordem quitar e o que um valor resolve.
//  Só contas, sem tela e sem gravar. Usado pelo Notas (origem.js) e pelo Finanças (antecipar.js), para os dois darem o mesmo número. C é o resultado de calcular()
// =====================================================================================
const centavos = (n) => Math.round(n * 100) / 100;
/** Dívida = só compra parcelada: as parcelas que ainda não foram pagas, por fatura. Fora: compra à vista, assinatura, previsão e cartão que outra pessoa paga. Fatura paga em parte: vale o que resta dela, até o valor das parcelas. */
function parcelasAPagar(C, hoje) {
  const soma = (xs) => xs.reduce((a, l) => a + (Number(l.valor) || 0), 0);
  const fs = C.faturas.filter((f) => !f.deles).map((f) => { const ls = f.compras.filter((l) => !l.prevista && !l.virtual && (!l.serie_id || l.data <= hoje)); const ps = ls.filter((l) => !l.serie_id && (l.parcela || l.grupo)); return { f, ls: ps, v: centavos(Math.max(0, Math.min(soma(ls) - f.pago, soma(ps)))) }; }).filter((x) => x.v > 0.004);
  return { v: centavos(fs.reduce((a, x) => a + x.v, 0)), ate: fs.reduce((a, x) => (!a || x.f.ref > a ? x.f.ref : a), null), fs };
}
/**
 * As dívidas por compra: quanto falta, quantas parcelas, quanto pesa por mês e quando acaba. Fatura paga em parte reparte o que sobrou entre as parcelas dela.
 * refAberta(cartao): a fatura que recebe o que for antecipado. Parcela depois dela é antecipável (fut) e tem o desconto que o banco dá naquela compra (E.config.descontos[ch], em %).
 * Cada parcela: {l, v (cheio), p (quanto custa quitar agora), ref, fut}. so: 'fut' deixa só as antecipáveis.
 */
function comprasPorParcela(C, hoje, refAberta, { so, cid } = {}) {
  const m = new Map(); const desc = C.E.config?.descontos || {};
  for (const { f, ls, v } of parcelasAPagar(C, hoje).fs) {
    if (cid && f.cartao_id !== cid) continue; const tot = ls.reduce((a, l) => a + (Number(l.valor) || 0), 0); const fut = f.ref > refAberta(C.cartoes[f.cartao_id]) && f.pago < 0.004; if (so === 'fut' && !fut) continue;
    for (const l of ls) {
      const n = String(l.parcela || '').split('/')[1] || ''; const ch = l.grupo || `${l.cartao_id}|${norm(l.descricao)}|${n}`; const x = m.get(ch) || { ch, nome: l.descricao || 'Compra', cid: f.cartao_id, cartao: C.cartoes[f.cartao_id]?.nome || 'Cartão', cat: l.categoria, de: +n || 0, pct: Math.max(0, Math.min(90, Number(desc[ch]) || 0)), ls: [], v: 0, p: 0, mes: 0, ate: '', refs: new Set() };
      const y = tot ? (Number(l.valor) || 0) * (v / tot) : 0; const p = centavos(y * (fut ? 1 - x.pct / 100 : 1)); x.ls.push({ l, v: centavos(y), p, ref: f.ref, fut }); x.v += y; x.p += p; x.refs.add(f.ref); if (f.ref >= x.ate) { x.ate = f.ref; x.mes = Number(l.valor) || 0; } m.set(ch, x);
    }
  }
  // junta: já foram todas para a mesma fatura (antecipadas): não pesa mais mês a mês
  return [...m.values()].map((x) => { const junta = x.ls.length > 1 && x.refs.size === 1; return { ...x, v: centavos(x.v), p: centavos(x.p), junta, mes: junta ? 0 : x.mes, ls: x.ls.sort((a, b) => (a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : a.l.data < b.l.data ? -1 : 1)) }; });
}
const ORDEM_DIV = { fim: ['Acaba antes', (a, b) => (a.ate < b.ate ? -1 : a.ate > b.ate ? 1 : a.v - b.v)], menor: ['Falta menos', (a, b) => a.v - b.v], maior: ['Falta mais', (a, b) => b.v - a.v], mes: ['Pesa mais no mês', (a, b) => b.mes - a.mes || a.v - b.v], desc: ['Maior desconto', (a, b) => b.pct - a.pct || a.v - b.v] };
/** As ordens que fazem sentido agora: a do desconto só existe quando algum foi informado. */
const ordensDiv = (xs) => Object.entries(ORDEM_DIV).filter(([k]) => k !== 'desc' || xs.some((x) => x.pct > 0));
/**
 * O que um valor resolve, seguindo a ordem: primeiro quita as compras que cabem inteiras (pula a que não cabe e tenta a seguinte);
 * depois, com o que sobrou, antecipa parcelas inteiras das outras, da última para a primeira (encurta a compra; a parcela do mês continua).
 * Conta pelo preço com desconto (p). partes: Map compra -> {n, v, ate}; ants: as linhas antecipadas; eco: quanto o desconto economiza.
 */
function quitarCom(xs, tenho) {
  let resta = tenho; let eco = 0; const cabe = new Set(); const paga = (y) => { resta = centavos(resta - y.p); eco += y.v - y.p; };
  for (const x of xs) if (x.p <= resta + 0.004) { cabe.add(x); x.ls.forEach(paga); }
  const partes = new Map(); const ants = new Set();
  for (const x of xs) { if (cabe.has(x)) continue; let n = 0; let v = 0; let i = x.ls.length - 1; for (; i > 0 && x.ls[i].p <= resta + 0.004; i--) { paga(x.ls[i]); v += x.ls[i].p; n++; ants.add(x.ls[i]); } if (n) partes.set(x, { n, v: centavos(v), ate: x.ls[i].ref }); }
  const ys = [...cabe]; const ps = [...partes.values()]; return { cabe, n: ys.length, usa: centavos(ys.reduce((a, x) => a + x.p, 0)), mes: centavos(ys.reduce((a, x) => a + x.mes, 0)), resta: Math.max(0, resta), partes, ants, np: ps.reduce((a, p) => a + p.n, 0), usaP: centavos(ps.reduce((a, p) => a + p.v, 0)), eco: centavos(eco) };
}
