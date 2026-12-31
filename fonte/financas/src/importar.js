// =====================================================================================
//  Importar: compara o que veio do banco com o que já está no app e lança só o que falta.
//  Duas entradas e a mesma janela de conferência: arquivo (CSV ou OFX) e print da tela, lido no próprio aparelho (print.js e ocr/leitor.js).
// =====================================================================================
IC.foto = '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="9.8" r="1.7"/><path d="M4 17.2l4.6-4.2 3.6 3.2 3.2-2.7 4.8 4"/>';

const raso = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); // só tira acento e maiúscula
const partes = (nome) => raso(nome).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !['conta', 'corrente', 'cartao', 'credito', 'banco'].includes(w)); // o que diz qual é o banco

// ------------------------------------------------------------------ comparar com o que já está lançado
const diasEntre = (a, b) => Math.abs((dataDe(a) - dataDe(b)) / 864e5);
const palavrasNome = (t) => new Set(norm(t).split(' ').filter((w) => w.length >= 4));
const nomeParecido = (a, b) => { const A1 = palavrasNome(a); for (const w of palavrasNome(b)) if (A1.has(w)) return true; const x = norm(a).slice(0, 6); return !!x && x === norm(b).slice(0, 6); };
/** O lançamento é o desta linha do banco, pelo nome do dono ou pelo que o banco usa? */
const mesmoNome = (l, r) => nomeParecido(l.descricao, r.descricao) || (!!l.nome_banco && !!r.item && Print.perto(l.nome_banco, r.item.mem.limpo, 0.86) >= 0.86);
const RE_PARC = /(?:parcela\s*)?(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\b/i;
const parcelaDe = (m) => (m && +m[2] > 1 && +m[1] >= 1 && +m[1] <= +m[2] ? `${+m[1]}/${+m[2]}` : undefined);
/**
 * Casa cada linha do banco com no máximo um lançamento que já existe (um para um):
 * o que o dono ligou à mão (mesmo); mesmo valor e nome parecido na mesma fatura (cartão) ou até 7 dias (conta); senão mesmo valor em até 3 dias; ou a mesma parcela.
 * O que casa não é lançado de novo; se a data for diferente, a do banco vale. Repetição ou parcela que veio com outro valor vai para "acertos".
 * Na fatura, pagamento que ainda não está no app vai para "pagtos", com a fatura que ele quita; estorno e crédito vão para "fora".
 * Repetição prevista de mesmo valor e outro nome é só suspeita: a linha continua nova, com "talvez", e quem decide é o dono.
 * regs: [{ data, valor, descricao, parcela?, novo?, mesmo?, nao? }]. Na fatura, compra é positiva e pagamento negativo; na conta, entrada positiva e saída negativa.
 * dest: 'k:cartão' ou 'c:conta'.
 */
function conciliar(regs, dest, { refFixa = null } = {}) {
  const ehCartao = dest.startsWith('k:'); const id = dest.slice(2); const cartao = ehCartao ? A.E.cartoes.find((c) => c.id === id) : null;
  const refDe = (l) => l.fatura || refDaCompra(cartao, l.data);
  const sinalDe = (l) => (l.tipo === 'transferencia' ? (l.conta_destino_id === id ? 1 : -1) : TIPOS[l.tipo].sinal);
  const mesmos = A.E.lancamentos.filter((l) => !l.cancelado && l.tipo !== 'ajuste' && (ehCartao ? l.cartao_id === id && l.tipo === 'cartao' : l.conta_id === id || l.conta_destino_id === id));
  const aberto = (l) => l.serie_id && (ehCartao ? !l.confirmado : !l.pago); // repetição que ainda não apareceu no banco
  const usados = new Set(); const suspeitos = new Set(); const novos = []; const ja = []; const acertos = []; const fora = []; const pagtos = [];
  const linhas = [...regs].sort((x, y) => x.data.localeCompare(y.data));
  const aMao = new Map(); for (const r of linhas) { const l = r.mesmo && mesmos.find((y) => y.id === r.mesmo && !usados.has(y.id)); if (l) { usados.add(l.id); aMao.set(r, l); } }
  /** As outras parcelas desta compra que já estão no app. */
  const irmasDe = (x) => { const [a, n] = x.parcela.split('/').map(Number); return mesmos.filter((l) => { const [b, m] = (l.parcela || '').split('/').map(Number); return m === n && b !== a && refDe(l) === somaMes(x.ref, b - a) && l.valor > x.valor * 0.75 && l.valor < x.valor * 1.25 && mesmoNome(l, x); }); };
  for (const r of linhas) {
    const valor = arred(Math.abs(r.valor));
    if (ehCartao && r.valor < 0) {
      const p = r.novo ? null : pagamentoFeito(id, valor, r.data, usados); const fa = p ? null : faturaPaga(id, valor, r);
      if (p) { usados.add(p.id); ja.push({ ...r, valor, sinal: -1, l: p }); } else if (fa) pagtos.push({ ...r, valor, sinal: -1, ref: fa.ref }); else fora.push(r);
      continue;
    }
    const parcela = r.parcela || (ehCartao ? parcelaDe(RE_PARC.exec(r.descricao)) : undefined); const ref = ehCartao ? (refFixa || refDaCompra(cartao, r.data)) : null;
    const x = { ...r, valor, sinal: r.valor >= 0 ? 1 : -1, parcela, ref }; const casou = (l) => ({ ...x, l, mudaData: l.data !== r.data && !l.parcela && (!l.serie_id || (ehCartao && refDe(l) !== ref)) });
    const mao = aMao.get(r); if (mao) { (Math.abs(mao.valor - valor) < 0.01 ? ja : acertos).push(casou(mao)); continue; }
    if (r.novo) { novos.push(x); continue; } // o dono disse que é outro lançamento
    const cands = mesmos.filter((l) => !usados.has(l.id) && Math.abs(arred(l.valor) - valor) < 0.01 && (ehCartao || sinalDe(l) === x.sinal)).sort((a, b) => diasEntre(a.data, r.data) - diasEntre(b.data, r.data));
    const dup = cands.find((l) => l.data === r.data && mesmoNome(l, r))
      || cands.find((l) => mesmoNome(l, r) && (ehCartao ? refDe(l) === ref || diasEntre(l.data, r.data) <= 10 : diasEntre(l.data, r.data) <= 7))
      || cands.find((l) => diasEntre(l.data, r.data) <= 3) || (parcela && cands.find((l) => l.parcela === parcela));
    if (dup) { usados.add(dup.id); ja.push(casou(dup)); continue; }
    const t = r.nao ? null : cands.find((l) => aberto(l) && !l.congelado && !suspeitos.has(l.id) && diasEntre(l.data, r.data) <= 10); if (t) { suspeitos.add(t.id); x.talvez = t; }
    novos.push(x);
  }
  for (const n of novos) if (n.talvez && usados.has(n.talvez.id)) delete n.talvez;
  // repetição prevista ou parcela que veio com outro valor: mesmo nome, perto da data ou na mesma fatura. Com nomes iguais, a menor fica com a menor
  const prev = mesmos.filter((l) => !usados.has(l.id) && !l.congelado && ((ehCartao && l.parcela) || aberto(l)));
  const serve = (n, l) => {
    if (n.novo) return false; const k = n.valor / (Number(l.valor) || 1);
    if (l.parcela || n.parcela) return l.parcela === n.parcela && k > 0.8 && k < 1.25 && mesmoNome(l, n) && (refDe(l) === n.ref || diasEntre(l.data, n.data) <= 45);
    return k > 0.6 && k < 1.7 && [...palavrasNome(l.descricao)].some((w) => palavrasNome(n.descricao).has(w) && !PALAVRAS_GENERICAS.has(w)) && (diasEntre(l.data, n.data) <= 12 || (ehCartao && refDe(l) === n.ref)) && (ehCartao || sinalDe(l) === n.sinal);
  };
  const grupos = new Map(); for (const n of novos) { const ls = prev.filter((l) => serve(n, l)); if (!ls.length) continue; const k = ls.map((l) => l.id).sort().join(); if (!grupos.has(k)) grupos.set(k, { ls, ns: [] }); grupos.get(k).ns.push(n); }
  for (const { ls, ns } of grupos.values()) {
    const livres = ls.filter((l) => !usados.has(l.id)); const porValor = (a, b) => a.valor - b.valor; let pares = [];
    if (livres.length === ns.length) { livres.sort(porValor); pares = [...ns].sort(porValor).map((n, i) => [n, livres[i]]); }
    else { const un = new Set(); const ul = new Set(); for (const [n, l] of ns.flatMap((n) => livres.map((l) => [n, l])).sort((a, b) => Math.abs(a[0].valor - a[1].valor) - Math.abs(b[0].valor - b[1].valor))) if (!un.has(n) && !ul.has(l)) { un.add(n); ul.add(l); pares.push([n, l]); } }
    for (const [n, l] of pares) { usados.add(l.id); acertos.push({ ...n, l }); novos.splice(novos.indexOf(n), 1); }
  }
  for (const n of novos) if (n.parcela) n.irmas = irmasDe(n);
  // o que está no app nas mesmas faturas (ou no mesmo período) e não veio do banco. Fatura ainda aberta ou conta: só até a última data que veio
  const dMin = linhas[0]?.data; const dMax = linhas[linhas.length - 1]?.data; const refsArq = new Set([...novos, ...ja, ...acertos].map((x) => x.ref).filter(Boolean)); const inteira = !!refFixa && ehCartao && datasDaFatura(cartao, refFixa).fechamento <= A.hoje;
  const sobra = mesmos.filter((l) => !usados.has(l.id) && !l.virtual && l.tipo !== 'fatura' && (inteira || l.data <= dMax) && (ehCartao ? refsArq.has(refDe(l)) : l.data >= dMin));
  const livres = prev.filter((l) => !usados.has(l.id)).map((l) => ({ l, sinal: sinalDe(l), ref: ehCartao ? refDe(l) : null })); // previstos que ainda não apareceram
  return { novos, ja, acertos, fora, pagtos, sobra, livres, ehCartao, id };
}
const pagamentoFeito = (cid, valor, data, usados) => A.E.lancamentos.find((l) => l.tipo === 'fatura' && l.cartao_id === cid && !usados.has(l.id) && Math.abs(l.valor - valor) < 0.01 && diasEntre(l.pago_em || l.data, data) <= 15);
const faturasPerto = (cid, data) => A.C.faturas.filter((f) => f.cartao_id === cid && f.devedor > 0.004 && f.real > 0.004 && diasEntre(f.vencimento, data) <= 40).sort((a, b) => diasEntre(a.vencimento, data) - diasEntre(b.vencimento, data));
const faturaExata = (cid, valor, data) => faturasPerto(cid, data).find((f) => Math.abs(f.devedor - valor) < 0.01 || Math.abs(f.real - valor) < 0.01) || null;
const faturaMaisPerto = (cid, data) => { const fs = faturasPerto(cid, data); return fs.find((f) => f.fechamento <= addDias(data, 3)) || fs[0] || null; };
/** Qual fatura um crédito visto na fatura quita: a de valor igual; se o nome diz que é pagamento, a que está em aberto com vencimento mais perto. Estorno não quita nada. */
function faturaPaga(cid, valor, r) {
  const t = raso(`${r.item?.rotulo || ''} ${r.descricao}`); if (/estorno|cancel|devolu|reembolso|cashback|desconto/.test(t)) return null;
  return faturaExata(cid, valor, r.data) || (/\bpag/.test(t) ? faturaMaisPerto(cid, r.data) : null);
}
/** O dono disse que este nome do banco é este lançamento, e isso ainda não está guardado. */
const ensina = (x) => !!x.item && !!(x.item.mesmo || (x.item.ed?.descricao && nomeParecido(x.item.ed.descricao, x.l.descricao))) && x.l.nome_banco !== x.item.mem.limpo;
/** Já estava no app: ainda há o que mudar nele? (marcar como pago ou confirmado, acertar a data ou aprender o nome) */
const temNovidade = (x, ehCartao) => x.mudaData || ensina(x) || (ehCartao && x.l.tipo !== 'fatura' ? !!x.l.serie_id && !x.l.confirmado : !x.l.pago && x.data <= A.hoje);
/** O que já estava no app e apareceu no banco: acerta data e valor, marca como pago (conta) ou confirmado na fatura (cartão) e guarda o nome que o banco usa. Devolve o que mudou. */
function marcarConferidos(E, an, ref, acertos = an.acertos) {
  const out = []; const pega = (x) => E.lancamentos.find((y) => y.id === x.l.id);
  const visto = (l, x) => { if (an.ehCartao && l.tipo !== 'fatura') { if (l.serie_id) l.confirmado = true; } else if (!l.pago && x.data <= A.hoje) { l.pago = true; if (l.data !== x.data) l.pago_em = x.data; } if (ensina(x)) for (const y of l.grupo ? E.lancamentos.filter((z) => z.grupo === l.grupo) : [l]) { y.nome_banco = x.item.mem.limpo; if (y !== l) out.push(y); } };
  for (const x of an.ja) { const l = pega(x); if (!l || !temNovidade(x, an.ehCartao)) continue; visto(l, x); if (x.mudaData) { l.data = x.data; delete l.pago_em; if (an.ehCartao && ref && !l.fatura) l.fatura = ref; } out.push(l); }
  for (const x of acertos) {
    const l = pega(x); if (!l) continue; const era = Number(l.valor); l.valor = x.valor; visto(l, x); if (an.ehCartao && !l.parcela) l.data = x.data; out.push(l);
    if (l.parcela && l.grupo) for (const y of E.lancamentos) if (y.grupo === l.grupo && y.data > l.data && Math.abs(y.valor - era) < 0.005) { y.valor = x.valor; out.push(y); } // da segunda em diante são iguais
  }
  return out;
}

// ------------------------------------------------------------------ memória: como o dono chama cada nome do banco
/**
 * Não é uma lista à parte, sai dos próprios lançamentos: nome_banco guarda o nome que veio do banco, e a categoria, o tipo e a conta
 * são os do lançamento mais recente com aquele nome. Por isso, corrigir em qualquer tela já ensina, e a memória vai junto com os dados para os outros aparelhos.
 * min: quanto o nome precisa ser parecido (print tem erro de leitura, arquivo não). Devolve uma função: nome do banco → { nome, categoria, tipo, ... , sabe }.
 */
function memoriaNomes(min = 0.86) {
  const ligados = new Map(); const parcelados = new Map(); const iguais = new Map(); const lidos = new Map();
  const guarda = (m, nome, l) => { const k = Print.esprem(nome); if (k.length < 2) return; const x = m.get(k) || { l, nomes: new Set() }; if ((l.upd || '') >= (x.l.upd || '')) x.l = l; x.nomes.add(Print.esprem(l.descricao)); m.set(k, x); };
  for (const l of [...A.E.series, ...A.E.lancamentos]) if (l.descricao && !l.cancelado && l.tipo !== 'ajuste') { guarda(iguais, l.descricao, l); if (l.nome_banco && Print.esprem(l.nome_banco) !== Print.esprem(l.descricao)) guarda(l.parcela ? parcelados : ligados, l.nome_banco, l); }
  const acha = (m, nomes) => { for (const n of nomes) { const x = m.get(Print.esprem(n)); if (x) return x; } let melhor = null; let nota = min; for (const [k, x] of m) for (const n of nomes) { const p = Print.perto(k, n, nota); if (p > nota || (p === nota && !melhor)) { nota = p; melhor = x; } } return melhor; };
  return (raw) => {
    if (lidos.has(raw)) return lidos.get(raw);
    const limpo = Print.limparNome(raw); const prim = limpo.split(' ')[0]; const lig = acha(ligados, [raw, limpo]); const varia = !!lig && lig.nomes.size > 2; // loja em que cada compra ganha um nome: o nome não dá para adivinhar, a categoria sim
    const igual = lig ? null : acha(iguais, [raw, limpo, ...(/^\d+$/.test(prim) ? [prim] : [])]); const parc = lig || igual ? null : acha(parcelados, [raw, limpo]); // compra parcelada leva o nome do produto: também só ensina a categoria
    const l = lig ? (varia ? lig : iguais.get(Print.esprem(lig.l.descricao)) || lig).l : (igual || parc)?.l;
    const r = { limpo, nome: l && !varia && !parc && l.tipo !== 'fatura' ? l.descricao : limpo, categoria: l?.categoria || sugestaoPorDescricao(A.E, limpo)?.categoria || null, tipo: l?.tipo, de: l?.conta_id, para: l?.conta_destino_id, pq: l?.porquinho_id, pagador: l?.pagador, cartao: l?.tipo === 'fatura' ? l.cartao_id : null, sabe: !!l };
    lidos.set(raw, r); return r;
  };
}

// ------------------------------------------------------------------ arquivo do banco (CSV ou OFX)
function lerCsv(txt) {
  txt = txt.replace(/^\ufeff/, '');
  const primeira = txt.split(/\r?\n/)[0] || '';
  const sep = [';', '\t', ','].sort((a, b) => primeira.split(b).length - primeira.split(a).length)[0];
  const linhas = []; let campo = ''; let lin = []; let q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else q = false; } else campo += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { lin.push(campo); campo = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; lin.push(campo); linhas.push(lin); lin = []; campo = ''; }
    else campo += ch;
  }
  if (campo || lin.length) { lin.push(campo); linhas.push(lin); }
  return linhas.filter((l) => l.some((x) => x.trim()));
}
function dataCsv(s) {
  s = String(s || '').trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(s); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${pad2(m[2])}-${pad2(m[1])}`; }
  return null;
}
/** OFX (extrato ou fatura): cada <STMTTRN> vira uma linha. */
function lerOfx(txt) {
  const tag = (bloco, t) => { const m = new RegExp(`<${t}>([^<\r\n]*)`, 'i').exec(bloco); return m ? m[1].trim() : ''; };
  return [...txt.matchAll(/<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi)].map((m) => {
    const b = m[1]; const d = tag(b, 'DTPOSTED');
    return { data: d.length >= 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : null, valor: Number(tag(b, 'TRNAMT').replace(',', '.')), descricao: tag(b, 'MEMO') || tag(b, 'NAME'), categoria: '' };
  }).filter((r) => r.data && !Number.isNaN(r.valor) && r.valor !== 0);
}
/** "Transferência enviada pelo Pix - FULANO - CPF - BANCO" → rótulo, nome e resto; "Loja - Parcela 2/3" → nome e parcela. Tira o que muda todo mês, para a memória reconhecer o nome. */
function partesDaLinha(d, tipo) {
  const ps = d.split(/\s+[-–—]\s+/).map((x) => x.trim()).filter(Boolean); let parcela;
  if (ps.length > 1) { parcela = parcelaDe(/^parcela\s+(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})$/i.exec(ps[ps.length - 1])); if (parcela) ps.pop(); }
  const rotulo = ps.length > 1 && Print.ehRotulo(ps[0]) ? ps.shift() : ''; let nome = rotulo ? ps[0] : ps.join(' - '); const extra = rotulo ? ps.slice(1).join(' ') : '';
  const fim = /\s*\(?(\d{2})\/(\d{2})\)?$/.exec(nome); if (fim && fim.index > 2) { const p = tipo === 'c' ? undefined : parcelaDe(fim); if (tipo === 'c' || p) { nome = nome.slice(0, fim.index); parcela ||= p; } }
  return { nome: nome || d || 'sem nome', rotulo, extra, parcela };
}
/** Arquivo do banco → { itens, tipo, banco, ref, jeito } ou { erro }. tipo: 'k' fatura, 'c' conta. jeito: arquivos do mesmo modelo dão sempre o mesmo, e o app lembra para onde foram. */
function lerArquivo(txt, nomeArq) {
  const BANCOS = { '0260': 'nubank', 260: 'nubank', '0341': 'itau', 341: 'itau', '0323': 'mercado pago', 323: 'mercado pago', '0637': 'sofisa', 637: 'sofisa' };
  const noNome = norm(nomeArq); let banco = ''; for (const b of ['nubank', 'itau', 'mercado pago', 'mercadopago', 'sofisa']) if (noNome.includes(b.replace(' ', '')) || noNome.includes(b)) banco = b === 'mercadopago' ? 'mercado pago' : b;
  const dArq = /(\d{4})-(\d{2})-(\d{2})/.exec(nomeArq); let regs; let tipo = null; let cab = 'ofx';
  if (/<OFX>|<STMTTRN>/i.test(txt)) {
    regs = lerOfx(txt); tipo = /<CCSTMTRS>/i.test(txt) ? 'k' : 'c';
    const bid = (/<BANKID>\s*(\d+)/i.exec(txt) || [])[1]; const org = norm((/<ORG>([^<\r\n]*)/i.exec(txt) || [])[1] || '');
    banco = BANCOS[bid] || (org.startsWith('nu') || org.includes('nu ') ? 'nubank' : ['itau', 'mercado pago', 'sofisa'].find((b) => org.includes(b.split(' ')[0])) || banco);
  } else {
    const linhas = lerCsv(txt); if (linhas.length < 2) return { erro: 'Arquivo vazio' };
    const col = (l, ...nomes) => { for (const n of nomes) { const i = l.findIndex((c) => c === n || c.includes(n)); if (i >= 0) return i; } return -1; }; const achaValor = (l) => col(l, 'valor', 'amount', 'value', 'quantia');
    const topo = linhas.slice(0, 15).findIndex((l) => { const c = l.map((x) => norm(x)); return col(c, 'data', 'date') >= 0 && achaValor(c) >= 0; }); if (topo < 0) return { erro: 'Não achei as colunas de data e valor' }; // há banco que põe saldos antes do cabeçalho
    const c = linhas[topo].map((x) => norm(x)); cab = c.join(' ');
    const iD = col(c, 'data', 'date'); const iV = achaValor(c); const iDesc = col(c, 'descricao', 'description', 'historico', 'estabelecimento', 'title', 'lancamento', 'titulo', 'transaction type', 'detalhe'); const iCat = col(c, 'categoria', 'category');
    if (c.includes('title') && c.includes('amount')) { tipo = 'k'; banco ||= 'nubank'; } else if (c.includes('identificador')) { tipo = 'c'; banco ||= 'nubank'; } // fatura e conta do Nubank
    regs = linhas.slice(topo + 1).map((l) => ({ data: dataCsv(l[iD]), descricao: (l[iDesc] ?? '').trim(), valor: lerNumero(l[iV]), categoria: iCat >= 0 ? (l[iCat] || '').trim() : '' })).filter((r) => r.data && !Number.isNaN(r.valor) && r.valor !== 0);
  }
  if (!regs.length) return { erro: 'Nenhuma linha válida no arquivo' };
  if (!tipo) tipo = /fatura|cartao|credit|invoice/.test(raso(nomeArq)) ? 'k' : /extrato|conta|statement/.test(raso(nomeArq)) ? 'c' : null;
  const itens = regs.map((r) => ({ ...partesDaLinha(r.descricao, tipo), valor: arred(Math.abs(r.valor)), sinal: r.valor < 0 ? -1 : 1, data: r.data, cat: r.categoria, duvida: [] }));
  return { itens, tipo, banco, ref: dArq ? `${dArq[1]}-${dArq[2]}` : '', jeito: ['arq', banco, tipo || '', cab].join('|') };
}
async function importarCsv(file, pre = null) { const lido = lerArquivo(await file.text(), file.name); if (lido.erro) toast(lido.erro); else conferirImportacao({ lido: { ...lido, arquivo: file.name }, pre }); }

// ------------------------------------------------------------------ print da tela
/** O leitor de texto roda num worker. São cerca de 2 MB, baixados só no primeiro print; depois funciona sem internet. */
const Leitor = (() => {
  let w = null; let n = 0; let tm = null; const espera = new Map();
  const parar = () => { w?.terminate(); w = null; };
  function ligar() {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof DecompressionStream === 'undefined') throw new Error('este navegador não consegue ler prints');
    w = new Worker('../ocr/leitor.js');
    w.onmessage = ({ data: d }) => { if (d.passo) { for (const e of espera.values()) e.passo?.(d); return; } const e = espera.get(d.id); if (!e) return; espera.delete(d.id); if (d.erro) e.erro(new Error(d.erro)); else e.ok(d); };
    w.onerror = (ev) => { ev.preventDefault?.(); parar(); for (const e of espera.values()) e.erro(new Error(navigator.onLine ? 'o leitor não abriu' : 'na primeira vez, o leitor precisa de internet')); espera.clear(); };
  }
  function ler(arquivo, passo) { clearTimeout(tm); if (!w) ligar(); const id = ++n; return new Promise((ok, erro) => { espera.set(id, { ok, erro, passo }); w.postMessage({ id, arquivo }); }).finally(() => { if (!espera.size) tm = setTimeout(parar, 60000); }); }
  return { ler };
})();
// cor de cada app de banco, em graus: serve de palpite na primeira vez
const COR_BANCO = { itau: [10, 40], nubank: [265, 299], 'mercado pago': [190, 210], sofisa: [160, 182], inter: [10, 40], santander: [350, 369], bradesco: [336, 358], picpay: [136, 156], caixa: [200, 219], brasil: [48, 62], neon: [178, 194], will: [44, 58] };
let printAberto = null; // janela de prints aberta: recebe os próximos
function importarPrints(arquivos, pre = null) { arquivos = [...arquivos].filter((a) => a.type.startsWith('image/')); if (!arquivos.length) return; if (printAberto) printAberto(arquivos); else conferirImportacao({ arquivos, pre }); }

// ------------------------------------------------------------------ o que cada linha nova vira
const destinosImp = () => [...cartoesAtivos().map((c) => ({ k: `k:${c.id}`, nome: c.nome, cor: corDoCartao(c.id), ic: 'cartao' })), ...A.E.contas.filter((c) => c.ativo !== false).map((c) => ({ k: `c:${c.id}`, nome: c.nome, cor: '#4E86B8', ic: 'banco' }))];
let meuNome = null; // para reconhecer Pix para você mesmo
const souEu = (nome) => { const eu = norm(meuNome || '').split(' ').filter((w) => w.length > 2); const ws = norm(nome).split(' ').filter((w) => w.length > 2); return ws.length > 1 && eu.length > 1 && ws.every((w) => eu.includes(w)); };
/** Conta ou cartão que o texto cita pelo nome do banco. */
const citado = (lista, texto) => { const t = raso(texto).replace(/\bnu pagamentos\b/g, 'nubank'); const xs = lista.filter((k) => { const ws = partes(k.nome); return ws.length && ws.every((w) => t.includes(w)); }); return xs.length === 1 ? xs[0] : null; };

/** Lançamento sugerido para uma linha nova: primeiro o que o dono já ensinou (i.mem), depois o que o texto diz. O que ele mudou nesta janela (i.ed) vale sobre tudo. */
function rascunho(x, an, { ref = '', gasto = 'diario' } = {}) {
  const i = x.item; const c = i.mem; const base = { valor: x.valor, descricao: x.descricao, data: x.data, parcela: x.parcela, categoria: c.categoria || i.cat || null, tags: [] }; const com = (f) => ({ ...base, ...f, ...i.ed });
  if (an.ehCartao) return com({ tipo: 'cartao', cartao_id: an.id, fatura: ref && ref !== refDaCompra(A.E.cartoes.find((k) => k.id === an.id), x.data) ? ref : null });
  const t = raso(`${i.rotulo} ${i.nome}`); const tudo = `${t} ${i.extra || ''}`; const outras = A.E.contas.filter((k) => k.ativo !== false && k.id !== an.id); const mais = x.sinal > 0;
  if ((c.tipo === 'transferencia' || souEu(i.nome))) { // entre as próprias contas: falta saber a outra ponta
    const sei = c.tipo === 'transferencia' ? [c.para, c.de].find((k) => outras.some((o) => o.id === k)) : null; const outra = citado(outras, tudo)?.id || sei || (outras.length === 1 ? outras[0].id : null);
    return com({ tipo: 'transferencia', conta_id: mais ? outra : an.id, conta_destino_id: mais ? an.id : outra, categoria: null });
  }
  if (!mais && (c.tipo === 'fatura' || /\bfatura|cartao de credito|\bpag\w* (de |do )?cartao/.test(t))) {
    const cs = cartoesAtivos(); const dito = cs.find((y) => y.id === c.cartao) || citado(cs, tudo); const k = dito || cs.find((y) => faturaExata(y.id, x.valor, x.data)) || citado(cs, nomeConta(an.id)) || cs[0];
    const fa = k && (faturaExata(k.id, x.valor, x.data) || faturaMaisPerto(k.id, x.data)); return com({ conta_id: an.id, tipo: 'fatura', cartao_id: k?.id || null, fatura: fa?.ref || '', descricao: fa ? `Fatura ${k.nome} ${mesCurto(fa.ref)}` : x.descricao, categoria: 'Cartão de crédito' });
  }
  if (c.tipo && !['cartao', 'ajuste', 'fatura'].includes(c.tipo) && TIPOS[c.tipo].sinal === x.sinal) return com({ conta_id: an.id, tipo: c.tipo, ...(c.tipo === 'entrada' && A.C.cartoes[c.pagador]?.pagador ? { pagador: c.pagador, categoria: null } : {}), ...(['economia', 'resgate'].includes(c.tipo) && c.pq ? { porquinho_id: c.pq } : {}) });
  if (mais && /\bsalario/.test(t)) return com({ conta_id: an.id, tipo: 'entrada', categoria: 'Salário' });
  if (mais && /\brend/.test(t)) return com({ conta_id: an.id, tipo: 'rendimento', porquinho_id: null, categoria: 'Investimentos' });
  return com({ conta_id: an.id, tipo: mais ? 'entrada' : gasto });
}
/** O que falta para poder lançar, em poucas palavras; vazio se está completo. */
const faltaEm = (f) => (f.tipo === 'transferencia' && !f.conta_id ? 'de qual conta?' : f.tipo === 'transferencia' && !f.conta_destino_id ? 'para qual conta?' : f.tipo === 'fatura' && !f.fatura ? 'qual fatura?' : (validarForm({ ...novoLanc(f), ...f }) || '').toLowerCase());
/** Pagamento visto na fatura: dá baixa na fatura que ele quita, saindo da conta do cartão. */
function rascunhoPagto(x, an) {
  const c = A.E.cartoes.find((k) => k.id === an.id);
  return { tipo: 'fatura', cartao_id: an.id, fatura: x.ref, conta_id: c.conta_id || A.C.principal, valor: x.valor, data: x.data, pago: x.data <= A.hoje, descricao: `Fatura ${c.nome} ${mesCurto(x.ref)}`, categoria: 'Cartão de crédito', tags: [], ...x.item.ed };
}
/**
 * Compra parcelada: a parcela que veio do banco e as que ainda vêm, menos as que já estão no app (irmas).
 * outras: o valor delas, que costuma mudar da primeira para as demais. A data da compra vai para o mês da fatura em que a parcela cai.
 */
function parcelasDe(r, parcela, outras = r.valor, irmas = []) {
  if (!parcela || r.tipo !== 'cartao') return [r]; const [a, n] = parcela.split('/').map(Number); const c = A.E.cartoes.find((k) => k.id === r.cartao_id); let data = r.data;
  for (let k = 1; k < a && r.fatura && refDaCompra(c, data) < r.fatura; k++) data = addMeses(data, 1); const fat = r.fatura && r.fatura !== refDaCompra(c, data) ? r.fatura : null; const grupo = irmas.find((l) => l.grupo)?.grupo || uid('G'); const tem = new Set(irmas.map((l) => l.parcela));
  return Array.from({ length: n - a + 1 }, (_, i) => ({ ...r, grupo, valor: i ? outras : r.valor, parcela: `${a + i}/${n}`, data: addMeses(data, i), fatura: fat ? somaMes(fat, i) : null, tags: [...(r.tags || [])] })).filter((l) => !tem.has(l.parcela));
}

// ------------------------------------------------------------------ janela de conferência
const CAMPOS_ED = ['tipo', 'descricao', 'valor', 'data', 'categoria', 'conta_id', 'conta_destino_id', 'cartao_id', 'porquinho_id', 'fatura', 'pagador', 'tags', 'obs', 'pago', 'pago_em', 'pontual', 'congelado'];
const COMUNS_ED = ['tipo', 'descricao', 'categoria', 'conta_id', 'conta_destino_id', 'cartao_id', 'porquinho_id', 'pagador', 'tags']; // o que vale também para as outras linhas de mesmo nome
const soCampos = (o, ks) => Object.fromEntries(Object.entries(o).filter(([k]) => ks.includes(k)));
const oQueMudou = (de, para) => Object.fromEntries(CAMPOS_ED.filter((k) => JSON.stringify(de[k] ?? null) !== JSON.stringify(para[k] ?? null)).map((k) => [k, para[k] ?? null]));
const bolIc = (i, cor) => `<span class="cat-ic" style="--c:${cor}">${ic(i)}</span>`;
/**
 * Mostra o que é novo, o que já estava lançado e o que veio com outro valor; só grava no fim.
 * arquivos: prints para ler. lido: arquivo do banco, já lido por lerArquivo. pre: { cartao, ref } quando vem de dentro de uma fatura.
 * Cada linha guarda o que o dono decidiu: ed (o que mudou à mão), mesmo (é este lançamento), novo (é outro), nao (não é a repetição sugerida), fora (não lançar), parc e parcV (as outras parcelas).
 */
async function conferirImportacao({ arquivos = null, lido = null, pre = null }) {
  if (!destinosImp().length) { toast('Cadastre uma conta ou um cartão antes'); return; }
  meuNome ??= (await Banco.ler('perfil').catch(() => null))?.nome || '';
  const saber = memoriaNomes(lido ? 0.92 : 0.86); const cats = categoriasDe(A.E, 'saida').concat(categoriasDe(A.E, 'entrada'));
  const P = { prints: [], itens: [], tipo: null, jeitos: [], topo: '', dest: pre?.cartao ? `k:${pre.cartao}` : '', ref: pre?.ref || '', total: null, gasto: 'diario', inv: false, lendo: null, erro: '', falhas: 0, verJa: false, verSobra: false, tirar: new Set() };
  let an = null; let vivo = true; const urls = []; const card = () => (P.dest || P.tipo || '')[0] === 'k';
  const el = abrirCamada('', { titulo: lido ? 'importar arquivo' : 'lançar por print', aoFechar: () => { vivo = false; if (!lido) printAberto = null; for (const u of urls) URL.revokeObjectURL(u); } }); const corpo = el.querySelector('.fcorpo'); el.querySelector('.folha').classList.add('imp');
  const conhecer = (i) => { i.mem = saber(i.nome); i.nao = i.mem.sabe || souEu(i.nome); i.cat = (i.cat && cats.find((c) => raso(c) === raso(i.cat))) || null; };

  async function ler(novos) {
    let falhas = 0; for (let k = 0; k < novos.length; k++) {
      P.lendo = { k, n: novos.length, p: 0, passo: 'lendo' }; desenhar();
      try {
        const texto = await Leitor.ler(novos[k], (d) => { if (P.lendo) { P.lendo.passo = d.passo; P.lendo.p = d.p || 0; andamento(); } }); if (!vivo) return;
        const r = Print.interpretar(texto, A.hoje); if (!r.itens.length) { falhas++; continue; } r.itens.forEach((i) => { i.arq = novos[k]; }); P.prints.push(r);
      } catch (e) { if (!vivo) return; P.erro = e.message; break; }
    }
    P.lendo = null; P.falhas = falhas; P.itens = Print.juntar(P.prints.map((r) => r.itens)); for (const i of P.itens) if (!i.mem) conhecer(i);
    P.jeitos = P.prints.map((r) => r.assinatura).filter(Boolean); P.topo = P.prints.map((r) => raso(r.topo)).join(' '); P.tipo = P.prints.map((r) => r.tipo).find(Boolean) || null; P.ref ||= P.prints.find((r) => r.ref)?.ref || ''; P.total = P.prints.find((r) => r.total && (!r.ref || r.ref === P.ref))?.total || null;
    P.dest ||= palpite(); desenhar();
  }
  /** Na fatura, compra é positiva. Há banco que manda ao contrário: quem diz é a linha de pagamento ou estorno; sem ela, a maioria. */
  function vira() {
    if (P.inv) return -1; if (P.dest[0] !== 'k') return 1; const pg = P.itens.filter((i) => i.sinal && /^(pagamento|pagto|estorno|credito de)\b/.test(raso(i.nome)));
    return (pg.length ? pg.map((i) => -i.sinal) : P.itens.map((i) => i.sinal || 1)).reduce((a, b) => a + b, 0) < 0 ? -1 : 1;
  }
  function regs() {
    const s = vira(); const conta = P.dest.slice(2); const cartao = P.dest[0] === 'k';
    const sinal = (i) => { const t = i.ed?.tipo; if (!t) return i.sinal ? i.sinal * s : cartao ? 1 : -1; if (cartao) return t === 'fatura' ? -1 : 1; return t === 'transferencia' ? (i.ed.conta_destino_id === conta ? 1 : -1) : TIPOS[t].sinal || -1; };
    return P.itens.map((i) => ({ data: i.ed?.data || i.data, valor: sinal(i) * (i.ed?.valor ?? i.valor), descricao: i.ed?.descricao || i.mem.nome, parcela: i.parcela, novo: i.novo, mesmo: i.mesmo, nao: i.nao, item: i }));
  }
  /** Para onde vai: o que o dono escolheu da última vez para a mesma tela ou o mesmo tipo de arquivo; o nome do banco; ou onde mais linhas já estão lançadas; ou as cores do print. */
  function palpite() {
    const ds = destinosImp().filter((d) => !P.tipo || d.k[0] === P.tipo); if (ds.length === 1) return ds[0].k;
    for (const j of P.jeitos) { const f = A.E.config.fontes?.[j]; if (f && ds.some((d) => d.k === f.d)) { P.gasto = f.g || P.gasto; P.inv = !!f.i; return f.d; } }
    const nome = citado(ds, P.topo); if (nome) return nome.k;
    const casam = ds.map((d) => { P.dest = d.k; const a = conciliar(regs(), d.k, { refFixa: d.k[0] === 'k' ? P.ref : null }); P.dest = ''; return { k: d.k, n: a.ja.length + a.acertos.length }; }).sort((a, b) => b.n - a.n); if (casam[0]?.n >= P.itens.length * 0.3 && casam[0].n > (casam[1]?.n || 0)) return casam[0].k; // uma coincidência de valor não basta
    const quanto = (d) => { const b = Object.keys(COR_BANCO).find((x) => raso(d.nome).includes(x)); if (!b) return 0; const [de, ate] = COR_BANCO[b]; let s = 0; for (const r of P.prints) (r.matiz || []).forEach((v, i) => { const g = i * 10 + 5; if ((g >= de && g <= ate) || (g + 360 >= de && g + 360 <= ate)) s += v; }); return s / (P.prints.length || 1); };
    const cor = ds.map((d) => ({ d, q: quanto(d) })).sort((a, b) => b.q - a.q); if (cor[0]?.q > 0.0003 && cor[0].q > 3 * (cor[1]?.q || 0)) { P.pelaCor = partes(cor[0].d.nome).join(' '); return cor[0].d.k; } return '';
  }

  function andamento() { const L = P.lendo; const b = corpo.querySelector('.imp-lendo'); if (!L || !b) return; b.querySelector('b').textContent = L.passo === 'baixando' ? 'Preparando o leitor…' : `Lendo ${L.n > 1 ? `${L.k + 1} de ${L.n}` : 'o print'}…`; b.querySelector('small').textContent = L.passo === 'baixando' ? 'só na primeira vez, cerca de 2 MB' : 'aqui no aparelho; a imagem não sai dele'; b.querySelector('.trilho i').style.width = `${Math.round(((L.k + (L.passo === 'baixando' ? 0.08 : 0.1 + L.p * 0.9)) / L.n) * 100)}%`; }
  const recorte = async (i, alvo) => { // o pedaço do print de onde a linha saiu, para conferir com o olho
    if (!i.foto) { const img = await createImageBitmap(i.arq); const m = Math.round(img.width * 0.02); const x = Math.max(0, i.caixa.x0 - m * 2); const y = Math.max(0, i.caixa.y0 - m); const w = Math.min(img.width, i.caixa.x1 + m * 2) - x; const h = Math.min(img.height, i.caixa.y1 + m) - y; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h); img.close(); i.foto = URL.createObjectURL(await new Promise((ok) => { c.toBlob(ok, 'image/png'); })); urls.push(i.foto); }
    if (alvo.isConnected) alvo.innerHTML = `<img src="${i.foto}" alt="Pedaço do print">`;
  };

  // parcelas: a primeira costuma ter centavos a mais, então quem está com o banco na mão diz o valor das outras
  const faltam = (x) => { const [a, n] = (x.parcela || '').split('/').map(Number); return x.f?.tipo === 'cartao' && n > a ? n - a - (x.irmas || []).filter((l) => +l.parcela.split('/')[0] > a).length : 0; }; const primeira = (x) => faltam(x) > 0 && x.parcela.startsWith('1/');
  const parcOk = (x) => !primeira(x) || x.item.parc === 'igual' || (x.item.parc === 'outro' && x.item.parcV > 0); const outrasDe = (x) => (primeira(x) && x.item.parc === 'outro' ? x.item.parcV : x.valor);
  const perguntaParcelas = (x) => { const i = x.item; const n = faltam(x); const b = (v, t) => `<button type="button" class="lc-chip${i.parc === v ? ' on' : ''}" data-imp="parc" data-v="${v}" aria-pressed="${i.parc === v}">${t}</button>`; return `<div class="imp-parc${parcOk(x) || i.fora ? '' : ' falta'}"><span>${n > 1 ? `As outras ${n}` : 'A outra'} também ${n > 1 ? 'são' : 'é'} de ${brl(x.valor)}?</span>${b('igual', n > 1 ? 'sim, iguais' : 'sim, igual')}${i.parc === 'outro' ? `<input inputmode="decimal" data-parc placeholder="valor de cada" aria-label="Valor das outras parcelas" value="${i.parcV ? fmtNum.format(i.parcV) : ''}">` : b('outro', 'outro valor')}</div>`; };
  const perguntaMesmo = (x) => { const l = x.talvez; return `<div class="imp-parc${x.item.fora ? '' : ' falta'}"><span>É ${esc(l.descricao)}, ${brl(l.valor)}, previsto para ${ddmm(l.data)}?</span><button type="button" class="lc-chip" data-imp="mesmo" data-v="${esc(l.id)}">sim, é ele</button><button type="button" class="lc-chip" data-imp="nao">não, é outro</button></div>`; };
  /** Previstos que ainda não apareceram e podem ser esta linha, do valor mais perto para o mais longe. */
  const previstos = (x) => (!an || !x.sinal ? [] : an.livres.filter((y) => (an.ehCartao ? y.ref === x.ref : y.sinal === x.sinal && diasEntre(y.l.data, x.data) <= 20)).sort((a, b) => !!a.l.parcela - !!b.l.parcela || Math.abs(a.l.valor - x.valor) - Math.abs(b.l.valor - x.valor)).slice(0, 4).map((y) => y.l));

  // o que aparece embaixo do nome
  const semConta = (id) => nomeConta(id).replace(/^conta( corrente)?\s+/i, '');
  const noBanco = (i, nome) => { const n = Print.esprem(nome); return n === Print.esprem(i.mem.limpo) || n === Print.esprem(i.nome) ? '' : `no banco, ${i.mem.limpo}`; };
  const detalhe = (x) => {
    const f = x.f; const p = x.parcela && `parcela ${x.parcela.replace('/', ' de ')}${faltam(x) && !primeira(x) ? (faltam(x) > 1 ? ` e as próximas ${faltam(x)}` : ' e a próxima') : ''}`;
    const que = !an ? '' : f.tipo === 'cartao' ? f.categoria || 'sem categoria' : f.tipo === 'transferencia' ? `transferência${x.sinal > 0 ? (f.conta_id ? ` de ${semConta(f.conta_id)}` : '') : f.conta_destino_id ? ` para ${semConta(f.conta_destino_id)}` : ''}` : `${TIPOS[f.tipo].nome}${COM_CAT.includes(f.tipo) ? ` · ${f.categoria || 'sem categoria'}` : ''}`;
    return [que, p, noBanco(x.item, f.tipo === 'fatura' ? x.item.nome : x.descricao)].filter(Boolean).join(' · ');
  };
  const AVISO = { data: 'confira a data', valor: 'confira o valor', nome: 'confira o nome', sentido: 'entrou ou saiu?' };
  const cx = (on, sim = 'Lançar', nao = 'Não lançar') => `<button type="button" class="lc-cx${on ? ' on' : ''}" data-imp="marca" aria-pressed="${on}" aria-label="${on ? nao : sim}">${on ? ic('check') : ''}</button>`;
  const deQuando = (d) => `${d === A.hoje ? 'hoje' : d === addDias(A.hoje, -1) ? 'ontem' : SEMANA[diaSemana(d)]}, ${ddmm(d)}`;
  const botaoMais = (t, cls = '') => `<label class="btn ${cls}">${ic('foto')} ${t}<input type="file" accept="image/*" multiple hidden data-imp-arq></label>`;

  function desenhar() {
    if (!vivo) return; const y = corpo.parentElement.scrollTop;
    if (P.lendo) { corpo.innerHTML = `<div class="imp-lendo"><span class="cat-ic g">${ic('foto')}</span><b></b><small></small><span class="trilho"><i></i></span></div>`; andamento(); return; }
    if (!P.itens.length) { corpo.innerHTML = `<div class="vazio"><div class="ic">${ic('foto')}</div>${P.erro ? `Não deu: ${esc(P.erro)}.` : 'Não achei lançamentos neste print. Ele precisa mostrar o nome e o valor de cada um.'}<br><br>${botaoMais('Escolher outro', 'pri')}</div>`; return; }
    const ds = destinosImp(); const ordem = P.tipo ? [...ds.filter((d) => d.k[0] === P.tipo), ...ds.filter((d) => d.k[0] !== P.tipo)] : ds; const cart = card(); const pos = new Map(P.itens.map((i, k) => [i, k]));
    an = P.dest ? conciliar(regs(), P.dest, { refFixa: cart ? P.ref || null : null }) : null; const novos = an ? an.novos : regs().map((r) => ({ ...r, sinal: r.valor < 0 ? -1 : 1, valor: Math.abs(r.valor) }));
    for (const x of novos) { x.f = an ? rascunho(x, an, { ref: cart ? P.ref : '', gasto: P.gasto }) : { tipo: 'cartao', categoria: x.item.ed?.categoria || x.item.mem.categoria }; x.falta = an ? faltaEm(x.f) : ''; } novos.sort((a, b) => pos.get(a.item) - pos.get(b.item));
    const vale = (xs) => xs.filter((x) => !x.item.fora); const vao = vale(novos); const acertos = vale(an?.acertos || []); const pagtos = vale(an?.pagtos || []); const tirar = (an?.sobra || []).filter((l) => P.tirar.has(l.id)); const soma = (xs) => arred(xs.reduce((a, x) => a + (cart ? 1 : x.sinal) * x.valor, 0));
    const item = (x, meio, fim = '') => `<div class="item imp-i${x.item.fora ? ' fora' : ''}" data-k="${pos.get(x.item)}">${meio}${fim}</div>`; const eOutro = '<button type="button" class="btn mini" data-imp="novo">é outro</button>';

    let dia = ''; const linhas = novos.map((x) => {
      const i = x.item; const f = x.f; const v = COM_CAT.includes(f.tipo) ? visualCat(f.categoria || SEM_CAT) : null; const duv = i.viu ? [] : i.duvida.filter((d) => d !== 'sentido' || !i.ed?.tipo); const cab = x.data !== dia ? `<div class="grupo-dia"><span>${deQuando(x.data)}</span></div>` : ''; dia = x.data; const mais = an && !cart && x.sinal > 0; const det = detalhe(x);
      const alerta = [...duv.map((d) => AVISO[d]), ...(x.falta && !i.fora ? [x.falta] : [])];
      return cab + item(x, `${cx(!i.fora)}${v ? `<button type="button" class="cat-ic lc-cat${f.categoria ? '' : ' vazia'}" style="--c:${v.cor}" data-imp="cat" aria-label="Trocar categoria">${ic(v.ic)}</button>` : bolinha(f.tipo)}<button type="button" class="tx" data-imp="abrir"><b>${esc(f.descricao || x.descricao)}</b>${det ? `<small>${esc(det)}</small>` : ''}${alerta.length ? `<em>${alerta.join(' · ')}</em>` : ''}</button><button type="button" class="vl${mais ? ' pos' : ''}" data-imp="abrir">${mais ? '+' : ''}${brl(x.valor)}</button>`, `${x.talvez ? perguntaMesmo(x) : primeira(x) ? perguntaParcelas(x) : ''}${duv.length && i.arq ? `<div class="imp-foto" data-foto="${pos.get(i)}"></div>` : ''}`);
    }).join('');
    const total = soma(vao); const datas = lido ? P.itens.map((i) => i.data).sort() : [];
    const secao = (cond, html) => (cond ? html() : ''); const link = (acao, txt, aberto) => `<button type="button" class="link-p" data-imp="${acao}"${aberto === undefined ? '' : ` aria-expanded="${aberto}"`}>${txt} ${ic(aberto ? 'cima' : 'baixo', 'mini')}</button>`;
    const conf = conferencia(vao, acertos, tirar); const faz = [vao.length + pagtos.length && `lançar ${vao.length + pagtos.length}`, acertos.length && `acertar ${acertos.length}`, tirar.length && `excluir ${tirar.length}`].filter(Boolean); const soVer = an ? an.ja.filter((x) => temNovidade(x, an.ehCartao)).length : 0; const fazer = faz.length ? faz.join(', ').replace(/, (?=[^,]*$)/, ' e ').replace(/^./, (z) => z.toUpperCase()) : soVer ? `Confirmar ${soVer}` : '';
    corpo.innerHTML = `${lido ? `<p class="txt imp-arq">${esc(lido.arquivo)}<br>${P.itens.length} linha${P.itens.length > 1 ? 's' : ''}, de ${ddmmaa(datas[0])} a ${ddmmaa(datas[datas.length - 1])}</p>` : ''}
      <div class="sec">Lançar em</div><div class="lc-chips imp-dest">${ordem.map((d) => `<button type="button" class="lc-chip${d.k === P.dest ? ' on' : ''}" style="--c:${d.cor}" data-imp="dest" data-v="${esc(d.k)}" aria-pressed="${d.k === P.dest}"><i style="color:${d.cor}">${ic(d.ic)}</i>${esc(d.nome)}</button>`).join('')}</div>
      ${secao(an && cart, () => link('ref', P.ref ? `na fatura de ${mesCurto(P.ref)}` : 'na fatura pela data de cada compra'))}${secao(an && !cart && lido, () => `<button type="button" class="link-p" data-imp="opcoes">${[P.gasto !== 'diario' && `gastos entram como ${TIPOS[P.gasto].nome}`, P.inv && 'sinais invertidos'].filter(Boolean).join(' · ') || 'opções'} ${ic('baixo', 'mini')}</button>`)}
      ${secao(an && P.pelaCor, () => `<p class="txt">Pelas cores, parece ${P.pelaCor.replace(/(^|\s)\w/g, (z) => z.toUpperCase()).replace('Itau', 'Itaú')}. Se não for, troque acima; na próxima vez eu já sei.</p>`)}${secao(!an, () => `<p class="txt">Não deu para saber de qual conta ou cartão é este ${lido ? 'arquivo' : 'print'}. Escolha acima; na próxima vez eu já sei.</p>`)}
      ${secao(linhas, () => `<div class="sec px-sec"><span>${an ? 'para lançar' : 'o que veio'} · ${vao.length}</span><span>${cart ? brl(total) : an ? brlSinal(total) : brl(Math.abs(total))}</span></div><div class="lista imp-l">${linhas}</div>`)}
      ${secao(an?.pagtos.length, () => `<div class="sec">Pagamento de fatura</div><div class="lista imp-l">${an.pagtos.map((x) => { const f = rascunhoPagto(x, an); const fa = A.C.faturas.find((z) => z.cartao_id === an.id && z.ref === f.fatura); const falta = fa ? arred(fa.devedor - x.valor) : 0; return item(x, `${cx(!x.item.fora)}${bolinha('fatura')}<button type="button" class="tx" data-imp="abrir"><b>Fatura de ${mesNome(f.fatura)}</b><small>${ddmm(x.data)} · sai de ${esc(semConta(f.conta_id))}${Math.abs(falta) > 0.01 ? ` · ${falta > 0 ? `ainda faltam ${brl(falta)}` : `${brl(-falta)} a mais que no app`}` : ''}</small></button><button type="button" class="vl" data-imp="abrir">${brl(x.valor)}</button>`); }).join('')}</div>`)}
      ${secao(an?.acertos.length, () => `<div class="sec">Vieram com outro valor</div><div class="lista imp-l">${an.acertos.map((x) => { const v = visualCat(x.l.categoria || SEM_CAT); const det = [x.l.parcela ? `parcela ${x.l.parcela.replace('/', ' de ')}` : ddmm(x.data), `estava ${brl(x.l.valor)}`, noBanco(x.item, x.l.descricao)].filter(Boolean).join(' · '); return item(x, `${cx(!x.item.fora, 'Acertar', 'Não acertar')}<span class="cat-ic so-largo" style="--c:${v.cor}">${ic(v.ic)}</span><span class="tx"><b>${esc(x.l.descricao)}</b><small>${esc(det)}${x.l.parcela && !x.l.parcela.endsWith(`/${x.l.parcela.split('/')[0]}`) ? '; acerta as próximas também' : ''}</small></span><span class="vl">${brl(x.valor)}</span>${eOutro}`); }).join('')}</div>`)}
      ${secao(an?.ja.length, () => `${link('ja', `${ic('ok')} ${an.ja.length === 1 ? '1 já estava lançado' : `${an.ja.length} já estavam lançados`}`, P.verJa)}${P.verJa ? `<div class="lista imp-l">${an.ja.map((x) => item(x, `<span class="tx"><b>${esc(x.l.descricao)}</b><small>${esc([ddmm(x.data), x.mudaData && `estava em ${ddmm(x.l.data)}`, noBanco(x.item, x.l.descricao)].filter(Boolean).join(' · '))}</small></span><span class="vl">${brl(x.valor)}</span>${eOutro}`)).join('')}</div>` : ''}`)}
      ${secao(lido && an?.sobra.length, () => { const n = an.sobra.length; return `${link('sobra', `${ic('arquivo')} ${n === 1 ? '1 está no app e não no arquivo' : `${n} estão no app e não no arquivo`}`, P.verSobra)}${P.verSobra ? `<p class="txt">Para ficar igual ao banco, marque o que quer excluir.${n > 1 ? ` <button type="button" class="imp-tudo" data-imp="tudo">${tirar.length === n ? 'desmarcar todos' : 'marcar todos'}</button>` : ''}</p><div class="lista imp-l">${an.sobra.map((l) => `<div class="item imp-i" data-l="${esc(l.id)}">${cx(P.tirar.has(l.id), 'Excluir', 'Não excluir')}<span class="tx"><b>${esc(l.descricao)}</b><small>${ddmm(l.data)}${l.serie_id ? ' · repetição' : l.parcela ? ` · parcela ${l.parcela.replace('/', ' de ')}` : ''}</small></span><span class="vl">${brl(l.valor)}</span></div>`).join('')}</div>` : ''}`; })}
      ${secao(an?.fora.length, () => `<p class="txt">De fora, por não ser compra: ${an.fora.map((x) => `${esc(x.descricao)} (${brl(Math.abs(x.valor))})`).join(', ')}.</p>`)}${conf}
      ${secao(P.falhas, () => `<p class="txt">${P.falhas === 1 ? 'Em um print não achei' : `Em ${P.falhas} prints não achei`} lançamentos.</p>`)}${secao(P.erro, () => `<p class="txt">Um print ficou sem ler: ${esc(P.erro)}.</p>`)}
      <div class="form-pe lc-pe">${lido ? '' : botaoMais('Outro print')}<button type="button" class="btn pri" data-imp="lancar"${!an || !fazer ? ' disabled' : ''}>${!an ? 'Escolha onde lançar' : fazer || 'Nada novo'}</button></div>`;
    corpo.parentElement.scrollTop = y; corpo.querySelectorAll('[data-foto]').forEach((d) => recorte(P.itens[+d.dataset.foto], d).catch(() => {})); if (P.dest) corpo.querySelector('.imp-dest .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /** Com o que está marcado, a fatura do app fica igual à do banco? O total vem do print ou da soma do arquivo. */
  function conferencia(vao, acertos, tirar) {
    if (!an?.ehCartao || !P.ref) return ''; const soma = (xs, f) => xs.reduce((a, x) => a + f(x), 0); const doBanco = lido ? arred(soma([...an.novos, ...an.acertos, ...an.ja.filter((x) => x.l.tipo === 'cartao')], (x) => x.valor)) : P.total; if (!doBanco) return '';
    const fat = A.C.faturas.find((f) => f.cartao_id === an.id && f.ref === P.ref); const conta = new Set((fat?.compras || []).filter((l) => !l.prevista && !l._aConfirmar).map((l) => l.id)); const era = (l) => (conta.has(l.id) ? Number(l.valor) : 0);
    const fica = arred((fat?.real || 0) + soma(vao.filter((x) => x.f.tipo === 'cartao'), (x) => x.valor) + soma(acertos, (x) => x.valor - era(x.l)) + soma(an.ja.filter((x) => x.l.tipo === 'cartao' && (x.mudaData || x.l.serie_id)), (x) => x.valor - era(x.l)) - soma(tirar, era)); const dif = arred(doBanco - fica); const igual = Math.abs(dif) < 0.01;
    const ate = P.itens.map((i) => i.ed?.data || i.data).sort().pop(); const depois = lido && dif < 0 ? arred(soma((fat?.compras || []).filter((l) => l.data > ate), era)) : 0;
    return `<p class="txt imp-bate${igual ? ' ok' : ''}">${igual ? `${ic('ok')} Com isso, a fatura de ${mesCurto(P.ref)} fica igual à do banco: ${brl(doBanco)}.` : `No banco, a fatura de ${mesCurto(P.ref)} está em ${brl(doBanco)}. No app vai ficar em ${brl(fica)}${dif > 0 ? `: faltam ${brl(dif)}${lido ? '' : ', talvez em outro print'}` : `, ${brl(-dif)} a mais${depois > 0.004 ? `. São ${brl(depois)} de depois de ${ddmm(ate)}, última data do arquivo` : ''}`}.`}</p>`;
  }

  /** Guarda o que o dono mudou numa linha. Nome, categoria, tipo e conta valem também para as outras linhas com o mesmo nome no banco. */
  function mudar(i, ed) {
    i.ed = { ...i.ed, ...ed }; i.mao = true; i.fora = false; const comum = soCampos(ed, COMUNS_ED); if (!Object.keys(comum).length) return;
    for (const o of P.itens) if (o !== i && !o.mao && o.sinal === i.sinal && Print.perto(o.nome, i.nome) > 0.95) o.ed = { ...o.ed, ...comum };
  }
  const ligar = (i, id) => { i.mesmo = id; i.novo = false; i.fora = false; if (i.ed) delete i.ed.descricao; desenhar(); };
  function editarLinha(i, x) {
    const antes = registroDe({ ...novoLanc(x.f), ...x.f }); const ps = i.parcela ? [] : previstos(x);
    const topo = (c) => { // de onde saiu a linha e, se couber, o atalho para dizer que ela é um lançamento que já estava previsto
      c.innerHTML = `${i.arq ? '<div class="imp-foto g"></div>' : `<p class="txt imp-orig">No banco: ${esc([i.rotulo, i.nome, i.extra].filter(Boolean).join(' · '))}</p>`}${ps.length ? `<div class="imp-prev"><span>Já estava previsto? Toque em qual é:</span><div>${ps.map((l) => `<button type="button" class="chip" data-prev="${esc(l.id)}">${esc(l.descricao)} · ${brl(l.valor)}</button>`).join('')}</div></div>` : ''}`; if (i.arq) recorte(i, c.firstElementChild).catch(() => {});
      c.onclick = (e) => { const b = e.target.closest('[data-prev]'); if (b) { e.stopPropagation(); fecharCamada(); ligar(i, b.dataset.prev); } };
    };
    abrirForm(x.f, { topo, aoSalvar: (r) => { i.viu = true; mudar(i, oQueMudou(antes, r)); desenhar(); } });
  }
  const achar = (i) => { const p = an?.pagtos.find((x) => x.item === i); return p ? { ...p, f: rascunhoPagto(p, an) } : an?.novos.find((x) => x.item === i); };

  el.addEventListener('change', (e) => { if (e.target.dataset?.impArq === undefined || !e.target.files.length) return; e.stopPropagation(); P.erro = ''; ler([...e.target.files]); });
  corpo.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-imp]'); if (!b || b.disabled) return; e.stopPropagation(); const { imp, v } = b.dataset; const k = +b.closest('[data-k]')?.dataset.k; const i = P.itens[k];
    switch (imp) {
      case 'dest': if (P.dest && P.dest[0] !== v[0]) for (const x of P.itens) if (x.ed) x.ed = soCampos(x.ed, ['descricao', 'categoria', 'tags', 'obs', 'valor', 'data']); for (const x of P.itens) x.mesmo = null; P.dest = v; P.pelaCor = ''; P.tirar.clear(); desenhar(); break;
      case 'marca': { const l = b.closest('[data-l]')?.dataset.l; if (!l) i.fora = !i.fora; else if (!P.tirar.delete(l)) P.tirar.add(l); desenhar(); break; }
      case 'ja': P.verJa = !P.verJa; desenhar(); break;
      case 'sobra': P.verSobra = !P.verSobra; desenhar(); break;
      case 'tudo': if (an.sobra.every((l) => P.tirar.has(l.id))) P.tirar.clear(); else for (const l of an.sobra) P.tirar.add(l.id); desenhar(); break;
      case 'parc': i.parc = v; i.fora = false; desenhar(); if (v === 'outro') setTimeout(() => corpo.querySelector(`[data-k="${k}"] [data-parc]`)?.focus(), 60); break; // espera o teclado próprio preparar o campo
      case 'mesmo': ligar(i, v); break;
      case 'nao': for (const o of P.itens) if (Print.perto(o.nome, i.nome) > 0.95) o.nao = true; desenhar(); break;
      case 'novo': i.novo = true; i.mesmo = null; i.fora = false; desenhar(); break;
      case 'ref': { const h = ymDe(A.hoje); const r = await escolher('fatura', [{ valor: '-', rotulo: 'pela data de cada compra' }, ...[...new Set([...(P.ref ? [P.ref] : []), ...[-2, -1, 0, 1, 2].map((d) => somaMes(h, d))])].sort().map((m) => ({ valor: m, rotulo: mesNome(m) }))], P.ref || '-'); if (r) { P.ref = r === '-' ? '' : r; desenhar(); } break; }
      case 'opcoes': { const g = P.gasto === 'diario' ? 'saida' : 'diario'; Leque.resto(b, [['gasto', `gastos entram como ${TIPOS[g].nome}`, g === 'saida' ? 'saida' : 'cesta', TIPOS[g].cor], ['inv', P.inv ? 'voltar os sinais do arquivo' : 'trocar entradas por saídas', 'transferir', '#7D92B5']], (o) => { if (o === 'gasto') P.gasto = g; else P.inv = !P.inv; desenhar(); }); break; }
      case 'cat': case 'abrir': { const x = achar(i); if (!x) { toast('Escolha antes onde lançar'); break; } if (imp === 'abrir') { editarLinha(i, x); break; } const r = await escolherCategoria(x.f); if (r) { mudar(i, { categoria: r.categoria }); desenhar(); } break; }
      case 'lancar': lancar(); break;
      default:
    }
  });
  corpo.addEventListener('input', (e) => { if (e.target.dataset?.parc === undefined) return; const i = P.itens[+e.target.closest('[data-k]').dataset.k]; const v = lerNumero(e.target.value); i.parcV = v > 0 ? arred(v) : 0; e.target.closest('.imp-parc').classList.toggle('falta', !i.parcV); });

  async function lancar() {
    const vale = (xs) => xs.filter((x) => !x.item.fora); const vao = vale(an.novos); const acertos = vale(an.acertos); const pagtos = vale(an.pagtos); const tirar = an.sobra.filter((l) => P.tirar.has(l.id)); const n = vao.length + pagtos.length;
    const falta = vao.find((x) => x.falta); if (falta) { toast({ 'para qual conta?': 'Diga para qual conta foi', 'de qual conta?': 'Diga de qual conta veio', 'qual fatura?': 'Diga qual fatura foi paga' }[falta.falta] || falta.falta.replace(/^./, (z) => z.toUpperCase())); editarLinha(falta.item, falta); return; }
    const pend = vao.find((x) => x.talvez || !parcOk(x)); if (pend) { toast(pend.talvez ? `É ${pend.talvez.descricao} ou é outro?` : 'Diga o valor das outras parcelas'); const d = corpo.querySelector(`[data-k="${P.itens.indexOf(pend.item)}"]`); d.scrollIntoView({ block: 'center', behavior: 'smooth' }); d.querySelector('[data-parc]')?.focus(); return; }
    await guardarVersao(lido ? 'antes de importar arquivo' : 'antes de lançar por print', true); const s = (q, t) => q && `${q} ${t}${q > 1 ? 's' : ''}`;
    await alterar((E, t) => {
      const out = []; const poe = (r, i) => { const l = { ...r, id: uid('L'), origem: lido ? 'importado' : 'print' }; if (l.tipo !== 'fatura' || i.mem.tipo === 'fatura' || !/fatura|pagamento/.test(raso(i.nome))) l.nome_banco = i.mem.limpo; E.lancamentos.push(l); out.push(l); };
      for (const x of vao) for (const r of parcelasDe(registroDe({ ...novoLanc(x.f), ...x.f }), x.f.parcela, outrasDe(x), x.irmas)) poe(r, x.item);
      for (const x of pagtos) { const f = rascunhoPagto(x, an); poe(registroDe({ ...novoLanc(f), ...f }), x.item); }
      out.push(...marcarConferidos(E, an, an.ehCartao ? P.ref : '', acertos)); for (const l of tirar) excluirRegistro(E, 'lancamentos', l.id, t);
      if (P.jeitos.length) { const f = { ...(E.config.fontes || {}) }; for (const j of P.jeitos) f[j] = { d: P.dest, ...(P.gasto !== 'diario' ? { g: P.gasto } : {}), ...(P.inv ? { i: 1 } : {}) }; E.config.fontes = f; out.push(E.config); } // de qual conta ou cartão é esta tela ou este tipo de arquivo
      return out;
    }, [s(n, 'lançado'), s(acertos.length, 'acertado'), s(tirar.length, 'excluído')].filter(Boolean).join(', ') || 'Confirmados');
    fecharCamada();
  }
  if (lido) { Object.assign(P, { itens: lido.itens, tipo: lido.tipo, jeitos: [lido.jeito], topo: lido.banco }); P.itens.forEach(conhecer); P.dest ||= palpite(); if (lido.ref && P.dest[0] === 'k') P.ref = lido.ref; desenhar(); return; }
  printAberto = (mais) => { if (P.lendo) toast('Espere terminar a leitura'); else ler(mais); }; ler(arquivos);
}

/** Janela "importar": print ou arquivo. */
function escolherImportacao(pre = null) { if (soOlhar()) return;
  const dados = pre ? ` data-cartao="${esc(pre.cartao)}" data-ref="${pre.ref || ''}"` : '';
  abrirCamada(`<div class="lista"><label class="item">${bolIc('foto', '#6C7FD0')}<span class="tx"><b>print da tela</b><small>do extrato ou da fatura; pode escolher vários</small></span><input type="file" accept="image/*" multiple data-a="importar-print"${dados} hidden></label>
    <label class="item">${bolIc('arquivo', '#3E9FA6')}<span class="tx"><b>arquivo do banco</b><small>CSV ou OFX</small></span><input type="file" accept=".csv,.ofx,.txt,text/csv,application/x-ofx" data-a="importar-csv"${dados} hidden></label></div><p class="txt" style="padding-top:12px">O que já está lançado é reconhecido e não entra de novo. Os nomes e as categorias que você corrigir ficam aprendidos.${pc() ? ' Um print copiado também pode ser colado com Ctrl+V.' : ''}</p>`, { titulo: 'importar' });
}
/** Abre direto a galeria (botão "print" do "+"). */
function pedirPrints(pre = null) { if (soOlhar()) return; const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.onchange = () => { if (i.files.length) importarPrints([...i.files], pre); }; i.click(); }
/** Abre direto a escolha do arquivo do banco. */
function pedirArquivo(pre = null) { if (soOlhar()) return; const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.ofx,.txt,text/csv,application/x-ofx'; i.onchange = () => { if (i.files[0]) importarCsv(i.files[0], pre); }; i.click(); }
document.addEventListener('paste', (e) => { const fs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/')); if (!fs.length) return; e.preventDefault(); importarPrints(fs); });
/** Prints ou arquivos que chegaram pelo "compartilhar" do Android: o sw.js guarda e abre #novo=print. */
async function receberCompartilhados() {
  if (!('caches' in window)) return false; const c = await caches.open('recebidos'); const ks = await c.keys(); const fs = []; for (const k of ks) { const r = await c.match(k); const nome = decodeURIComponent(r.headers.get('x-nome') || 'print'); fs.push(new File([await r.blob()], nome, { type: r.headers.get('content-type') || '' })); await c.delete(k); }
  const imgs = fs.filter((f) => f.type.startsWith('image/')); if (imgs.length) importarPrints(imgs); else if (fs.length) importarCsv(fs[0]); return fs.length > 0;
}
// arrastar a linha da conferência para a esquerda é o mesmo que tocar na caixinha dela
(window.ARRASTAR ||= []).push((t) => { const el = t.closest('.imp-i'); const b = el?.querySelector('[data-imp=marca]'); if (!b) return null; const rot = b.getAttribute('aria-label').toLowerCase(); return { el, dir: null, esq: [rot, /^não (lançar|acertar)|^excluir/.test(rot) ? 'neg' : 'pos', () => b.click()] }; });
