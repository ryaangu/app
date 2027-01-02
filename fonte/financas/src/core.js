'use strict';
// =====================================================================================
//  Finanças — núcleo: utilidades, modelo, motor de cálculo, armazenamento e sincronização
//  Sem servidor: os dados ficam no navegador (IndexedDB) e num arquivo JSON que você
//  guarda no OneDrive/Drive. Cada registro tem "upd" (quando mudou) e exclusões viram
//  "excluidos" (lápides), então juntar o arquivo do celular com o do PC não perde nada.
// =====================================================================================

// ------------------------------------------------------------------ datas e números
const pad2 = (n) => String(n).padStart(2, '0');
const isoDe = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hojeISO = () => isoDe(new Date());
const agoraISO = () => new Date().toISOString();
const dataDe = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const diasNoMes = (y, m) => new Date(y, m, 0).getDate();
const addDias = (iso, n) => { const d = dataDe(iso); d.setDate(d.getDate() + n); return isoDe(d); };
function addMeses(iso, n, dia) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = y * 12 + (m - 1) + n; const ny = Math.floor(t / 12); const nm = (t % 12) + 1;
  return `${ny}-${pad2(nm)}-${pad2(Math.min(dia || d, diasNoMes(ny, nm)))}`;
}
const ymDe = (iso) => iso.slice(0, 7);
const somaMes = (ym, n) => addMeses(ym + '-01', n).slice(0, 7);
const fimDoMes = (ym) => `${ym}-${pad2(diasNoMes(+ym.slice(0, 4), +ym.slice(5, 7)))}`;
const diaSemana = (iso) => dataDe(iso).getDay();
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const mesCurto = (ym) => `${MESES[+ym.slice(5, 7) - 1]}/${ym.slice(2, 4)}`;
const mesLongo = (ym) => `${MESES_LONGOS[+ym.slice(5, 7) - 1]} de ${ym.slice(0, 4)}`;
const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
/** Dia e mês; com o ano quando não é o atual: em listas que vão longe, "30/12" sozinho engana. */
const ddmmA = (iso) => (iso.slice(0, 4) === hojeISO().slice(0, 4) ? ddmm(iso) : `${ddmm(iso)}/${iso.slice(2, 4)}`);
const ddmmaa = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const arred = (v) => Math.round((Number(v) || 0) * 100) / 100;
const fmtNum = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const Oculto = { on: false }; const MASCARA = 'R$ ••••'; // valores escondidos na tela (nos campos de digitar continuam visíveis)
const brl = (v) => Oculto.on ? MASCARA : `${v < -0.004 ? '−' : ''}R$ ${fmtNum.format(Math.abs(arred(v)))}`;
const brlSinal = (v) => Oculto.on ? MASCARA : `${v > 0.004 ? '+' : ''}${brl(v)}`;
function curto(v) { // 1.234 → R$ 1,2 mil (valor resumido, sempre com R$)
  if (Oculto.on) return MASCARA; const a = Math.abs(v); const s = v < -0.004 ? '−' : '';
  if (a >= 1e6) return `${s}R$ ${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',').replace(/,0$/, '')} mi`;
  if (a >= 1e3) return `${s}R$ ${(a / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace('.', ',').replace(/,0$/, '')} mil`;
  return `${s}R$ ${a.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; // abaixo de mil: sempre com centavos (R$ 67,00)
}
function lerNumero(txt) {
  if (typeof txt === 'number') return txt;
  let s = String(txt || '').trim().replace(/[R$\s]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // 5.000 = cinco mil
  return Number(s);
}
const uid = (p = 'L') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\b(pix|ted|doc|parc(ela)?|ltda|s\.?a\.?|me|eireli|compra|pagamento|pgto)\b/g, ' ')
  .replace(/\d+\s*\/\s*\d+/g, ' ').replace(/[^a-z]+/g, ' ').trim();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ------------------------------------------------------------------ modelo
const TIPOS = {
  entrada: { nome: 'entrada', plural: 'entradas', dica: 'salário, comissão, vales', letra: '↙', cor: 'var(--t-entrada)', sinal: 1 },
  saida: { nome: 'saída', plural: 'saídas', dica: 'gastos fixos, boletos, aluguel', letra: '↗', cor: 'var(--t-saida)', sinal: -1 },
  diario: { nome: 'diário', plural: 'diários', dica: 'gastos variáveis, compras', letra: 'D', cor: 'var(--t-diario)', sinal: -1 },
  economia: { nome: 'economia', plural: 'economias', dica: 'guardar num porquinho', letra: 'E', cor: 'var(--t-economia)', sinal: -1 },
  cartao: { nome: 'gasto com cartão', plural: 'gastos com cartão', dica: 'compras no crédito, parceladas', letra: 'C', cor: 'var(--t-cartao)', sinal: -1 },
  resgate: { nome: 'resgate', plural: 'resgates', dica: 'tirar de um porquinho', letra: 'R', cor: 'var(--t-economia)', sinal: 1 },
  fatura: { nome: 'pagamento de fatura', plural: 'pagamentos de fatura', dica: 'pagar a fatura do cartão', letra: 'F', cor: 'var(--t-cartao)', sinal: -1 },
  transferencia: { nome: 'transferência', plural: 'transferências', dica: 'entre suas contas', letra: '⇄', cor: 'var(--t-neutro)', sinal: 0 },
  rendimento: { nome: 'rendimento', plural: 'rendimentos', dica: 'juros da caixinha ou da conta', letra: '%', cor: 'var(--t-economia)', sinal: 1 },
  ajuste: { nome: 'ajuste de saldo', plural: 'ajustes', dica: 'define o saldo real de uma data', letra: '=', cor: 'var(--t-neutro)', sinal: 0 },
};
const PRINCIPAIS = ['entrada', 'saida', 'diario', 'economia', 'cartao'];
const MAIS = ['fatura', 'resgate', 'transferencia', 'rendimento', 'ajuste'];

const CATEGORIAS_PADRAO = {
  entrada: ['Salário', 'Renda extra', 'Reembolso', 'Outras entradas'],
  saida: ['Mercado', 'Delivery e restaurantes', 'Moradia', 'Combustível', 'Aplicativos', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Vestuário e compras', 'Eletrônicos', 'Assinaturas', 'Pet', 'Encargos financeiros', 'Impostos e taxas', 'Outras saídas'],
};
const CONFIG_PADRAO = {
  dia_adiantamento: 15, dia_salario: 30, ajustar_dia_util: true,
  respiro: { ativo: true, minimo: 300, colchao: 0, meses: 3 },
  socorro: { ativo: true, folga: 0, devolver: 'fim_mes', excluir: [], auto: false, dividir: 'proporcional' },
  previsao_diario: 'media', // diários previstos: media (últimos 90 dias) | nenhuma
  previsao_dias: true, // prever no próprio dia o que se gasta a mais sempre no mesmo dia do mês
  previsao_cartao: true, // compras variáveis no cartão previstas nas faturas futuras
  orcamento_na_projecao: true, // mês com orçamento: o que falta gastar entra como previsto
  horizonte_meses: 12,
  tema: 'auto',
  categorias: CATEGORIAS_PADRAO,
  upd: '1970-01-01T00:00:00.000Z',
};
const COLECOES = ['contas', 'cartoes', 'porquinhos', 'lancamentos', 'series', 'orcamento', 'checkins'];
function vazio() {
  return { app: 'financas', versao: 2, contas: [], cartoes: [], porquinhos: [], lancamentos: [], series: [], orcamento: [], checkins: [],
    config: JSON.parse(JSON.stringify(CONFIG_PADRAO)), excluidos: {}, atualizado: null, dispositivo: null };
}
function normalizar(E) {
  const b = vazio();
  const out = { ...b, ...E };
  for (const c of COLECOES) out[c] = Array.isArray(E?.[c]) ? E[c] : [];
  out.config = { ...b.config, ...(E?.config || {}) };
  for (const k of ['respiro', 'socorro']) out.config[k] = { ...b.config[k], ...(E?.config?.[k] || {}) };
  out.config.categorias = { ...b.config.categorias, ...(E?.config?.categorias || {}) };
  out.excluidos = E?.excluidos || {};
  // guardar, resgatar e rendimento são sempre Investimentos: o que separa um do outro é o porquinho (antes, a categoria podia vir do nome parecido com o de um gasto ou entrada)
  for (const l of [...out.lancamentos, ...out.series]) if (['economia', 'resgate', 'rendimento'].includes(l.tipo) && l.categoria !== 'Investimentos') { l.categoria = 'Investimentos'; l.subcategoria = null; }
  out.porquinhos = out.porquinhos.filter((p) => !p.arquivado);
  for (const x of out.series) if (x.pausada) { x.congelada = true; delete x.pausada; } // "pausada" agora é "congelada" // não existe mais "arquivado": arquivado = excluído
  return out;
}

// ------------------------------------------------------------------ juntar (sincronização)
/** Junta dois estados: por registro vence o "upd" mais novo; exclusões (lápides) valem se forem mais novas. */
function juntar(a, b) {
  a = normalizar(a); b = normalizar(b);
  const out = vazio();
  out.excluidos = { ...a.excluidos };
  for (const [id, t] of Object.entries(b.excluidos)) if (!out.excluidos[id] || t > out.excluidos[id]) out.excluidos[id] = t;
  for (const c of COLECOES) {
    const m = new Map();
    for (const r of [...a[c], ...b[c]]) {
      const x = m.get(r.id);
      if (!x || (r.upd || '') > (x.upd || '')) m.set(r.id, r);
    }
    out[c] = [...m.values()].filter((r) => !(out.excluidos[r.id] && out.excluidos[r.id] >= (r.upd || '')));
  }
  out.config = (b.config.upd || '') > (a.config.upd || '') ? b.config : a.config;
  out.atualizado = [a.atualizado, b.atualizado].filter(Boolean).sort().pop() || null;
  // lápides com mais de 400 dias já foram vistas por todos os aparelhos
  const limite = new Date(Date.now() - 400 * 864e5).toISOString();
  for (const [id, t] of Object.entries(out.excluidos)) if (t < limite) delete out.excluidos[id];
  return out;
}
/**
 * Conflitos: o mesmo registro mudou nos dois lados desde a última sincronização, com conteúdos diferentes.
 * Vence o mais recente (como no juntar); a lista serve para mostrar e permitir usar a outra versão.
 */
function conflitos(local, outro, desde) {
  if (!desde) return [];
  const out = [];
  const limpo = (r) => JSON.stringify({ ...r, upd: undefined });
  for (const c of COLECOES) {
    const m = new Map((outro[c] || []).map((r) => [r.id, r]));
    for (const r of local[c] || []) {
      const x = m.get(r.id);
      if (x && (r.upd || '') > desde && (x.upd || '') > desde && limpo(r) !== limpo(x)) {
        const [ganhou, perdeu] = (r.upd || '') >= (x.upd || '') ? [r, x] : [x, r];
        out.push({ colecao: c, id: r.id, ganhou, perdeu });
      }
    }
  }
  return out;
}
/** Assinatura do conteúdo (para saber se mudou algo de fato). */
function assinatura(E) {
  const partes = COLECOES.map((c) => E[c].map((r) => r.id + (r.upd || '')).sort().join('|'));
  return partes.join('#') + '#' + (E.config.upd || '') + '#' + Object.keys(E.excluidos).length;
}

// ------------------------------------------------------------------ séries (repetições)
function ocorrencias(s, ate) {
  const out = [];
  if (!s.inicio) return out;
  const de = s.gerado_ate || addDias(s.inicio, -1);
  const fim = s.fim && s.fim < ate ? s.fim : ate;
  const util = (iso) => { if (!s.dia_util) return iso; let x = iso; while ([0, 6].includes(diaSemana(x))) x = addDias(x, -1); return x; };
  if (s.freq === 'semanal' || s.freq === 'diaria') {
    const passo = s.freq === 'semanal' ? 7 : 1;
    let x = s.inicio; let i = 0;
    while (x <= fim && i < 3000) { if (x > de) out.push(x); x = addDias(x, passo); i++; }
    return out;
  }
  const passoM = s.freq === 'anual' ? 12 : (Number(s.meses) || 1);
  const dia = Number(s.dia) || +s.inicio.slice(8, 10);
  for (let i = 0; i < 1200; i++) {
    const base = addMeses(s.inicio.slice(0, 8) + '01', i * passoM, dia);
    const x = util(base);
    if (base < s.inicio && !(s.dia_util && base.slice(0, 7) === s.inicio.slice(0, 7))) continue;
    if (x > fim) break;
    if (x > de) out.push(x);
  }
  return out;
}
const doSerie = (s, id, d, t) => ({ id, tipo: s.tipo, valor: s.valor, descricao: s.descricao, data: d, pago: false, conta_id: s.conta_id || null, conta_destino_id: s.conta_destino_id || null, cartao_id: s.cartao_id || null, porquinho_id: s.porquinho_id || null, categoria: s.categoria || null, subcategoria: s.subcategoria || null, tags: s.tags || [], ...(s.dividido?.length ? { dividido: acertaDivisao(s.dividido, s.valor) } : {}), serie_id: s.id, upd: t });
/** Próxima versão livre: nenhum id dela pode estar em excluidos nem em uso (mudar, desfazer e mudar de novo repetia a versão, e nada nascia). */
const versaoLivre = (E, s, datas, ids) => { let v = s.v || 0; while (v < 1000 && datas.some((d) => E.excluidos[`${s.id}.${v}@${d}`] || ids.has(`${s.id}.${v}@${d}`))) v++; return v; };
/** Mês (ou dia, na semanal e na diária) de uma ocorrência. Lançamento que mudou de data continua valendo pelo dia em que nasceu, que está no id. */
const vezDe = (s, d) => (s.freq === 'mensal' ? d.slice(0, 7) : d);
const nasceuEm = (l) => /@(\d{4}-\d{2}-\d{2})$/.exec(l.id)?.[1] || l.data;
/** O dono excluiu um lançamento: se é de repetição, ela anota a vez em s.pula e nunca mais cria a mesma. Devolve os registros tocados, para o alterar. Exclusão feita pelo próprio app (refazer, congelar) usa excluirRegistro. */
function excluirVez(E, id, t) {
  const l = E.lancamentos.find((x) => x.id === id); E.lancamentos = E.lancamentos.filter((x) => x.id !== id); E.excluidos[id] = t; const s = l?.serie_id && E.series.find((x) => x.id === l.serie_id); if (!s) return [];
  s.pula = [...new Set([...(s.pula || []), vezDe(s, nasceuEm(l))])]; return [s];
}
/**
 * Repetição ativa nunca fica com buraco: duas ou mais vezes seguidas faltando, sem o dono ter pulado, voltam. Só as que faltam.
 * O buraco vem de troca de versão, de desfazer ou da junção de dois aparelhos. Exclusões de antes de existir s.pula: se cada vez saiu num instante diferente, foi o dono, uma a uma, e fica.
 */
function refazerSumida(E, s, hoje, ate, ids, t) {
  const pula = new Set(s.pula || []); const tem = new Set(); for (const l of E.lancamentos) if (l.serie_id === s.id) { tem.add(vezDe(s, l.data)); tem.add(vezDe(s, nasceuEm(l))); }
  const grupos = []; let g = []; for (const d of ocorrencias({ ...s, gerado_ate: addDias(hoje, -1) }, ate)) { const k = vezDe(s, d); if (pula.has(k)) continue; if (tem.has(k)) { g = []; continue; } if (!g.length) grupos.push(g); g.push(d); }
  const quando = (d) => { for (let v = s.v || 0; v >= 0; v--) { const x = E.excluidos[`${s.id}.${v}@${d}`]; if (x) return x; } return null; };
  const faltam = grupos.filter((xs) => { if (xs.length < 2) return false; const q = xs.map(quando); return !(q.every(Boolean) && new Set(q).size === xs.length); }).flat(); if (!faltam.length) return false;
  s.v = versaoLivre(E, s, faltam, ids); s.upd = t; for (const d of faltam) { const id = `${s.id}.${s.v}@${d}`; E.lancamentos.push(doSerie(s, id, d, t)); ids.add(id); } return true;
}
/** Início no futuro numa repetição que já teve lançamento: veio errado (da planilha antiga) e nada nasce até lá. Volta para o primeiro lançamento dela. Início que o dono escolheu na janela (inicio_dono) não se mexe. */
function acertarInicio(E, s, hoje, t) {
  if (s.inicio_dono || !s.inicio || s.inicio <= hoje) return false; const ds = E.lancamentos.filter((l) => l.serie_id === s.id).map((l) => (l.data < nasceuEm(l) ? l.data : nasceuEm(l))).sort(); if (!ds.length || ds[0] > hoje) return false;
  if (!s.dia) s.dia = +s.inicio.slice(8); s.inicio = ds[0]; s.upd = t; return true;
}
/** Dois aparelhos mudaram a mesma repetição antes de se encontrar: a junção traz as duas versões da mesma vez. Fica a da versão em vigor (ou a mais nova); o que já foi pago ou confirmado não se mexe. */
function tirarDobradas(E, s, hoje, t) {
  const m = new Map(); const sai = new Set(); const ver = (l) => +(/\.(\d+)@/.exec(l.id)?.[1] ?? -1); const atual = (l) => ver(l) === (s.v || 0);
  for (const l of E.lancamentos) { if (l.serie_id !== s.id || l.pago || l.confirmado || l.data < hoje || ver(l) < 0) continue; const k = vezDe(s, nasceuEm(l)); const o = m.get(k); if (!o) { m.set(k, l); continue; } const fica = atual(l) !== atual(o) ? (atual(l) ? l : o) : (l.upd || '') > (o.upd || '') ? l : o; sai.add(fica === l ? o.id : l.id); m.set(k, fica); }
  if (!sai.size) return false; E.lancamentos = E.lancamentos.filter((l) => !sai.has(l.id)); for (const id of sai) E.excluidos[id] = t; return true;
}
/** Cria as ocorrências que faltam até o horizonte. IDs determinísticos: dois aparelhos geram o mesmo registro. */
function materializar(E, hoje = hojeISO()) {
  const ate = fimDoMes(somaMes(ymDe(hoje), E.config.horizonte_meses || 12));
  let mudou = false;
  const ids = new Set(E.lancamentos.map((l) => l.id));
  const t = agoraISO();
  for (const s of E.series) {
    if (s.pausada || s.congelada) continue;
    if (['mensal', undefined].includes(s.freq) && acertarInicio(E, s, hoje, t)) mudou = true;
    if (tirarDobradas(E, s, hoje, t)) { mudou = true; for (const id of ids) if (E.excluidos[id]) ids.delete(id); }
    const pula = new Set(s.pula || []); const novas = ocorrencias(s, ate).filter((d) => !pula.has(vezDe(s, d)));
    if (novas.filter((d) => E.excluidos[`${s.id}.${s.v || 0}@${d}`]).length > 1 && !novas.some((d) => ids.has(`${s.id}.${s.v || 0}@${d}`))) { s.v = versaoLivre(E, s, novas, ids); s.upd = t; }
    for (const d of novas) {
      const id = `${s.id}.${s.v || 0}@${d}`;
      if (ids.has(id) || E.excluidos[id]) continue;
      E.lancamentos.push(doSerie(s, id, d, t));
      ids.add(id); mudou = true;
    }
    if (novas.length || (s.gerado_ate || '') < ate) { if ((s.gerado_ate || '') < ate) { s.gerado_ate = ate; mudou = true; } }
    if (refazerSumida(E, s, hoje, ate, ids, t)) mudou = true;
  }
  return mudou;
}

// ------------------------------------------------------------------ cartões
function refDaCompra(cartao, iso) {
  const fech = Number(cartao.fechamento) || 1; const venc = Number(cartao.vencimento) || 10;
  const [y, m, d] = iso.split('-').map(Number);
  const f = addMeses(`${y}-${pad2(m)}-01`, d >= fech ? 1 : 0);
  return addMeses(f, venc <= fech ? 1 : 0).slice(0, 7);
}
function datasDaFatura(cartao, ref) {
  const fech = Number(cartao.fechamento) || 1; const venc = Number(cartao.vencimento) || 10;
  const vIso = `${ref}-${pad2(Math.min(venc, diasNoMes(+ref.slice(0, 4), +ref.slice(5, 7))))}`;
  const fRef = venc <= fech ? somaMes(ref, -1) : ref;
  const fIso = `${fRef}-${pad2(Math.min(fech, diasNoMes(+fRef.slice(0, 4), +fRef.slice(5, 7))))}`;
  return { fechamento: fIso, vencimento: vIso };
}

// ------------------------------------------------------------------ motor
/**
 * Calcula tudo a partir do estado: faturas, movimentos por conta/porquinho/cartão, saldos.
 * Itens não pagos com data passada contam hoje ("atrasados"), como no app antigo.
 */
/** Congelado: fica na lista, mas não conta em nada (saldo, faturas, totais, previsões). Vale para o lançamento ou para a repetição inteira. */
function estaCongelado(E, l) {
  if (l.congelado) return true;
  if (!l.serie_id || l.pago) return false;
  const s = E.series.find((x) => x.id === l.serie_id);
  return !!(s && (s.congelada || s.pausada));
}
/**
 * Cartão que outra pessoa paga (cartao.pagador = nome; pagador_desde = primeira fatura que vale). A fatura, as compras e os depósitos dela
 * (entrada com pagador = id do cartão) não são dinheiro do dono: não contam no saldo, nos totais nem nas médias. Ver o "colchão" em calcular.
 */
const faturaDeles = (c, ref) => !!(c && c.pagador && ref >= (c.pagador_desde || ''));
function ehDeles(cartoes, l) {
  if (l.tipo === 'entrada') return !!(l.pagador && cartoes[l.pagador]?.pagador);
  const c = cartoes[l.cartao_id]; if (!c || !c.pagador) return false;
  return l.tipo === 'cartao' ? faturaDeles(c, l.fatura || refDaCompra(c, l.data)) : l.tipo === 'fatura' && faturaDeles(c, l.fatura || ymDe(l.data));
}
/** Compra dividida com alguém: cada um com {p: nome, v: valor, f: fração, quando não foi digitado}. Mudou o valor da compra, quem tem fração acompanha. */
const acertaDivisao = (ds, valor) => (ds?.length ? ds.map((d) => ({ ...d, v: d.f ? arred(valor * d.f) : Math.min(d.v, valor) })) : undefined);
const parteOutros = (l) => (l.dividido?.length && ['saida', 'diario', 'cartao'].includes(l.tipo) ? Math.min(Number(l.valor) || 0, arred(l.dividido.reduce((a, d) => a + (Number(d.v) || 0), 0))) : 0);
/** Para totais, médias e limites: a compra dividida entra só com a parte do dono. O saldo e a fatura usam sempre o valor cheio. */
const minhaParte = (l) => { const o = l._cheio === undefined ? parteOutros(l) : 0; return o ? { ...l, valor: arred(l.valor - o), _cheio: l.valor } : l; };
const soMinhas = (ls) => (ls.some((l) => l.dividido || l.reembolso) ? ls.filter((l) => !l.reembolso).map(minhaParte) : ls); // o que devolveram não é entrada nova
/** Quem deve ao dono: [{p, falta, depois (parcelas à frente), itens: [{l, v, resta}], pagos: [l]}]. O recebido abate do mais antigo para o mais novo. */
function quemDeve(E, hoje = hojeISO()) {
  const m = new Map(); const de = (p) => { const k = norm(p); if (!m.has(k)) m.set(k, { p, falta: 0, depois: 0, itens: [], pagos: [] }); return m.get(k); };
  for (const l of [...E.lancamentos].filter((x) => !x.cancelado && !estaCongelado(E, x)).sort((a, b) => (a.data < b.data ? -1 : 1))) {
    if (parteOutros(l)) for (const d of l.dividido) { const x = de(d.p); if (l.data <= hoje) x.itens.push({ l, v: Number(d.v) || 0 }); else if (l.grupo) x.depois = arred(x.depois + (Number(d.v) || 0)); }
    if (l.tipo === 'entrada' && l.reembolso && l.pago) de(l.reembolso).pagos.push(l);
  }
  for (const x of m.values()) { let r = arred(x.pagos.reduce((a, l) => a + (Number(l.valor) || 0), 0)); x.falta = arred(x.itens.reduce((a, i) => a + i.v, 0) - r); for (const i of x.itens) { const u = Math.min(r, i.v); i.resta = arred(i.v - u); r = arred(r - u); } }
  return [...m.values()].sort((a, b) => b.falta - a.falta);
}
/**
 * Contas fixas que ficaram mais caras: o mesmo nome, no mesmo lugar, uma vez por mês, com valor que se repetia (no anual, basta o ano anterior) e subiu.
 * Conta que varia todo mês (luz, água) nunca repete o valor e por isso não entra. Devolve do mais novo ao mais antigo: {k, nome, de, para, d, pct, data, ano, serie, l}.
 */
function reajustes(E, hoje = hojeISO()) {
  const g = new Map(); const igual = (a, b) => Math.abs(a - b) <= Math.max(0.05, b * 0.01); const out = [];
  for (const l of E.lancamentos) { if (l.cancelado || l.parcela || l.grupo || !['saida', 'cartao'].includes(l.tipo) || l.data > hoje || (l.tipo === 'saida' && !l.pago) || !norm(l.descricao)) continue; const k = `${norm(l.descricao)}|${l.cartao_id || l.conta_id || ''}`; if (!g.has(k)) g.set(k, []); g.get(k).push(l); }
  for (const [k, ls0] of g) {
    const ls = semDeles(E, ls0).filter((l) => !estaCongelado(E, l)).sort((a, b) => (a.data < b.data ? -1 : 1)); if (ls.length < 2 || new Set(ls.map((l) => ymDe(l.data))).size < ls.length) continue; // duas no mesmo mês: é compra, não conta fixa
    const serie = E.series.find((s) => s.id === ls.at(-1).serie_id && !s.congelada && (!s.fim || s.fim >= hoje)); const anual = serie?.freq === 'anual'; const v = ls.map((l) => Number(l._cheio ?? l.valor) || 0); const dias = (i) => Math.round((dataDe(ls[i].data) - dataDe(ls[i - 1].data)) / 864e5);
    for (let i = 1; i < ls.length; i++) {
      const d = arred(v[i] - v[i - 1]); if (d < 1 || d < v[i - 1] * 0.02 || d > v[i - 1]) continue; if (!anual && (i < 2 || !igual(v[i - 1], v[i - 2]) || dias(i) > 62 || dias(i - 1) > 62)) continue; if (v[i + 1] !== undefined && v[i + 1] < v[i] - 0.05) continue; // subiu só uma vez e voltou
      out.push({ k, nome: ls[i].descricao, de: v[i - 1], para: v[i], d, pct: (d / v[i - 1]) * 100, data: ls[i].data, ano: arred(anual ? d : d * 12), serie: i === ls.length - 1 ? serie : null, l: ls[i] });
    }
  }
  return out.filter((x) => x.data >= addDias(hoje, -365)).sort((a, b) => (a.data < b.data ? 1 : -1));
}
const semDeles = (E, ls) => { const m = Object.fromEntries((E.cartoes || []).map((c) => [c.id, c])); return soMinhas((E.cartoes || []).some((c) => c.pagador) ? ls.filter((l) => !ehDeles(m, l)) : ls); };
function calcular(E, hoje = hojeISO()) {
  const contas = E.contas.filter((c) => c.ativo !== false);
  const principal = (contas.find((c) => c.principal) || contas[0] || {}).id || null;
  const cartoes = Object.fromEntries(E.cartoes.map((c) => [c.id, c]));
  const semIda = new Set(E.config.sem_guardar ? E.lancamentos.filter((l) => l.espelho && ehAGuardar(E, l)).map((l) => l.id) : []); // sem os valores a guardar, a volta deles também não conta
  const lancs0 = E.lancamentos.filter((l) => !l.cancelado && !estaCongelado(E, l)); // congelado: fica na lista, mas não conta em nada
  const previstos = previsoes(E, lancs0, hoje, principal, cartoes);
  const lancs = [...lancs0, ...previstos];

  // faturas
  const fat = new Map();
  const chave = (c, r) => `${c}|${r}`;
  const pegar = (c, r) => { const k = chave(c, r); if (!fat.has(k)) fat.set(k, { cartao_id: c, ref: r, total: 0, pago: 0, programado: 0, compras: [], pagamentos: [] }); return fat.get(k); };
  for (const l of lancs) {
    if (l.tipo === 'cartao' && cartoes[l.cartao_id]) {
      l._ref = l.fatura || refDaCompra(cartoes[l.cartao_id], l.data);
      const f = pegar(l.cartao_id, l._ref); f.total += Number(l.valor) || 0; f.compras.push(l);
    } else if (l.tipo === 'fatura' && l.cartao_id && cartoes[l.cartao_id]) {
      const r = l.fatura || ymDe(l.data);
      const f = pegar(l.cartao_id, r); f.pagamentos.push(l);
      if (l.pago) f.pago += Number(l.valor) || 0; else f.programado += Number(l.valor) || 0;
    }
  }
  const faturas = [];
  const virtuais = [];
  for (const f of [...fat.values()].sort((a, b) => (a.ref + a.cartao_id).localeCompare(b.ref + b.cartao_id))) {
    const c = cartoes[f.cartao_id];
    const ds = datasDaFatura(c, f.ref);
    f.total = arred(f.total); f.pago = arred(f.pago); f.programado = arred(f.programado);
    f.aberto = arred(f.total - f.pago - f.programado);
    f.devedor = arred(f.total - f.pago);
    // repetição no cartão (assinatura etc.) é previsão assertiva até você confirmar que caiu na fatura; fechou a fatura, conta como lançada
    const aberta = hoje < ds.fechamento;
    for (const l of f.compras) l._aConfirmar = !!(aberta && !l.prevista && !l.virtual && l.serie_id && !l.confirmado);
    f.aConfirmar = arred(f.compras.filter((l) => l._aConfirmar).reduce((a, l) => a + (Number(l.valor) || 0), 0));
    f.previsto = arred(f.compras.filter((l) => l.prevista || l._aConfirmar).reduce((a, l) => a + (Number(l.valor) || 0), 0)); // previsões (média) + repetições ainda não confirmadas
    f.real = arred(f.total - f.previsto);
    Object.assign(f, ds);
    f.deles = faturaDeles(c, f.ref);
    f.situacao = hoje < ds.fechamento ? 'aberta' : f.devedor <= 0.004 ? 'paga' : hoje > ds.vencimento ? 'vencida' : 'fechada';
    faturas.push(f);
    if (f.aberto > 0.004) {
      virtuais.push({ id: `VF-${f.cartao_id}-${f.ref}`, tipo: 'fatura', valor: f.aberto, descricao: `Fatura ${c.nome} ${mesCurto(f.ref)}`,
        data: ds.vencimento, pago: false, conta_id: c.conta_id || principal, cartao_id: c.id, fatura: f.ref, virtual: true, categoria: 'Cartão de crédito', previsto: Math.min(f.previsto, f.aberto) });
    }
  }

  // movimentos: alvo c:<conta> | p:<porquinho>
  const todos = [...lancs, ...virtuais];
  const movs = [];
  const ajustes = [];
  const deles = [];
  for (const l of todos) {
    const v = Number(l.valor) || 0;
    const pago = l.prevista ? false : l.tipo === 'cartao' ? l.data <= hoje : !!l.pago;
    l._pago = pago;
    l._atrasado = !pago && !l.prevista && l.tipo !== 'cartao' && l.data < hoje;
    // dia em que conta no fluxo: pago → data do pagamento (se informada); atrasado → hoje
    l._dia = l._atrasado ? hoje : (pago && l.pago_em && l.tipo !== 'cartao' ? l.pago_em : l.data);
    const m = (alvo, efeito) => { if (alvo && Math.abs(efeito) > 1e-9) movs.push({ data: l._dia, alvo, efeito, l, real: pago }); };
    const conta = l.conta_id || principal;
    l._deles = ehDeles(cartoes, l); l._meu = undefined;
    if (l._deles) { if (l.tipo !== 'cartao') { if (pago) deles.push({ l, dia: l._dia, conta, cid: l.pagador || l.cartao_id, v: l.tipo === 'entrada' ? v : -v }); else movs.push({ data: l._dia, alvo: 'c:' + conta, efeito: 0, l, real: false }); } continue; }
    switch (l.tipo) {
      case 'entrada': m('c:' + conta, v); break;
      case 'saida': case 'diario': m('c:' + conta, -v); break;
      case 'fatura': m('c:' + conta, -v); break;
      case 'economia': if (E.config.sem_guardar && ehAGuardar(E, l)) break; if (l.conta_id !== '') m('c:' + conta, -v); m('p:' + l.porquinho_id, v); break;
      case 'resgate': if (l.espelho_de && semIda.has(l.espelho_de)) break; m('p:' + l.porquinho_id, -v); m('c:' + conta, v); break;
      case 'rendimento': if (l.porquinho_id) m('p:' + l.porquinho_id, v); else m('c:' + conta, v); break;
      case 'transferencia': m('c:' + conta, -v); m('c:' + l.conta_destino_id, v); break;
      case 'ajuste': ajustes.push(l); break;
      default: break;
    }
  }
  // Colchão: o que a outra pessoa depositou e ainda não foi usado. Só o que faltar nele na hora de pagar sai do saldo do dono, e o depósito seguinte repõe.
  const colchao = {}; const guardados = [];
  for (const x of deles.sort((a, b) => a.dia.localeCompare(b.dia) || b.v - a.v)) {
    const antes = colchao[x.cid] || 0; const depois = arred(antes + x.v); colchao[x.cid] = depois; const meu = arred(Math.min(0, depois) - Math.min(0, antes)); x.l._meu = meu;
    movs.push({ data: x.dia, alvo: 'c:' + x.conta, efeito: meu, l: x.l, real: true }); guardados.push({ data: x.dia, alvo: 'c:' + x.conta, v: arred(x.v - meu), l: x.l });
  }
  const contaInfo = Object.fromEntries(E.contas.map((c) => [c.id, c]));
  const diaLocal = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  // lançado no próprio dia (não retroativo) e depois do ajuste: soma por cima do saldo informado
  const depoisDoAjuste = (l, corte) => !!(l.criado && l.criado > corte && diaLocal(l.criado) === l.data);
  // corte: no dia do ajuste, o que foi lançado naquele dia depois dele soma por cima; o resto (inclusive retroativo) já está no saldo informado
  const saldoAlvo = (alvo, ate, soReal, corte) => {
    let s = 0; let di = '0000';
    if (alvo.startsWith('c:')) { const c = contaInfo[alvo.slice(2)]; if (c) { s = Number(c.saldo_inicial) || 0; di = c.data_inicial || '0000'; } }
    for (const x of movs) {
      if (x.alvo !== alvo || x.data > ate || x.data < di || (soReal && !x.real)) continue;
      if (corte && x.data === ate && depoisDoAjuste(x.l, corte)) continue;
      s += x.efeito;
    }
    return s;
  };
  /** Dinheiro da outra pessoa que está nesta conta: aparece no banco, mas não no saldo do app. */
  const guardadoAlvo = (alvo, ate = hoje, corte) => { const di = contaInfo[alvo.slice(2)]?.data_inicial || '0000'; return arred(guardados.reduce((a, x) => a + (x.alvo === alvo && x.data <= ate && x.data >= di && !(corte && x.data === ate && depoisDoAjuste(x.l, corte)) ? x.v : 0), 0)); };
  // ajuste = saldo ABSOLUTO no fim do dia, o que aparece no banco (com o colchão dentro)
  for (const l of ajustes.sort((a, b) => (a._dia + (a.upd || '')).localeCompare(b._dia + (b.upd || '')))) {
    const alvo = l.porquinho_id ? 'p:' + l.porquinho_id : 'c:' + (l.conta_id || principal);
    const antes = saldoAlvo(alvo, l._dia, !!l._pago, l.criado || null);
    l._efeito = arred((Number(l.valor) || 0) - guardadoAlvo(alvo, l._dia, l.criado || null) - antes);
    movs.push({ data: l._dia, alvo, efeito: l._efeito, l, real: l._pago });
  }
  movs.sort((a, b) => a.data.localeCompare(b.data));

  /** Situação do colchão de um cartão: guardado, a próxima fatura a pagar e quanto falta depositar. */
  const situacaoColchao = (cid) => { const c = cartoes[cid]; if (!c?.pagador) return null; const tem = arred(colchao[cid] || 0); const f = faturas.find((y) => y.cartao_id === cid && y.deles && y.real - y.pago > 0.004); return { nome: c.pagador, guardado: Math.max(0, tem), cobriu: Math.max(0, -tem), f, falta: f || tem < 0 ? Math.max(0, arred((f ? f.real - f.pago : 0) - tem)) : 0 }; };
  return { E, hoje, principal, contas, cartoes, faturas, virtuais, todos, movs, saldoAlvo, situacaoColchao, guardadoConta: (id, ate = hoje) => guardadoAlvo('c:' + id, ate),
    saldoConta: (id, ate = hoje, soReal = false) => arred(saldoAlvo('c:' + id, ate, soReal)),
    // porquinho: por padrão só o que foi de fato guardado ou resgatado (pago); atrasado e a pagar ficam de fora
    saldoPorquinho: (id, ate = hoje, soReal = true) => arred(saldoAlvo('p:' + id, ate, soReal)) };
}

/**
 * Previsões que entram na projeção (marcadas como "prevista", nunca gravadas):
 *  - mês com orçamento: o que falta gastar em cada categoria (orçado − lançado), em parcelas semanais na conta principal;
 *  - dias em que se gasta mais todo mês (curvaMes): a previsão desse gasto cai no próprio dia, e o resto vai por semana;
 *  - mês sem orçamento: diários pela média diária dos últimos 90 dias e, por cartão, as compras variáveis
 *    (sem parcelas nem repetições) pela média mensal dos últimos 90 dias — descontando o que já foi lançado no mês.
 */
/**
 * Quanto se costuma gastar (base das previsões): média aparada da janela recente, sem repetições, parcelas,
 * gastos marcados como pontuais e categorias deixadas de fora. Um valor fixo por mês, se definido, substitui a média.
 */
/**
 * Dias do mês em que se gasta mais, sempre: o dia (com a véspera e o seguinte) precisa pesar em todos os meses da janela, pelo menos 2, e valer 10% do gasto do mês.
 * Esses gastos saem do corte das compras fora da curva: repetir todo mês é hábito, não exceção. Devolve {media: por dia, com os dias mais caros dentro, picos: [{dia, v: a mais que um dia comum}]}.
 */
function curvaMes(ls, iniJ, hoje, janela, somaAparada, comDias) {
  const val = (xs) => xs.map((l) => Number(l.valor) || 0); const simples = { media: somaAparada(val(ls)) / janela, picos: [] }; if (!comDias || janela < 45 || ls.length < 3) return simples;
  const S = new Map(); for (const l of ls) S.set(l.data, (S.get(l.data) || 0) + (Number(l.valor) || 0)); const total = (ls.reduce((a, l) => a + (Number(l.valor) || 0), 0) / janela) * 30.4; const med = (xs) => { const v = [...xs].sort((a, b) => a - b); const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
  const centros = (dia) => { const out = []; for (let ym = ymDe(iniJ); ym <= ymDe(hoje); ym = somaMes(ym, 1)) { const d = diaNoMes(ym, dia); if (addDias(d, -1) > iniJ && addDias(d, 1) <= hoje) out.push(d); } return out; };
  const tirados = new Set(); const picos = []; const base = (fora) => { const r = ls.filter((l) => !fora.has(l.data)); return somaAparada(val(r)) / Math.max(1, janela - fora.size); };
  for (let i = 0; i < 3; i++) {
    let melhor = null;
    for (let dia = 1; dia <= 31; dia++) {
      const cs = centros(dia); if (cs.length < 2) continue; const js = cs.map((d) => [addDias(d, -1), d, addDias(d, 1)]); if (js.flat().some((d) => tirados.has(d))) continue; const somas = js.map((j) => j.reduce((a, d) => a + (S.get(d) || 0), 0)); if (somas.some((x) => x < total * 0.06)) continue;
      const b = base(new Set([...tirados, ...js.flat()])); if (somas.some((x) => x < b * 3 * (cs.length > 2 ? 2 : 2.5))) continue; const v = med(somas) - b * 3; if (v < Math.max(30, total * 0.1)) continue; const nota = v + med(cs.map((d) => S.get(d) || 0)) / 2; if (!melhor || nota > melhor.nota) melhor = { dia, v: arred(v), nota, js };
    }
    if (!melhor) break; picos.push({ dia: melhor.dia, v: melhor.v }); for (const d of melhor.js.flat()) tirados.add(d);
  }
  return picos.length ? { media: base(tirados) + picos.reduce((a, p) => a + p.v, 0) / 30.4, picos: picos.sort((a, b) => a.dia - b.dia) } : simples;
}
const diaNoMes = (ym, dia) => `${ym}-${pad2(Math.min(dia, +fimDoMes(ym).slice(8)))}`;
function mediasPrevisao(E, lancs, hoje, semCats = []) {
  lancs = semDeles(E, lancs);
  const cfg = E.config || {}; const fixo = cfg.previsao_fixo || {}; const excl = [...(cfg.previsao_excluir || []), ...semCats]; const exclD = cfg.previsao_excluir_desc || [];
  const datas = lancs.filter((l) => !l.virtual).map((l) => l.data).filter(Boolean).sort();
  const primeira = datas[0] || hoje;
  const janela = Math.max(14, Math.min(90, Math.round((dataDe(hoje) - dataDe(primeira)) / 864e5)));
  const iniJ = addDias(hoje, -janela);
  // gastos que já são repetições (lançados avulsos antes de a repetição existir) não entram na média, senão contam duas vezes
  const fixas = (E.series || []).filter((x) => !x.congelada && ['cartao', 'diario', 'saida'].includes(x.tipo)).map((x) => ({ d: norm(x.descricao), v: Number(x.valor) || 0 })).filter((x) => x.d.length >= 3);
  const ehFixa = (l) => { const d = norm(l.descricao); const v = Number(l.valor) || 0; return fixas.some((x) => (d.startsWith(x.d.slice(0, 10)) || x.d.startsWith(d.slice(0, 10))) && Math.abs(v - x.v) <= Math.max(5, x.v * 0.25)); };
  const variavel = (l) => !l.virtual && !l.serie_id && !l.parcela && !l.grupo && !l.pontual && l.categoria !== 'Ajuste de fatura' && !excl.includes(l.categoria || 'Sem categoria') && !exclD.includes(norm(l.descricao)) && !ehFixa(l);
  const naJanela = (l) => variavel(l) && l.data > iniJ && l.data <= hoje;
  // sem as compras fora da curva (as 10% maiores), para uma compra grande isolada não inflar a previsão
  const somaAparada = (vals) => { const v = vals.sort((a, b) => a - b); const corte = Math.floor(v.length * 0.9); return v.slice(0, Math.max(corte, v.length > 3 ? corte : v.length)).reduce((a, x) => a + x, 0); };
  const curva = (ls) => curvaMes(ls, iniJ, hoje, janela, somaAparada, cfg.previsao_dias !== false);
  const cD = curva(lancs.filter((l) => l.tipo === 'diario' && naJanela(l))); const calcD = cD.media; const picos = { diario: cD.picos };
  const calcC = {};
  for (const c of E.cartoes || []) { const x = curva(lancs.filter((l) => l.tipo === 'cartao' && l.cartao_id === c.id && naJanela(l))); calcC[c.id] = x.media; picos[c.id] = x.picos; }
  const porDia = (mensal) => (mensal * 12) / 365;
  const diaria = Number(fixo.diario) > 0 ? porDia(Number(fixo.diario)) : calcD;
  const porCartao = {};
  for (const c of E.cartoes || []) porCartao[c.id] = Number(fixo[c.id]) > 0 ? porDia(Number(fixo[c.id])) : calcC[c.id] || 0;
  const mensal = (d) => arred((d * 365) / 12);
  return { janela, iniJ, variavel, naJanela, calcD, calcC, picos, diaria, porCartao, fixo, excl, exclD, mensal };
}
function previsoes(E, lancs, hoje, principal, cartoes) {
  const cfg = E.config || {};
  if (!principal) return [];
  lancs = semDeles(E, lancs);
  const out = [];
  const meses = Math.max(3, Math.min(36, Number(cfg.horizonte_meses) || 12));
  const M = mediasPrevisao(E, lancs, hoje);
  const variavel = M.variavel; const mediaDiaria = M.diaria;
  const mediaCartao = Object.fromEntries(Object.entries(M.porCartao).filter(([, v]) => v > 0));
  // mês com limite: as categorias limitadas usam o que falta gastar; as outras continuam na média, calculada sem elas
  const guarda = new Map();
  const mediasSem = (cats) => {
    const k = [...cats].sort().join('|'); if (guarda.has(k)) return guarda.get(k); const S = mediasPrevisao(E, lancs, hoje, cats);
    const parte = (fixado, calc, calcSem, cheio) => (Number(fixado) > 0 ? cheio * (calc > 0 ? Math.min(1, calcSem / calc) : 1) : calcSem); // valor fixado à mão: tira a fatia dessas categorias
    const x = { variavel: S.variavel, picos: S.picos, calc: { diario: S.calcD, ...S.calcC }, diaria: parte(M.fixo.diario, M.calcD, S.calcD, M.diaria), cartao: Object.fromEntries(Object.keys(M.porCartao).map((id) => [id, parte(M.fixo[id], M.calcC[id], S.calcC[id], M.porCartao[id])]).filter(([, v]) => v > 0)) }; guarda.set(k, x); return x;
  };
  /** Como a categoria costuma ser paga (o cartão ou a conta de maior valor na janela): decide em que dia o previsto pesa no saldo. */
  const jeito = (cat) => { const m = new Map(); for (const l of lancs) if (['cartao', 'diario', 'saida'].includes(l.tipo) && (l.categoria || 'Sem categoria') === cat && l.data > M.iniJ && l.data <= hoje) { const k = l.tipo === 'cartao' && cartoes[l.cartao_id] && cartoes[l.cartao_id].ativo !== false ? l.cartao_id : ''; m.set(k, (m.get(k) || 0) + (Number(l.valor) || 0)); } const k = [...m].sort((a, b) => b[1] - a[1])[0]?.[0]; return k ? { tipo: 'cartao', cartao_id: k } : { tipo: 'diario', conta_id: principal }; };
  const semanal = (de, ate, total, base) => { // divide em parcelas semanais entre de e ate
    const ds = []; for (let d = de; d <= ate; d = addDias(d, 7)) ds.push(d);
    if (!ds.length || total <= 0.5) return;
    const parte = Math.round((total / ds.length) * 100) / 100;
    ds.forEach((d, i) => out.push({ ...base, id: `${base.id}-${d}`, data: d, valor: i === ds.length - 1 ? arred(total - parte * (ds.length - 1)) : parte, pago: false, virtual: true, prevista: true }));
  };
  /** O previsto de um tipo no resto do mês: os dias em que se gasta mais, cada um no seu dia, e o restante por semana. O que já foi lançado perto do dia desconta dele primeiro. */
  const preve = (ym, de, fim, diasRest, porDia, calc, picos, ls, base) => {
    const f = calc > 0 ? porDia / calc : 1; const comum = porDia - picos.reduce((a, p) => a + p.v, 0) * f / 30.4; let ja = ls.filter((l) => l.data >= de).reduce((a, l) => a + (Number(l.valor) || 0), 0);
    for (const p of picos) { const d = diaNoMes(ym, p.dia); if (d < de) continue; const perto = ls.filter((l) => l.data >= addDias(d, -2) && l.data <= addDias(d, 2)); const v = p.v * f; const feito = Math.min(v, perto.reduce((a, l) => a + (Number(l.valor) || 0), 0)); ja -= Math.min(feito, perto.filter((l) => l.data >= de).reduce((a, l) => a + (Number(l.valor) || 0), 0));
      if (v - feito > 0.5) out.push({ ...base, id: `${base.id}-P${p.dia}`, descricao: `${base.tipo === 'cartao' ? base.descricao : 'Diários previstos'} · costume do dia ${p.dia}`, data: d, valor: arred(v - feito), pago: false, virtual: true, prevista: true }); }
    semanal(de, fim, comum * diasRest - Math.max(0, ja), base);
  };
  const orcPorMes = {};
  for (const o of E.orcamento || []) (orcPorMes[o.mes] = orcPorMes[o.mes] || []).push(o);
  const ymH = ymDe(hoje);
  for (let i = 0; i <= meses; i++) {
    const ym = somaMes(ymH, i); const fim = fimDoMes(ym);
    const de = i === 0 ? addDias(hoje, 1) : `${ym}-01`;
    if (de > fim) continue;
    const diasRest = Math.round((dataDe(fim) - dataDe(de)) / 864e5) + 1;
    const doMes = lancs.filter((l) => ymDe(l.data) === ym);
    const orc = orcPorMes[ym];
    if (orc && orc.length && cfg.orcamento_na_projecao !== false) {
      for (const o of orc) {
        const lancado = doMes.filter((l) => ['saida', 'diario', 'cartao'].includes(l.tipo) && (l.categoria || 'Sem categoria') === o.categoria).reduce((a, l) => a + (Number(l.valor) || 0), 0);
        semanal(de, fim, (Number(o.valor) || 0) - lancado, { id: `PV-ORC-${ym}-${norm(o.categoria).replace(/ /g, '-')}`, ...jeito(o.categoria), descricao: `Orçamento a gastar · ${o.categoria}`, categoria: o.categoria, origem: 'orcamento' });
      }
    }
    const P = orc && orc.length && cfg.orcamento_na_projecao !== false ? mediasSem(orc.map((o) => o.categoria)) : { variavel, diaria: mediaDiaria, cartao: mediaCartao, picos: M.picos, calc: { diario: M.calcD, ...M.calcC } };
    if (cfg.previsao_diario !== 'nenhuma' && P.diaria > 0) {
      preve(ym, de, fim, diasRest, P.diaria, P.calc.diario, P.picos.diario, doMes.filter((l) => l.tipo === 'diario' && P.variavel(l)), { id: `PV-DIA-${ym}`, tipo: 'diario', descricao: 'Diários previstos (média)', conta_id: principal, categoria: 'Previsão', origem: 'previsao' });
    }
    if (cfg.previsao_cartao !== false) {
      for (const [cid, md] of Object.entries(P.cartao)) {
        const c = cartoes[cid]; if (!c || c.ativo === false || c.pagador) continue;
        preve(ym, de, fim, diasRest, md, P.calc[cid], P.picos[cid] || [], doMes.filter((l) => l.tipo === 'cartao' && l.cartao_id === cid && P.variavel(l)), { id: `PV-CAR-${cid}-${ym}`, tipo: 'cartao', descricao: `Compras previstas · ${c.nome}`, cartao_id: cid, categoria: 'Previsão', origem: 'previsao' });
      }
    }
  }
  return out;
}

/** Saldo diário somado das contas escolhidas (todas por padrão), de ini a fim. */
/** Limite da conta (cheque especial) somado nas contas escolhidas: o saldo pode ficar negativo até ele. */
function limiteContas(E, ids) {
  const sel = ids && ids.length ? new Set(ids) : null;
  return arred(E.contas.filter((c) => c.ativo !== false && (!sel || sel.has(c.id))).reduce((a, c) => a + Math.max(0, Number(c.limite) || 0), 0));
}
/** Quanto do limite está sendo usado: soma, conta a conta, do que está abaixo de zero (até o limite de cada uma). */
function usoLimite(C, ate, soReal, ids) {
  const sel = ids && ids.length ? new Set(ids) : null; let uso = 0; let lim = 0;
  for (const c of C.E.contas) { const L = Math.max(0, Number(c.limite) || 0); if (!L || c.ativo === false || (sel && !sel.has(c.id))) continue; lim += L; const s = C.saldoConta(c.id, ate, soReal); if (s < 0) uso += Math.min(L, -s); }
  return { uso: arred(uso), limite: arred(lim), resta: arred(lim - uso) };
}
function saldoDiario(C, ini, fim, idsContas) {
  const sel = new Set(idsContas && idsContas.length ? idsContas : C.contas.map((c) => c.id));
  const alvos = new Set([...sel].map((id) => 'c:' + id));
  const info = Object.fromEntries(C.E.contas.map((c) => [c.id, c]));
  // saldo no fim do dia anterior a ini
  let s = 0;
  for (const id of sel) if (!(info[id]?.data_inicial >= ini)) s += C.saldoAlvo('c:' + id, addDias(ini, -1), false); // conta aberta dentro do período: o saldo inicial entra no dia dela, abaixo
  const porDia = new Map();
  for (const x of C.movs) {
    if (!alvos.has(x.alvo) || x.data < ini || x.data > fim) continue;
    const di = info[x.alvo.slice(2)]?.data_inicial || '0000';
    if (x.data < di) continue;
    if (!porDia.has(x.data)) porDia.set(x.data, { ent: 0, sai: 0, itens: [] });
    const d = porDia.get(x.data);
    if (x.efeito >= 0) d.ent += x.efeito; else d.sai += x.efeito;
    d.itens.push(x);
  }
  // saldo inicial lançado no próprio período
  for (const id of sel) { const c = info[id]; if (c && c.data_inicial && c.data_inicial >= ini && c.data_inicial <= fim) {
    const d = porDia.get(c.data_inicial) || { ent: 0, sai: 0, itens: [] }; porDia.set(c.data_inicial, d);
    d.abertura = (d.abertura || 0) + (Number(c.saldo_inicial) || 0);
  } }
  const out = [];
  for (let d = ini; d <= fim; d = addDias(d, 1)) {
    const x = porDia.get(d) || { ent: 0, sai: 0, itens: [] };
    const inicial = s;
    s += x.ent + x.sai + (x.abertura || 0);
    out.push({ data: d, inicial: arred(inicial), ent: arred(x.ent), sai: arred(x.sai), saldo: arred(s), itens: x.itens });
  }
  return out;
}

// ------------------------------------------------------------------ agendado nos porquinhos
/** Valor a guardar: economia lançada e ainda não feita. A devolução de um socorro não conta: ela é parte do socorro. */
const ehAGuardar = (E, l) => l.tipo === 'economia' && !l.pago && !l.cancelado && !l.auto && !l.espelho_de && !(l.tags || []).includes('socorro') && !estaCongelado(E, l);
/** Há algo a guardar nos próximos 12 meses? pid: só neste porquinho. */
const temAGuardar = (E, hoje, pid) => { const ate = addMeses(hoje, 12); return E.lancamentos.some((l) => (!pid || l.porquinho_id === pid) && l.data <= ate && ehAGuardar(E, l)); };
/** O mesmo estado visto de outro jeito: sem as estimativas e/ou sem os valores a guardar. É a linha de visão, igual no Finanças e no Notas. */
function comVisao(E, { soReal, semGuardar } = {}) { return !soReal && !semGuardar ? E : { ...E, config: { ...E.config, ...(soReal ? { previsao_diario: 'nenhuma', previsao_cartao: false, orcamento_na_projecao: false } : {}), ...(semGuardar ? { sem_guardar: true } : {}) } }; }
/** O que continua faltando depois do plano automático: {data, pior} ou null. C já com o plano somado. */
function faltaDoSocorro(C, meses = 3) { const cfg = C.E.config.socorro || {}; const folga = (Number(cfg.folga) || 0) - limiteContas(C.E); const ds = saldoDiario(C, C.hoje, addMeses(C.hoje, meses)).filter((d) => d.saldo < folga - 0.005); return ds.length ? { data: ds[0].data, pior: ds.reduce((m, d) => (d.saldo < m.saldo ? d : m)), falta: arred(folga - Math.min(...ds.map((d) => d.saldo))) } : null; }
/** O que está lançado com data para entrar ou sair dos porquinhos, por mês: [{ym, v, ls: [{l, v}]}]. O atrasado conta hoje, como no saldo previsto. Fora: congelado, estimativa e o plano de socorro. */
function agendadoPorquinhos(C, ids, meses = 12) {
  const alvos = new Set(ids.map((id) => 'p:' + id)); const ate = fimDoMes(somaMes(ymDe(C.hoje), meses)); const m = new Map();
  for (const x of C.movs) { if (!alvos.has(x.alvo) || x.real || x.data < C.hoje || x.data > ate || x.l.prevista || x.l.auto) continue; const ym = ymDe(x.data); if (!m.has(ym)) m.set(ym, { ym, v: 0, ls: [] }); const g = m.get(ym); g.v += x.efeito; g.ls.push({ l: x.l, v: x.efeito }); }
  return [...m.values()].map((g) => ({ ...g, v: arred(g.v), ls: g.ls.sort((a, b) => a.l.data.localeCompare(b.l.data)) })).filter((g) => g.ls.some((x) => Math.abs(x.v) > 0.004)).sort((a, b) => a.ym.localeCompare(b.ym));
}

// ------------------------------------------------------------------ totais do mês
function lancsDoMes(C, ym) { return soMinhas(C.todos.filter((l) => !l.virtual && !l._deles && ymDe(l.data) === ym)); }
function totaisMes(C, ym) {
  const L = lancsDoMes(C, ym);
  const soma = (t) => arred(L.filter((l) => l.tipo === t).reduce((a, l) => a + (Number(l.valor) || 0), 0));
  const t = { entradas: soma('entrada'), saidas: soma('saida'), diarios: soma('diario'), economias: arred(soma('economia') - soma('resgate')),
    aplicado: soma('economia'), resgatado: soma('resgate'), cartao: soma('cartao'), rendimentos: soma('rendimento'), faturas: soma('fatura') };
  // previsões do motor para o mês (diários pela média, compras variáveis no cartão, orçamento a gastar)
  const hoje = C.hoje;
  const P = C.todos.filter((l) => l.prevista && ymDe(l.data) === ym);
  const somaP = (f) => arred(P.filter(f).reduce((a, l) => a + (Number(l.valor) || 0), 0));
  t.prevDiario = somaP((l) => l.origem === 'previsao' && l.tipo === 'diario');
  t.prevCartao = somaP((l) => l.origem === 'previsao' && l.tipo === 'cartao');
  t.prevOrcamento = somaP((l) => l.origem === 'orcamento');
  t.previsao = arred(t.prevDiario + t.prevCartao + t.prevOrcamento);
  const fimM = fimDoMes(ym); const deM = ym === ymDe(hoje) ? addDias(hoje, 1) : `${ym}-01`;
  t.diasRestantes = ym < ymDe(hoje) ? 0 : Math.max(0, Math.round((dataDe(fimM) - dataDe(deM)) / 864e5) + 1);
  t.mediaDiaria = arred(mediasPrevisao(C.E, C.E.lancamentos.filter((l) => !l.cancelado && !estaCongelado(C.E, l)), hoje).diaria);
  t.custoVida = arred(t.saidas + t.diarios + t.cartao + t.previsao);
  t.performance = arred(t.entradas - t.saidas - t.diarios - t.economias - t.cartao - t.previsao);
  // economizado: só o que já foi guardado sobre o que já entrou; o resto é plano
  const feito = (tp) => L.filter((l) => l.tipo === tp && l._pago).reduce((a, l) => a + (Number(l.valor) || 0), 0);
  t.guardado = arred(feito('economia') - feito('resgate')); t.aGuardar = arred(t.aplicado - feito('economia')); t.recebido = arred(feito('entrada'));
  t.economizado = t.recebido > 0 ? t.guardado / t.recebido : 0;
  const passados = ym === ymDe(hoje) ? +hoje.slice(8, 10) : ym < ymDe(hoje) ? +fimDoMes(ym).slice(8, 10) : 0;
  t.diasPassados = passados;
  t.diarioMedio = passados ? arred(L.filter((l) => l.tipo === 'diario' && l.data <= hoje).reduce((a, l) => a + (Number(l.valor) || 0), 0) / passados) : 0;
  return t;
}
function porCategoria(C, ym, tipos = ['saida', 'diario', 'cartao']) {
  const m = new Map();
  for (const l of lancsDoMes(C, ym)) {
    if (!tipos.includes(l.tipo)) continue;
    const k = l.categoria || 'Sem categoria';
    m.set(k, arred((m.get(k) || 0) + (Number(l.valor) || 0)));
  }
  return [...m.entries()].map(([categoria, valor]) => ({ categoria, valor })).sort((a, b) => b.valor - a.valor);
}

/**
 * Reserva de emergência. s = E.config.reserva: {meses, fora, v, pqs, porMes}. O custo é a média dos últimos meses inteiros (até 3); o mês em que o registro começou depois do dia 5 não conta.
 * Sem pqs escolhidos, valem os porquinhos com "reserva" ou "emergência" no nome. Devolve {cats: [{c, med, v, on}], custo, meses, alvo, pqs, tem, falta, pct, cobre, costuma, porMes, n, fim: 'aaaa-mm'}.
 */
function contaReserva(C, s = {}) {
  const h = ymDe(C.hoje); const ds = C.todos.filter((l) => !l.virtual && ['saida', 'diario', 'cartao'].includes(l.tipo)).map((l) => l.data).sort(); const de = ds[0] ? (+ds[0].slice(8) > 5 ? somaMes(ymDe(ds[0]), 1) : ymDe(ds[0])) : h;
  const ms = [1, 2, 3].map((i) => somaMes(h, -i)).filter((m) => m >= de); const m = new Map(); for (const ym of ms) for (const x of porCategoria(C, ym)) m.set(x.categoria, (m.get(x.categoria) || 0) + x.valor / ms.length);
  for (const c of Object.keys(s.v || {})) if (!m.has(c)) m.set(c, 0); // gasto incluído à mão
  const fora = new Set(s.fora || []); const cats = [...m].map(([c, x]) => { const med = arred(x); const v = s.v?.[c]; return { c, med, v: typeof v === 'number' ? v : med, on: !fora.has(c) }; }).filter((x) => x.med >= 1 || x.v >= 1).sort((a, b) => b.on - a.on || b.v - a.v);
  const ativos = C.E.porquinhos.filter((p) => !p.arquivado); const pqs = (s.pqs ? ativos.filter((p) => s.pqs.includes(p.id)) : ativos.filter((p) => /reserva|emerg/.test(norm(p.nome)))).map((p) => p.id);
  const custo = arred(cats.filter((x) => x.on).reduce((a, x) => a + x.v, 0)); const meses = s.meses || 6; const alvo = arred(custo * meses); const tem = arred(pqs.reduce((a, id) => a + C.saldoPorquinho(id, C.hoje), 0)); const falta = arred(Math.max(0, alvo - tem));
  const costuma = ms.length ? arred(Math.max(0, ms.reduce((a, ym) => a + totaisMes(C, ym).guardado, 0) / ms.length)) : 0; const porMes = s.porMes > 0 ? s.porMes : costuma; const n = porMes > 0 ? Math.ceil(falta / porMes - 1e-9) : 0;
  return { cats, custo, meses, alvo, pqs, tem, falta, pct: alvo > 0 ? Math.min(100, Math.max(0, (tem / alvo) * 100)) : 0, cobre: custo > 0 ? Math.max(0, tem / custo) : 0, costuma, porMes, n, fim: falta > 0 && n > 0 && n <= 600 ? somaMes(h, n) : null };
}

/**
 * A repetição que completa o valor por mês da reserva no porquinho id. As que já guardam nos porquinhos dela (pqs) contam: só se acerta a mensal desse porquinho ou se cria o que falta.
 * Devolve {serie: a que já existe ou null, valor, outras: soma das demais por mês, inicio, fim}. valor 0 = o que já se repete basta.
 */
function repReserva(C, id, pqs, porMes, dia, falta) {
  const porMesDe = (s) => (Number(s.valor) || 0) * ({ semanal: 52 / 12, diaria: 365 / 12, anual: 1 / 12 }[s.freq] || 1 / (s.meses || 1)); const todos = new Set([...pqs, id].filter(Boolean));
  const ss = C.E.series.filter((s) => s.tipo === 'economia' && todos.has(s.porquinho_id) && !s.congelada && !s.pausada && !(s.fim && s.fim < C.hoje)); const mensais = ss.filter((s) => s.porquinho_id === id && ['mensal', undefined].includes(s.freq) && (s.meses || 1) === 1);
  const serie = mensais.find((s) => s.reserva) || mensais.sort((a, b) => b.valor - a.valor)[0] || null; const outras = arred(ss.filter((s) => s !== serie).reduce((a, s) => a + porMesDe(s), 0)); const valor = arred(Math.max(0, porMes - outras));
  const h = ymDe(C.hoje); const ja = !serie && !!id && C.E.lancamentos.some((l) => l.tipo === 'economia' && l.porquinho_id === id && !l.cancelado && ymDe(l.data) === h); let inicio = diaNoMes(h, dia); if (ja || inicio < C.hoje) inicio = diaNoMes(somaMes(h, 1), dia);
  return { serie, valor, outras, inicio, fim: fimDoMes(somaMes(ymDe(inicio), Math.max(0, Math.ceil(falta / porMes - 1e-9) - 1))) };
}

/** Sugestão de limites para o mês depois de ym, pelo que aconteceu. Não grava nada. k: tem (já definido), sobe, mantem, baixa, novo.
 *  Passou uma vez, mantém; passou em dois meses seguidos, sobe (alt = o limite de antes, para quem preferir cortar); sobrou bastante em todos, baixa.
 *  Sem limite: só categoria com gasto que dá para decidir (repetição e parcela não contam), pela mediana, que um gasto isolado não puxa. */
function proporLimites(C, ym) {
  const E = C.E; const nx = somaMes(ym, 1); const GASTO = ['saida', 'diario', 'cartao']; const cima = (v) => { const p = v >= 1000 ? 50 : v >= 300 ? 20 : 10; return Math.max(10, Math.ceil(v / p - 0.0001) * p); };
  const doMes = (m) => { const r = new Map(); for (const l of lancsDoMes(C, m)) if (GASTO.includes(l.tipo) && !l.prevista && l.categoria) { const x = r.get(l.categoria) || { v: 0, solto: 0 }; const v = Number(l.valor) || 0; x.v = arred(x.v + v); if (!l.serie_id && !l.grupo) x.solto = arred(x.solto + v); r.set(l.categoria, x); } return r; };
  const inicio = E.lancamentos.reduce((a, l) => (GASTO.includes(l.tipo) && !l.cancelado && l.data < a ? l.data : a), '9999'); // o mês em que o registro começou, se foi depois do dia 5, está incompleto
  const ms = [0, 1, 2].map((i) => somaMes(ym, -i)).filter((m, i) => !i || m > ymDe(inicio) || (m === ymDe(inicio) && +inicio.slice(8) <= 5)); const H = ms.map(doMes); const ja = doMes(nx);
  const lim = (m, c) => Number(E.orcamento.find((o) => o.mes === m && o.categoria === c)?.valor) || 0; const meio = (xs) => { const s = [...xs].sort((a, b) => a - b); return arred(s.length === 3 ? s[1] : s.reduce((a, b) => a + b, 0) / s.length); };
  const cats = new Set([...E.orcamento.filter((o) => (o.mes === ym || o.mes === nx) && Number(o.valor) > 0).map((o) => o.categoria), ...H.flatMap((h) => [...h.keys()])]); cats.delete('Sem categoria'); cats.delete('Investimentos'); const out = [];
  for (const c of cats) {
    const g = H.map((h) => h.get(c)?.v || 0); const med = meio(g); const l0 = lim(ym, c); const l1 = lim(somaMes(ym, -1), c); const tem = lim(nx, c); const maior = Math.max(...g); const x = { c, med, g: g[0], antes: l0 };
    if (tem) Object.assign(x, { k: 'tem', v: tem });
    else if (l0) {
      if (g[0] > l0 + 0.004 && l1 && g[1] > l1 + 0.004) { const v = Math.max(cima((g[0] + g[1]) / 2), l0); Object.assign(x, { k: v > l0 ? 'sobe' : 'mantem', v, alt: v > l0 ? l0 : null, dois: true }); }
      else if (g.length > 1 && maior > 0 && maior < l0 * 0.8 && cima(maior * 1.05) < l0) Object.assign(x, { k: 'baixa', v: cima(maior * 1.05) });
      else Object.assign(x, { k: 'mantem', v: l0 });
    } else { const solto = meio(H.map((h) => h.get(c)?.solto || 0)); if (solto < 50 || solto < med * 0.4) continue; Object.assign(x, { k: 'novo', v: cima(med) }); }
    const n = ja.get(c)?.v || 0; if (!tem && n > x.v) { x.v = cima(n); x.ja = n; x.alt = null; } // o que já está lançado no mês novo não cabe num limite menor
    out.push(x);
  }
  const ord = (x) => (x.k === 'novo' ? 1 : 0); return out.sort((a, b) => ord(a) - ord(b) || b.v - a.v);
}

// ------------------------------------------------------------------ posso comprar? / livre por dia / diário em dia
/** Valor de cada parcela de um item em teste; os centavos que sobram vão na última. */
function partesSim(s) {
  const n = Math.max(2, Math.min(72, Math.round(Number(s.parcelas) || 2))); const v = arred(Number(s.valor) || 0); if (s.modo === 'parcela') return Array.from({ length: n }, () => v);
  const p = Math.floor((v / n) * 100) / 100; return Array.from({ length: n }, (_, i) => (i === n - 1 ? arred(v - p * (n - 1)) : p));
}
/**
 * Põe em E os gastos de "posso comprar?" e devolve os registros novos. A conta da janela, a prévia e o lançar usam esta mesma função.
 * Item: {id, valor, descricao, categoria, forma: 'diario' | 'saida' | 'k:<cartão>', conta_id, data, freq: 'nao' | 'parcelado' | '<freq>-<meses>', parcelas, modo: 'total' | 'parcela', ate}
 */
function porItens(E, itens, hoje, principal) {
  const out = [];
  for (const s of itens) {
    const cartao = String(s.forma).startsWith('k:'); const data = s.data || hoje; const valor = arred(Number(s.valor) || 0); const base = { tipo: cartao ? 'cartao' : s.forma, descricao: (s.descricao || '').trim() || s.categoria || 'Sem nome', categoria: s.categoria || null, subcategoria: null, tags: [], conta_id: cartao ? null : s.conta_id || principal, conta_destino_id: null, cartao_id: cartao ? s.forma.slice(2) : null, porquinho_id: null };
    const pago = (d) => (cartao ? {} : { pago: d <= hoje }); const novo = (id, v, d, x = {}) => { const l = { id, ...base, tags: [], valor: v, data: d, fatura: null, obs: null, ...pago(d), ...x }; E.lancamentos.push(l); out.push(l); };
    if (s.freq === 'parcelado') { const vs = partesSim(s); vs.forEach((v, i) => novo(i ? `${s.id}p${i}` : s.id, v, addMeses(data, i), { grupo: `G${s.id}`, parcela: `${i + 1}/${vs.length}` })); } else if (!s.freq || s.freq === 'nao') novo(s.id, valor, data);
    else {
      const [freq, m] = s.freq.split('-'); const sr = { id: `S${s.id}`, v: 0, ...base, valor, freq, meses: Number(m) || 1, dia: +data.slice(8), dia_util: false, inicio: data, fim: s.ate || null, gerado_ate: null }; const so = { config: E.config, lancamentos: [], series: [sr], excluidos: {} }; materializar(so, hoje);
      E.series.push(sr); out.push(sr); for (const l of so.lancamentos) { Object.assign(l, pago(l.data)); E.lancamentos.push(l); out.push(l); }
    }
  }
  return out;
}
/** Compara o horizonte antes e depois dos gastos em teste (itens no formato de porItens). */
function simular(C, itens) {
  const E = C.E; const hoje = C.hoje; const E2 = { ...E, lancamentos: [...E.lancamentos], series: [...E.series] }; const extra = porItens(E2, itens, hoje, C.principal).filter((x) => x.data); const C2 = calcular(E2, hoje);
  const total = arred(extra.reduce((a, l) => a + l.valor, 0)); const umAno = addMeses(hoje, 12); const ano = arred(extra.filter((l) => l.data < umAno).reduce((a, l) => a + l.valor, 0)); const so = itens.length === 1 && extra.length === 1 && !extra[0].cartao_id ? extra[0] : null;
  const meses = Math.max(3, Math.min(24, Number(E.config.horizonte_meses) || 12));
  const fim = addMeses(hoje, meses);
  const colchao = Number(E.config.respiro?.colchao) || 0;
  const limite = limiteContas(E);
  const ver = (X) => {
    const d = saldoDiario(X, hoje, fim); let menor = d[0] || { saldo: 0, data: hoje }; let neg = null; let abaixo = null; let estoura = null;
    for (const x of d) { if (x.saldo < menor.saldo) menor = x; if (!neg && x.saldo < -0.004) neg = x; if (!abaixo && x.saldo < colchao - 0.004) abaixo = x; if (!estoura && x.saldo < -limite - 0.004) estoura = x; }
    return { menor, neg, abaixo, estoura, respiro: respiro(X).valor, serie: d };
  };
  const antes = ver(C); const depois = ver(C2);
  let nivel;
  if (depois.menor.saldo >= colchao - 0.004) nivel = 'cabe';
  else if (depois.menor.saldo >= -0.004) nivel = 'aperta';
  else if (depois.menor.saldo >= -limite - 0.004) nivel = 'limite';
  else nivel = antes.menor.saldo < -limite - 0.004 ? 'ja-negativo' : 'nao';
  // à vista e de uma vez: a partir de quando cabe sem ficar abaixo do colchão (procura nos próximos 6 meses)
  let quando = null;
  if (nivel !== 'cabe' && so) {
    const S = antes.serie; const limite = addMeses(hoje, 6);
    const minDaqui = new Array(S.length); let m = Infinity;
    for (let i = S.length - 1; i >= 0; i--) { m = Math.min(m, S[i].saldo); minDaqui[i] = m; }
    for (let i = 0; i < S.length && S[i].data <= limite; i++) if (minDaqui[i] - so.valor >= colchao - 0.004) { quando = S[i].data; break; }
  }
  return { total, ano, colchao, limite, meses, antes, depois, nivel, quando, impacto: arred(depois.menor.saldo - antes.menor.saldo) };
}
/** Quanto dá para gastar por dia em diários até o fim do mês sem o saldo ficar abaixo do colchão na janela do respiro. */
function livrePorDia(C, sel) {
  const hoje = C.hoje; const t = totaisMes(C, ymDe(hoje));
  const meses = Math.max(1, Math.min(12, Number(C.E.config.respiro?.meses) || 3));
  const colchao = Number(C.E.config.respiro?.colchao) || 0;
  const d = saldoDiario(C, hoje, addMeses(hoje, meses), sel);
  const menor = d.reduce((m, x) => (x.saldo < m.saldo ? x : m), d[0] || { saldo: 0, data: hoje });
  const dias = t.diasRestantes + 1;
  const folga = menor.saldo - colchao;
  const valor = Math.max(0, Math.floor(((t.prevDiario + folga) / dias) * 100) / 100);
  const gastoHoje = arred(C.todos.filter((l) => l.tipo === 'diario' && !l.virtual && l.data === hoje).reduce((a, l) => a + (Number(l.valor) || 0), 0));
  return { valor, dias, menor, colchao, meses, folga: arred(folga), media: t.mediaDiaria, gastoHoje, previsto: t.prevDiario };
}
/** Em que fase da vida financeira a pessoa está (sufoco → sobrar → reserva → patrimônio), pelos próprios números. */
function faseFinanceira(C) {
  const hoje = C.hoje; const ym = ymDe(hoje);
  const meses = [1, 2, 3].map((i) => somaMes(ym, -i)).map((m) => totaisMes(C, m));
  const custo = arred(meses.reduce((a, t) => a + t.custoVida, 0) / 3);
  const sobra = arred(meses.reduce((a, t) => a + t.performance, 0) / 3);
  const reserva = arred(C.E.porquinhos.filter((p) => !p.arquivado).reduce((a, p) => a + C.saldoPorquinho(p.id, hoje), 0));
  const mesesReserva = custo > 0 ? reserva / custo : 0;
  const so = socorro(C);
  const atrasados = C.todos.filter((l) => l._atrasado && !l.virtual).length;
  let n;
  if ((so.precisa && so.falta > 0) || atrasados > 3) n = 0;
  else if (sobra <= 0) n = 1;
  else if (mesesReserva < 6) n = 2;
  else n = 3;
  return { n, custo, sobra, reserva, mesesReserva, falta: so.falta || 0, negativoEm: so.retirada || null };
}
/**
 * Redistribui as economias programadas (ainda não feitas) para o saldo das contas não ficar abaixo do colchão:
 * tira todas da projeção, e recoloca uma a uma, na ordem, na primeira data (a original ou um dia de entrada depois dela)
 * em que cabem; se só cabe parte, guarda a parte e o resto vai para o próximo dia de entrada.
 * Caber = duas contas: com as previsões, só até os meses do respiro a partir de HOJE (a estimativa se acumula: guardar em dez do ano que vem não pode ser reprovado por um ano dela);
 * só com o que está lançado, por 12 meses depois da data. A conta vai até o fim do último mês em que as repetições já existem: nenhuma economia fica fora dela.
 */
function redistribuirEconomias(C, meses = 12) {
  const E = C.E.config.sem_guardar ? { ...C.E, config: { ...C.E.config, sem_guardar: false } } : C.E; const hoje = C.hoje;
  const colchao = Number(E.config.respiro?.colchao) || 0; const janela = Math.max(1, Math.min(12, Number(E.config.respiro?.meses) || 3));
  const fim = fimDoMes(somaMes(ymDe(hoje), Math.max(meses, Number(E.config.horizonte_meses) || 12))); // o mesmo alcance de materializar()
  const pend = E.lancamentos.filter((l) => l.tipo === 'economia' && !l.espelho && !l.espelho_de && l.data <= fim && !l.pago && !l.cancelado && !estaCongelado(E, l) && !l.virtual && (l.data >= hoje || l._atrasado || l.data < hoje))
    .filter((l) => l.data >= addDias(hoje, -62)).sort((a, b) => a.data.localeCompare(b.data) || (b.valor - a.valor));
  if (!pend.length) return { pend: [], movs: [], sobra: [], mudou: false };
  const ids = new Set(pend.map((l) => l.id));
  const E0 = { ...E, lancamentos: E.lancamentos.filter((l) => !ids.has(l.id)) }; const C0 = calcular(E0, hoje);
  const serie = saldoDiario(C0, hoje, fim); const datas = serie.map((d) => d.data); const idx = new Map(datas.map((d, i) => [d, i]));
  const S = serie.map((d) => d.saldo); const R = saldoDiario(calcular(comVisao(E0, { soReal: true }), hoje), hoje, fim).map((d) => d.saldo); // S: como está na tela; R: só o lançado
  const ateData = (lim) => { let k = datas.length - 1; while (k > 0 && datas[k] > lim) k--; return k; }; const ultS = ateData(addMeses(hoje, janela));
  /** O pior dia a partir de i, pelas duas contas: {saldo, data, prev (veio da conta com previsões)} */
  const pior = (i, X = S, Y = R) => { let m = { saldo: Infinity, data: datas[i], prev: false }; const ultR = ateData(addMeses(datas[i], meses)); for (let k = i; k <= ultR; k++) if (Y[k] < m.saldo) m = { saldo: Y[k], data: datas[k], prev: false }; for (let k = i; k <= ultS; k++) if (X[k] < m.saldo - 0.004) m = { saldo: X[k], data: datas[k], prev: true }; return m; };
  const antes = calcular(E, hoje); const menorAntes = pior(0, saldoDiario(antes, hoje, fim).map((d) => d.saldo), saldoDiario(calcular(comVisao(E, { soReal: true }), hoje), hoje, fim).map((d) => d.saldo));
  const tira = (i, v) => { for (let k = i; k < S.length; k++) { S[k] -= v; R[k] -= v; } };
  // dias com entrada (salário, 13º…) são os candidatos naturais para guardar
  const diasEntrada = new Set(C0.todos.filter((l) => ['entrada', 'rendimento'].includes(l.tipo) && !l.virtual && !l.prevista && l.data >= hoje && l.data <= fim).map((l) => l.data));
  const movs = []; const sobra = [];
  for (const l of pend) {
    const ini = l.data < hoje ? hoje : l.data;
    const cands = datas.filter((d) => d >= ini && (d === ini || diasEntrada.has(d)));
    let resta = arred(Number(l.valor) || 0); const partes = [];
    // de preferência inteira: na primeira data em que cabe toda; só divide se não couber inteira em nenhuma
    const inteira = cands.find((d) => pior(idx.get(d)).saldo - colchao >= resta - 0.004);
    if (inteira) { const i = idx.get(inteira); partes.push({ data: inteira, valor: resta }); tira(i, resta); resta = 0; }
    for (const d of resta >= 0.01 ? cands : []) {
      const i = idx.get(d); const cap = Math.floor((pior(i).saldo - colchao) * 100) / 100;
      if (cap <= 0) continue;
      let pega = Math.min(resta, cap);
      if (pega < resta) pega = Math.floor(pega / 10) * 10; // partes redondas
      if (pega < Math.min(50, resta)) continue;
      pega = arred(pega);
      partes.push({ data: d, valor: pega });
      tira(i, pega);
      resta = arred(resta - pega);
      if (resta < 0.01) break;
    }
    const trava = resta >= 0.01 ? pior(idx.get(ini) ?? 0) : null; // o dia que não deixa: aparece na janela, para dar para entender
    if (resta >= 0.01) sobra.push({ l, valor: resta });
    const igual = partes.length === 1 && partes[0].data === l.data && resta < 0.01;
    movs.push({ l, partes, resta, igual, trava });
  }
  // o que não coube continua onde está (e a sobra de uma parte vai para o mês seguinte): também pesa no "depois"
  for (const m of movs) if (m.resta >= 0.01) tira(idx.get(m.partes.length ? addMeses(m.partes.at(-1).data, 1) : m.l.data < hoje ? hoje : m.l.data) ?? S.length, m.resta);
  const depois = pior(0);
  return { pend, movs, sobra, menorAntes, menorDepois: { ...depois, saldo: arred(depois.saldo) }, colchao, janela, comPrev: C0.todos.some((l) => l.prevista), mudou: movs.some((m) => !m.igual && m.partes.length), totalPend: arred(pend.reduce((a, l) => a + l.valor, 0)) };
}
/** Quanto o porquinho rendeu até hoje: saldo atual − (o que foi guardado − o que foi resgatado). Inclui rendimentos e ajustes de saldo. rend_acerto: diferença que o dono informou para bater com o banco, sem mexer no saldo. */
function rendeuPorquinho(C, id) {
  const hoje = C.hoje; let liquido = 0;
  const ls = C.E.lancamentos.filter((l) => !l.cancelado && !estaCongelado(C.E, l) && l.porquinho_id === id && l.pago && (l.pago_em || l.data) <= hoje && ['economia', 'resgate', 'ajuste'].includes(l.tipo))
    .sort((a, b) => (a.data + (a.criado || a.upd || '')).localeCompare(b.data + (b.criado || b.upd || '')));
  for (const l of ls) {
    if (l.tipo === 'economia') liquido += Number(l.valor) || 0;
    else if (l.tipo === 'resgate') liquido -= Number(l.valor) || 0;
    else if (l.inicial) liquido = Number(l.aporte) || 0; // saldo que já existia ao criar o porquinho (sem o rendimento): o que veio antes já está nele
  }
  return arred(C.saldoPorquinho(id, hoje) - liquido + (Number(C.E.porquinhos.find((p) => p.id === id)?.rend_acerto) || 0));
}
/** Meta de um porquinho: quanto falta e quanto guardar por mês até a data. */
function planoMeta(C, p) {
  if (!(Number(p.meta) > 0)) return null;
  const saldo = C.saldoPorquinho(p.id, C.hoje);
  const falta = arred(Math.max(0, p.meta - saldo));
  let meses = null; let porMes = null;
  if (p.data_meta && p.data_meta > C.hoje) {
    const [y1, m1] = C.hoje.split('-').map(Number); const [y2, m2] = p.data_meta.split('-').map(Number);
    meses = Math.max(1, (y2 - y1) * 12 + (m2 - m1));
    porMes = arred(Math.ceil((falta / meses) * 100) / 100);
  }
  return { saldo, falta, meses, porMes, pct: Math.min(100, Math.max(0, (saldo / p.meta) * 100)), atrasada: !!(p.data_meta && p.data_meta <= C.hoje && falta > 0) };
}
/** Diário em dia: o dia conta se teve diário lançado ou se marcou "hoje não gastei". */
function diarioEmDia(E, hoje) {
  const dias = new Set((E.checkins || []).map((c) => c.data));
  for (const l of E.lancamentos) if (l.tipo === 'diario' && !l.serie_id && !l.cancelado) dias.add(l.data);
  const feitoHoje = dias.has(hoje);
  let seq = 0; let d = feitoHoje ? hoje : addDias(hoje, -1);
  while (dias.has(d) && seq < 3660) { seq++; d = addDias(d, -1); }
  return { feitoHoje, seq };
}

// ------------------------------------------------------------------ respiro e socorro
function respiro(C) {
  const cfg = C.E.config.respiro || {};
  const meses = Math.max(1, Math.min(12, Number(cfg.meses) || 3));
  const hoje = C.hoje;
  const ate = addMeses(hoje, meses);
  const dias = saldoDiario(C, hoje, addMeses(ate, 1));
  const base = { ativo: cfg.ativo !== false, minimo: Number(cfg.minimo) || 0, colchao: Number(cfg.colchao) || 0, meses, valor: 0 };
  if (!base.ativo || !dias.length) return base;
  // menor saldo de cada dia até o fim da janela de N meses a partir dele
  for (let i = 0; i < dias.length && dias[i].data <= addDias(hoje, 45); i++) {
    const fimJ = addMeses(dias[i].data, meses);
    let menor = Infinity; let quando = null;
    for (let j = i; j < dias.length && dias[j].data <= fimJ; j++) if (dias[j].saldo < menor) { menor = dias[j].saldo; quando = dias[j].data; }
    const v = Math.floor((menor - base.colchao) / 50) * 50;
    if (v >= base.minimo && v > 0) return { ...base, valor: v, data: dias[i].data, ehHoje: i === 0, menor, quando };
  }
  return base;
}
/**
 * Divide um valor a guardar entre os porquinhos: 'igual', 'meta' (pelo que falta em cada meta) ou 'saldo' (pelo que já tem).
 * Em 'igual' e 'meta', quem chega na meta para de receber enquanto houver outro que ainda precisa. Valores redondos (R$ 10); a soma é sempre o valor.
 */
function dividirGuardar(C, valor, modo = 'igual', fora = []) {
  const L = C.E.porquinhos.filter((p) => !p.arquivado && !fora.includes(p.id)).map((p) => { const m = planoMeta(C, p); return { id: p.id, m, saldo: Math.max(0, C.saldoPorquinho(p.id, C.hoje)), v: 0 }; });
  const total = arred(Math.max(0, Number(valor) || 0)); if (!L.length || !total) return L.map((x) => ({ id: x.id, valor: 0 }));
  for (const x of L) x.teto = modo !== 'saldo' && x.m ? x.m.falta : Infinity;
  const comMeta = modo === 'meta' && L.some((x) => x.m && x.m.falta > 0);
  let peso = (x) => (comMeta ? (x.m ? x.m.falta : 0) : modo === 'saldo' ? x.saldo : 1);
  if (!L.some((x) => peso(x) > 0)) peso = () => 1;
  let resta = total;
  for (let volta = 0; resta > 0.004 && volta <= L.length + 1; volta++) {
    let ab = L.filter((x) => peso(x) > 0 && x.teto - x.v > 0.004);
    if (!ab.length) { for (const x of L) x.teto = Infinity; ab = L.filter((x) => peso(x) > 0); } // todas as metas cheias: o que sobra segue a mesma divisão
    const soma = ab.reduce((a, x) => a + peso(x), 0); const r = resta;
    for (const x of ab) { const t = Math.min((r * peso(x)) / soma, x.teto - x.v); x.v += t; resta -= t; }
  }
  // arredonda para R$ 10 e entrega o que sobrou a quem mais perdeu no arredondamento; centavos ficam com o maior
  for (const x of L) { x.r = Math.floor((x.v + 0.004) / 10) * 10; x.p = x.v - x.r; }
  let sobra = arred(total - L.reduce((a, x) => a + x.r, 0));
  for (const x of [...L].sort((a, b) => b.p - a.p)) { if (sobra < 10) break; if (x.p > 0.004) { x.r += 10; sobra = arred(sobra - 10); } }
  if (sobra > 0) { const x = [...L].sort((a, b) => b.r - a.r || b.p - a.p)[0]; x.r = arred(x.r + sobra); }
  return L.map((x) => ({ id: x.id, valor: x.r }));
}
/** A divisão do respiro como ficou escolhida da última vez (quem está fora e como dividir). */
const partesRespiro = (C, valor) => { const c = C.E.config.respiro || {}; const vivos = C.E.porquinhos.filter((p) => !p.arquivado); const fora = (c.fora || []).filter((id) => vivos.some((p) => p.id === id)); return dividirGuardar(C, valor, c.dividir || 'igual', fora.length < vivos.length ? fora : []).filter((x) => x.valor > 0); };
/**
 * Socorro automático (do jeito que você faz): olhando só o que está LANÇADO (sem previsões), quando o saldo das contas
 * fica abaixo do mínimo, retira dos porquinhos exatamente o que falta, dividido pelo saldo de cada um (ou igual),
 * e devolve no primeiro dia em que dá (de preferência no mesmo mês): quando o saldo, já devolvendo, fica acima do mínimo
 * pelos 35 dias seguintes. Repete para cada aperto (ex.: cada fatura alta). Devolve itens virtuais para a projeção.
 */
/** Quanto dá para tirar do porquinho: o que está lá, menos resgates já programados para hoje ou atrasados e o que tem volta marcada (espelho). Economia ainda não feita não conta. */
const disponivelPorquinho = (C, id) => { const volta = C.E.lancamentos.filter((l) => l.tipo === 'resgate' && l.espelho_de && !l.pago && !l.cancelado && l.porquinho_id === id && l.data > C.hoje && !estaCongelado(C.E, l) && C.E.lancamentos.some((o) => o.id === l.espelho_de && o.pago)).reduce((a, l) => a + (Number(l.valor) || 0), 0); return arred(Math.min(C.saldoPorquinho(id), C.saldoPorquinho(id, C.hoje, false)) - volta); };
/** Data sugerida para a volta. Guardado: o primeiro dia em que o saldo precisa dele. Resgatado: o primeiro dia em que dá para devolver e ficar 35 dias acima do colchão. contado: o lançamento já está no saldo. null: nada nos próximos 12 meses. */
function quandoVolta(C, { tipo, valor, data }, contado) {
  const col = Number(C.E.config.respiro?.colchao) || 0; const v = Number(valor) || 0; const ini = data > C.hoje ? data : C.hoje; const ds = saldoDiario(C, C.hoje, addMeses(C.hoje, 12)); const S = ds.map((d) => d.saldo + (contado || d.data < data ? 0 : tipo === 'economia' ? -v : v));
  if (tipo === 'economia') return ds.find((d, i) => d.data > ini && S[i] < col - 0.004)?.data || null;
  for (let i = 0; i < ds.length - 35; i++) { if (ds[i].data <= ini) continue; let m = Infinity; for (let k = i; k <= i + 35; k++) m = Math.min(m, S[k]); if (m - v >= col - 0.004) return ds[i].data; } return null;
}
/**
 * Espelho: guardar com a volta marcada (ou resgatar com a devolução marcada). O original leva espelho (a data da volta) e espelho_id; a volta é um lançamento comum, a pagar, com espelho_de.
 * Mudou o original, a volta acompanha; mudou a volta, só a data e o valor dela mudam (valor_solto: deixou de seguir). Volta já feita não é mexida. Roda em toda alteração. Devolve os registros tocados.
 */
function espelhar(E, tocados, t) {
  const out = []; const mexeu = new Set(tocados.filter(Boolean).map((r) => r.id)); const OPOSTO = { economia: 'resgate', resgate: 'economia' }; const volta = new Map(E.lancamentos.filter((l) => l.espelho_de).map((l) => [l.espelho_de, l])); const tem = new Set(E.lancamentos.map((l) => l.id));
  const tira = (m) => { E.lancamentos = E.lancamentos.filter((l) => l.id !== m.id); E.excluidos[m.id] = t; }; const solta = (o) => { delete o.espelho; delete o.espelho_id; out.push(o); };
  for (const o of [...E.lancamentos]) {
    if (!o.espelho && !o.espelho_id) continue; const m = volta.get(o.id);
    if (!o.espelho || !OPOSTO[o.tipo]) { if (m) { if (m.pago) { delete m.espelho_de; out.push(m); } else tira(m); } solta(o); continue; }
    if (!m) { // sem a volta: ou acabou de ser pedida, ou foi excluída
      if (o.espelho_id) { solta(o); continue; } const n = { id: uid('L'), tipo: OPOSTO[o.tipo], valor: o.valor, descricao: `Devolução · ${o.descricao}`, data: o.espelho < o.data ? o.data : o.espelho, pago: false, conta_id: o.conta_id ?? null, conta_destino_id: null, cartao_id: null, porquinho_id: o.porquinho_id, categoria: 'Investimentos', subcategoria: null, tags: [], espelho_de: o.id, ...(o.congelado ? { congelado: true } : {}) };
      o.espelho = n.data; o.espelho_id = n.id; E.lancamentos.push(n); out.push(o, n); continue;
    }
    if (m.tipo !== OPOSTO[o.tipo]) { if (mexeu.has(m.id)) { delete m.espelho_de; out.push(m); solta(o); continue; } m.tipo = OPOSTO[o.tipo]; }
    if (m.pago) continue;
    if (mexeu.has(m.id) && !mexeu.has(o.id)) { if (o.espelho !== m.data) { o.espelho = m.data; out.push(o); } if (Number(m.valor) !== Number(o.valor)) m.valor_solto = true; else delete m.valor_solto; continue; }
    const antes = JSON.stringify(m); if (o.espelho < o.data) { o.espelho = o.data; out.push(o); } m.data = o.espelho; if (!m.valor_solto) m.valor = o.valor; m.porquinho_id = o.porquinho_id; m.conta_id = o.conta_id ?? null; if (o.congelado) m.congelado = true; else delete m.congelado; if (JSON.stringify(m) !== antes) out.push(m);
  }
  for (const m of [...E.lancamentos]) if (m.espelho_de && !tem.has(m.espelho_de)) { if (m.pago) { delete m.espelho_de; out.push(m); } else tira(m); } // o original foi excluído
  return out;
}
/** livra: valores a guardar que se testa não guardar, [{data, valor}] (o saldo sobe a partir do dia de cada um). */
function socorroAutomatico(Creal, meses = 3, livra = []) {
  const E = Creal.E; const cfg = E.config.socorro || {};
  if (!cfg.auto || cfg.ativo === false) return [];
  const hoje = Creal.hoje; const folga = (Number(cfg.folga) || 0) - limiteContas(E); // o limite da conta absorve antes de mexer nos porquinhos
  const fim = addMeses(hoje, meses); const fimSerie = addMeses(hoje, 12); const fimDev = addDias(fimSerie, -35); // as retiradas são só dos próximos meses; a devolução pode ser até 12 meses à frente, com 35 dias lançados depois dela para conferir
  const dias = saldoDiario(Creal, hoje, fimSerie); if (!dias.length) return [];
  const excl = new Set(cfg.excluir || []);
  const saldoPq = Object.fromEntries(E.porquinhos.filter((p) => !p.arquivado && !excl.has(p.id)).map((p) => [p.id, Math.max(0, disponivelPorquinho(Creal, p.id))]));
  const datas = dias.map((d) => d.data); const S = dias.map((d) => d.saldo + livra.reduce((a, x) => a + (x.data <= d.data ? x.valor : 0), 0));
  const mov = []; let fora = 0; // fora = quanto está retirado e ainda não devolvido
  const conta = Creal.principal;
  const dividir = (valor) => {
    const ids = Object.keys(saldoPq).filter((id) => saldoPq[id] > 0.5); const disp = ids.reduce((a, id) => a + saldoPq[id], 0);
    if (disp <= 0) return [];
    const usar = Math.min(valor, disp);
    const igual = cfg.dividir === 'igual';
    let partes = ids.map((id) => ({ id, v: Math.min(saldoPq[id], Math.ceil((igual ? usar / ids.length : (usar * saldoPq[id]) / disp) / 10) * 10) }));
    let exc = partes.reduce((a, x) => a + x.v, 0) - usar;
    for (const x of [...partes].sort((a, b) => b.v - a.v)) { if (exc < 10) break; const t = Math.min(Math.floor(exc / 10) * 10, x.v); x.v -= t; exc -= t; }
    partes = partes.filter((x) => x.v > 0);
    for (const x of partes) saldoPq[x.id] -= x.v;
    return partes;
  };
  let aberto = []; // retiradas do aperto atual, para devolver juntas
  for (let i = 0; i < S.length && datas[i] <= fimDev; i++) {
    const efetivo = S[i] + fora; if (datas[i] > fim && fora < 0.005) break;
    if (datas[i] <= fim && efetivo < folga - 0.005) {
      const falta = Math.ceil((folga - efetivo) / 10) * 10;
      const partes = dividir(falta);
      for (const x of partes) { mov.push({ tipo: 'resgate', data: datas[i], pid: x.id, valor: x.v }); aberto.push(x); fora += x.v; }
      continue;
    }
    if (fora > 0 && i > 0) {
      // quanto dá para devolver hoje sem o saldo ficar abaixo do mínimo nos próximos 35 dias? devolve o que der, o resto depois
      const lim = addDias(datas[i], 35); let menor = Infinity;
      for (let k = i; k < S.length && datas[k] <= lim; k++) menor = Math.min(menor, S[k]);
      let dev = Math.min(fora, menor + fora - folga);
      if (dev < fora - 0.005) dev = Math.floor(dev / 10) * 10;
      if (dev >= Math.min(fora, 50) - 0.005) { // devolução pequena demais (menos de R$ 50) espera juntar
        const porPq = {}; for (const x of aberto) porPq[x.id] = (porPq[x.id] || 0) + x.v;
        const tot = fora; let resto = dev; const ids = Object.keys(porPq).sort((a, b) => porPq[b] - porPq[a]);
        ids.forEach((pid, j) => {
          const v = j === ids.length - 1 ? resto : Math.min(resto, Math.round((dev * porPq[pid]) / tot / 10) * 10);
          if (v <= 0.005) return; resto = arred(resto - v);
          mov.push({ tipo: 'economia', data: datas[i], pid, valor: arred(v) }); saldoPq[pid] += v; porPq[pid] = arred(porPq[pid] - v);
        });
        fora = arred(fora - dev); aberto = Object.entries(porPq).filter(([, v]) => v > 0.005).map(([id, v]) => ({ id, v }));
      }
    }
  }
  return mov.map((m, i) => ({ id: `SOC-${m.tipo === 'resgate' ? 'R' : 'D'}-${m.pid}-${m.data}`, tipo: m.tipo, valor: arred(m.valor), data: m.data, pago: false, virtual: true, auto: true,
    conta_id: conta, porquinho_id: m.pid, categoria: 'Investimentos', tags: ['socorro'],
    descricao: m.tipo === 'resgate' ? 'Socorro automático · retirada' : 'Socorro automático · devolução' }));
}
/**
 * Quem volta com quem: Map id -> [{l, v}], dos dois lados. Pelo espelho; no socorro sem ligação (o plano automático e os antigos), a primeira retirada de cada porquinho volta na primeira devolução dele.
 */
function paresDeVolta(lancs, plano = []) {
  const m = new Map(); const liga = (a, b, v) => { for (const [x, y] of [[a, b], [b, a]]) { if (!m.has(x.id)) m.set(x.id, []); m.get(x.id).push({ l: y, v: arred(v) }); } };
  const volta = lancs.filter((l) => l.espelho_de && !l.cancelado); if (volta.length) { const ids = new Map(lancs.map((l) => [l.id, l])); for (const b of volta) { const a = ids.get(b.espelho_de); if (a) liga(a, b, Number(b.valor) || 0); } }
  for (const xs of [plano, lancs.filter((l) => !l.auto && !l.cancelado && !l.espelho && !l.espelho_de && ['resgate', 'economia'].includes(l.tipo) && (l.tags || []).includes('socorro'))]) {
    const fila = {}; for (const l of [...xs].sort((a, b) => (a.data === b.data ? (a.tipo === 'resgate' ? -1 : 1) - (b.tipo === 'resgate' ? -1 : 1) : a.data < b.data ? -1 : 1))) {
      const f = (fila[l.porquinho_id] ||= []); let v = Number(l.valor) || 0; if (l.tipo === 'resgate') { f.push({ l, falta: v }); continue; }
      while (v > 0.004 && f.length) { const x = Math.min(v, f[0].falta); liga(f[0].l, l, x); v -= x; f[0].falta -= x; if (f[0].falta < 0.005) f.shift(); }
    }
  }
  return m;
}
/** Quanto do plano do socorro sai dos porquinhos e não tem data para voltar em 12 meses. */
const semVoltar = (plano) => arred(Math.max(0, plano.reduce((a, l) => a + (l.tipo === 'resgate' ? l.valor : -l.valor), 0)));
/**
 * O que está agendado para guardar e impede a devolução do socorro. Só existe quando algo fica sem volta: se tudo volta, deixar de guardar só para tirar menos agora não compensa.
 * Testa um por um, na ordem das datas, e fica com o mínimo que resolve. Devolve {itens, usar: Set de ids, medir(ids), ajudam()}; medir: {retira, sem, volta: última data em que devolve}; ajudam: os que diminuem a falta sozinhos. null se nada atrapalha.
 */
function oQueAtrapalha(C) {
  const hoje = C.hoje; const plano = socorroAutomatico(C); if (!plano.length) return null; const ate = addDias(addMeses(hoje, 12), -35);
  const itens = C.E.lancamentos.filter((l) => ehAGuardar(C.E, l) && l.data <= ate && Number(l.valor) > 0).map((l) => ({ l, data: l.data < hoje ? hoje : l.data, valor: Number(l.valor) })).sort((a, b) => (a.data === b.data ? b.valor - a.valor : a.data < b.data ? -1 : 1)).slice(0, 40); if (!itens.length) return null;
  const medir = (ids) => { const p = socorroAutomatico(C, 3, itens.filter((x) => ids.has(x.l.id)).flatMap((x) => (x.l.espelho ? [x, { data: x.l.espelho, valor: -x.valor }] : [x]))); const dev = p.filter((x) => x.tipo === 'economia'); return { retira: arred(p.filter((x) => x.tipo === 'resgate').reduce((a, x) => a + x.valor, 0)), sem: semVoltar(p), volta: dev.length ? dev.at(-1).data : null }; };
  const usar = new Set(); let m = medir(usar); const m0 = m; if (m0.sem < 0.01) return null; const melhor = (a, b) => a.sem < b.sem - 0.004;
  for (const x of itens) { if (m.sem < 0.01) break; const t = new Set(usar).add(x.l.id); const n = medir(t); if (melhor(n, m)) { usar.add(x.l.id); m = n; } }
  const val = new Map(itens.map((x) => [x.l.id, x.valor])); for (const id of [...usar].sort((a, b) => val.get(b) - val.get(a))) { const t = new Set(usar); t.delete(id); if (!melhor(m, medir(t))) usar.delete(id); } // o que deixou de ser preciso sai
  return usar.size ? { itens, usar, medir, ajudam: () => itens.filter((x) => usar.has(x.l.id) || melhor(medir(new Set([x.l.id])), m0)) } : null;
}
function socorro(C) {
  const cfg = C.E.config.socorro || {};
  const limite = limiteContas(C.E); const folga = (Number(cfg.folga) || 0) - limite;
  const meses = Math.max(1, Math.min(12, Number(C.E.config.respiro?.meses) || 3));
  const hoje = C.hoje;
  const ate = addMeses(hoje, meses); const fimSerie = addMeses(ate, meses);
  const base = { ativo: cfg.ativo !== false, folga, limite, meses, precisa: false, devolver: cfg.devolver || 'fim_mes' };
  if (!base.ativo) return base;
  const dias = saldoDiario(C, hoje, fimSerie);
  const i0 = dias.findIndex((d) => d.data <= ate && d.saldo < folga - 0.005);
  if (i0 < 0) return base;
  const suf = new Array(dias.length + 1).fill(Infinity);
  for (let i = dias.length - 1; i >= 0; i--) suf[i] = Math.min(dias[i].saldo, suf[i + 1]);
  let j = -1;
  for (let i = i0 + 1; i < dias.length && dias[i].data <= ate; i++) if (suf[i] >= folga - 0.005) { j = i; break; }
  let devolucao = j >= 0 ? dias[j].data : null;
  if (devolucao && base.devolver === 'fim_mes') { const f = fimDoMes(ymDe(devolucao)); if (f <= fimSerie) devolucao = f; }
  const janela = dias.filter((d, i) => i >= i0 && (devolucao ? d.data < devolucao : d.data <= ate));
  const pior = janela.reduce((m, d) => (!m || d.saldo < m.saldo ? d : m), null);
  const etapas = []; let acum = 0;
  for (const d of janela) if (d.saldo + acum < folga - 0.005) { const extra = Math.ceil((folga - (d.saldo + acum)) / 50) * 50; etapas.push({ data: d.data, valor: extra, saldoSem: d.saldo }); acum += extra; }
  const excl = new Set(cfg.excluir || []);
  const pqs = C.E.porquinhos.filter((p) => !p.arquivado && !excl.has(p.id)).map((p) => ({ p, saldo: disponivelPorquinho(C, p.id), retirar: 0 })).filter((x) => x.saldo > 0.5);
  const total = arred(pqs.reduce((a, x) => a + x.saldo, 0));
  for (const e of etapas) {
    const resta = (x) => arred(x.saldo - x.retirar);
    const disp = arred(pqs.reduce((a, x) => a + resta(x), 0));
    const usar = Math.min(e.valor, disp);
    e.itens = pqs.map((x) => ({ pid: x.p.id, retirar: disp ? Math.min(resta(x), Math.ceil((usar * resta(x)) / disp / 10) * 10) : 0 }));
    let exc = arred(e.itens.reduce((a, it) => a + it.retirar, 0) - usar);
    for (const it of [...e.itens].sort((a, b) => b.retirar - a.retirar)) { if (exc < 10) break; const t = Math.min(Math.floor(exc / 10) * 10, it.retirar); it.retirar -= t; exc -= t; }
    for (const it of e.itens) pqs.find((x) => x.p.id === it.pid).retirar += it.retirar;
    e.coberto = arred(e.itens.reduce((a, it) => a + it.retirar, 0));
  }
  const coberto = arred(pqs.reduce((a, x) => a + x.retirar, 0));
  return { ...base, precisa: true, retirada: dias[i0].data, devolucao, pior, etapas, itens: pqs, total, coberto, valor: acum, falta: arred(Math.max(0, acum - coberto)) };
}

// ------------------------------------------------------------------ sugestões (padronização)
/** Último lançamento com descrição igual/parecida: usado para preencher tipo, categoria, conta, cartão. */
/** Palavras óbvias na descrição → categoria (usado quando ainda não há lançamento parecido). */
const PALAVRAS_CATEGORIA = [
  [/\b(farm|drog|droga|raia|pacheco|panvel|pague menos|hospital|clinica|laborat|dentist|odonto|medic|consulta|exame|gympass|wellhub|smart ?fit|academia)/, 'Saúde'],
  [/\b(mercado|minimer|supermerc|atacad|assai|carrefour|sacolao|hortifr|acougue|padaria|panific|adega|emporio|distribuidora|feira|ovos)/, 'Mercado'],
  [/\b(ifood|rappi|pizza|burger|mc ?donald|bk |lanch|restaur|espetinho|esfih|sushi|hamburg|churrasc|bar |cafe|coffee|doceria|doces|brownie|acai|sorvet)/, 'Delivery e restaurantes'],
  [/\b(uber|99 |99app|99 -|cabify|metro|cptm|onibus|bilhete unico|top \*|sptrans|pedagio|estaciona|sem parar|veloe|conectcar)/, 'Aplicativos'],
  [/\b(posto|shell|ipiranga|petrobras|br mania|combust|gasolina|etanol|alcool)/, 'Combustível'],
  [/\b(netflix|spotify|disney|prime video|hbo|max\b|globoplay|deezer|youtube|ingresso|ingresse|sympla|cinema|show|teatro|evento)/, 'Lazer'],
  [/\b(chatgpt|openai|claude|anthropic|google one|notion|canva|adobe|microsoft|icloud|apple\.com|dropbox|github)/, 'Assinaturas'],
  [/\b(petz|cobasi|pet ?shop|pet |racao|veterin)/, 'Pet'],
  [/\b(iof|juros|encargo|tarifa|anuidade|multa)/, 'Encargos financeiros'],
  [/\b(claro|vivo|tim |oi |internet|net virtua|luz|enel|eletropaulo|sabesp|agua|gas |comgas|aluguel|condominio)/, 'Moradia'],
  [/\b(kabum|samsung|apple store|fast shop|eletron|celular|notebook|fone)/, 'Eletrônicos'],
  [/\b(tiktok|shein|shopee|renner|riachuelo|c&a|cea |zara|hering|centauro|netshoes|americanas|magalu|magazine|amazon|mercado ?livre|aliexpress|roupa|calcad|bijou|otica|oculos)/, 'Vestuário e compras'],
  [/\b(curso|faculdade|universidade|unicid|escola|udemy|alura|livro|livraria)/, 'Educação'],
  [/\b(ipva|iptu|imposto|detran|licenciamento|darf)/, 'Impostos e taxas'],
  [/\b(oficina|revisao|mecanic|pneu|seguro|consorcio|yamaha|honda)/, 'Transporte'],
];
const PALAVRAS_GENERICAS = new Set(['shop', 'loja', 'lojas', 'comercio', 'comercial', 'ltda', 'pagamento', 'compra', 'brasil', 'pix', 'transferencia', 'enviada', 'recebida', 'nupay']);
const palavrasDe = (t) => norm(t).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((w) => w.length >= 4 && !/^\d+$/.test(w) && !PALAVRAS_GENERICAS.has(w));
/**
 * Sugere a categoria (e, se for igual a um lançamento anterior, também tipo, conta e valor):
 * 1) descrição igual ou que começa igual a um lançamento anterior; 2) uma palavra forte em comum com lançamentos anteriores
 * (ex.: "Tiktok Shop *Gsmartigo" ~ "Tiktok Shop *Paperlloc"); 3) palavras óbvias (ex.: "Drogaria" → Saúde).
 */
function sugestaoPorDescricao(E, desc) {
  const k = norm(desc);
  if (k.length < 2) return null;
  let melhor = null;
  for (const l of E.lancamentos) {
    if (!l.descricao || (l.serie_id && l.virtual)) continue;
    const n = norm(l.descricao);
    if ((n === k || (k.length >= 4 && n.startsWith(k))) && l.categoria) if (!melhor || l.data > melhor.data || (l.data === melhor.data && (l.criado || '') >= (melhor.criado || ''))) melhor = l;
  }
  if (melhor) return melhor;
  const ws = palavrasDe(desc);
  if (ws.length) {
    const cont = new Map();
    for (const l of E.lancamentos) {
      if (!l.categoria || !l.descricao || !['saida', 'diario', 'cartao', 'entrada'].includes(l.tipo)) continue;
      const lw = palavrasDe(l.descricao);
      if (ws.some((w) => lw.includes(w))) cont.set(l.categoria, (cont.get(l.categoria) || 0) + 1);
    }
    const top = [...cont.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top) return { categoria: top[0], fraca: true };
  }
  const t = ` ${k} `;
  for (const [re, cat] of PALAVRAS_CATEGORIA) if (re.test(t)) return { categoria: cat, fraca: true };
  return null;
}
function descricoesConhecidas(E) {
  const m = new Map();
  for (const l of E.lancamentos) if (l.descricao) { const k = norm(l.descricao); const x = m.get(k); if (!x || l.data > x.data) m.set(k, l); }
  return [...m.values()].sort((a, b) => b.data.localeCompare(a.data)).map((l) => l.descricao);
}
function categoriasDe(E, tipo) {
  const grupo = tipo === 'entrada' || tipo === 'rendimento' ? 'entrada' : 'saida';
  const base = (E.config.categorias?.[grupo]) || CATEGORIAS_PADRAO[grupo];
  const usadas = new Map();
  for (const l of E.lancamentos) {
    const g = l.tipo === 'entrada' || l.tipo === 'rendimento' ? 'entrada' : ['saida', 'diario', 'cartao'].includes(l.tipo) ? 'saida' : null;
    if (g === grupo && l.categoria) usadas.set(l.categoria, (usadas.get(l.categoria) || 0) + 1);
  }
  const lista = [...new Set([...[...usadas.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]), ...base])];
  return lista;
}
function todasTags(E) {
  const m = new Map();
  for (const l of E.lancamentos) for (const t of l.tags || []) m.set(t, (m.get(t) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
/** Divergências: mesma descrição com categorias diferentes (para revisar). */
function divergencias(E) {
  const g = new Map();
  for (const l of E.lancamentos) {
    if (!['saida', 'diario', 'cartao', 'entrada'].includes(l.tipo) || !l.descricao) continue;
    const k = norm(l.descricao); if (k.length < 3) continue;
    if (!g.has(k)) g.set(k, { nome: l.descricao, cats: new Map(), ids: [] });
    const x = g.get(k); const c = l.categoria || '—';
    x.cats.set(c, (x.cats.get(c) || 0) + 1); x.ids.push(l.id);
  }
  return [...g.values()].filter((x) => x.cats.size > 1).map((x) => ({ ...x, cats: [...x.cats.entries()].sort((a, b) => b[1] - a[1]) }));
}

// ------------------------------------------------------------------ importação do app antigo (servidor)
/** Converte o backup/base do app antigo (tabelas lancamentos, recorrencias...) para o formato novo, sem mexer em datas, valores, descrições ou categorias. */
function importarAppAntigo(src) {
  const d = src.dados || src;
  const t = agoraISO();
  const E = vazio();
  const ok = (v) => v !== null && v !== undefined && v !== '';
  const ativo = (v) => v === undefined || v === null || Number(v) !== 0;
  const insts = Object.fromEntries((d.instituicoes || []).map((i) => [i.id, i]));
  E.contas = (d.contas || []).map((c) => ({ id: c.id, nome: c.nome, cor: insts[c.instituicao_id]?.cor || null, instituicao: insts[c.instituicao_id]?.nome || null,
    saldo_inicial: Number(c.saldo_inicial) || 0, data_inicial: c.data_inicial || null, principal: !!Number(c.principal), ativo: ativo(c.ativo), upd: t }));
  E.cartoes = (d.cartoes || []).map((c) => ({ id: c.id, nome: c.nome, cor: insts[c.instituicao_id]?.cor || null, limite: Number(c.limite) || 0,
    fechamento: Number(c.dia_fechamento) || 1, vencimento: Number(c.dia_vencimento) || 10, conta_id: c.conta_pagamento_id || null, ativo: ativo(c.ativo), upd: t }));
  E.porquinhos = (d.porquinhos || []).map((p) => ({ id: p.id, nome: p.nome, meta: Number(p.meta) || 0, data_meta: p.data_meta || null,
    rentabilidade: p.rentabilidade || null, instituicao: insts[p.instituicao_id]?.nome || null, arquivado: !!Number(p.arquivado), ordem: Number(p.ordem) || 0, upd: t }));
  const serieDe = new Set((d.recorrencias || []).map((r) => r.id));
  const freqDe = (p) => (Number(p) === 12 ? 'anual' : 'mensal');
  E.series = (d.recorrencias || []).map((r) => {
    const tipo = r.tipo === 'receita' ? 'entrada' : r.tipo === 'aplicacao' ? 'economia' : r.tipo === 'transferencia' ? 'transferencia' : r.cartao_id ? 'cartao' : 'saida';
    return { id: r.id, v: 0, tipo, valor: Number(r.valor) || 0, descricao: r.descricao, categoria: r.categoria || null, subcategoria: r.subcategoria || null,
      conta_id: r.cartao_id ? null : r.conta_id || null, cartao_id: r.cartao_id || null, porquinho_id: r.porquinho_id || null, conta_destino_id: r.conta_destino_id || null,
      freq: freqDe(r.periodicidade), meses: Number(r.periodicidade) || 1, dia: Number(r.dia) || null, dia_util: !!Number(r.dia_util), inicio: r.inicio, fim: r.fim || null,
      gerado_ate: r.materializado_ate || null, obs: r.observacoes || null, tags: [], upd: t };
  });
  let ignorados = 0;
  for (const l of d.lancamentos || []) {
    if (l.status === 'cancelado') { ignorados++; continue; }
    const real = l.status === 'realizado';
    const valor = real ? (ok(l.valor_realizado) ? Number(l.valor_realizado) : Number(l.valor_previsto)) : (ok(l.valor_previsto) ? Number(l.valor_previsto) : Number(l.valor_realizado));
    let tipo;
    switch (l.tipo) {
      case 'receita': tipo = 'entrada'; break;
      case 'despesa': tipo = l.cartao_id ? 'cartao' : (l.natureza === 'recorrente' || serieDe.has(l.grupo_id) ? 'saida' : 'diario'); break;
      case 'aplicacao': tipo = 'economia'; break;
      case 'pagamento_fatura': tipo = 'fatura'; break;
      default: tipo = l.tipo; // resgate, rendimento, ajuste, transferencia
    }
    const cartaoCompra = tipo === 'cartao';
    const data = cartaoCompra ? l.competencia : (l.vencimento || l.competencia);
    const pagoEm = !cartaoCompra && real && l.data_pagamento && l.data_pagamento !== data ? l.data_pagamento : undefined;
    E.lancamentos.push({ id: l.id, tipo, valor: arred(valor), descricao: l.descricao, data, pago: cartaoCompra ? undefined : real, pago_em: pagoEm,
      competencia: l.competencia !== data ? l.competencia : undefined,
      conta_id: cartaoCompra ? null : (l.conta_id || null), conta_destino_id: l.conta_destino_id || null, cartao_id: l.cartao_id || null,
      porquinho_id: l.porquinho_id || null, fatura: l.fatura_ref || null, categoria: l.categoria || null, subcategoria: l.subcategoria || null,
      tags: [], serie_id: serieDe.has(l.grupo_id) ? l.grupo_id : null, grupo: !serieDe.has(l.grupo_id) ? l.grupo_id || null : null,
      parcela: l.parcela || null, obs: l.observacoes || null, origem_antiga: l.origem || null,
      // aplicação de abertura (sem conta) não mexe no caixa
      ...(l.tipo === 'aplicacao' && !l.conta_id ? { conta_id: '' } : {}),
      upd: t });
  }
  const cfg = d.config || {};
  E.config = { ...E.config, dia_adiantamento: cfg.dia_adiantamento ?? 15, dia_salario: cfg.dia_pagamento_salario ?? 30, ajustar_dia_util: cfg.ajustar_dia_util !== false,
    respiro: { ativo: cfg.respiro_ativo !== false, minimo: cfg.respiro_minimo ?? 300, colchao: cfg.respiro_colchao ?? 0, meses: cfg.respiro_meses ?? 3 },
    socorro: { ativo: cfg.socorro_ativo !== false, folga: cfg.socorro_folga ?? 0, devolver: cfg.socorro_devolver || 'fim_mes', excluir: cfg.socorro_excluir || [] },
    upd: t };
  if (cfg.categorias) {
    E.config.categorias = { entrada: Object.keys(cfg.categorias.receita || {}), saida: Object.keys(cfg.categorias.despesa || {}) };
  }
  E.orcamento = (d.orcamento || []).filter((o) => o.tipo !== 'receita').map((o) => ({ id: o.id, mes: o.mes, categoria: o.categoria, valor: Number(o.valor) || 0, upd: t }));
  E.atualizado = t;
  return { E, ignorados };
}

// ------------------------------------------------------------------ armazenamento local (IndexedDB)
const Banco = (() => {
  let dbp = null;
  const abrir = () => dbp || (dbp = new Promise((ok, erro) => {
    try {
      const r = indexedDB.open('financas', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
    } catch (e) { erro(e); }
  }));
  const op = async (modo, fn) => { const db = await abrir(); return new Promise((ok, erro) => { const tx = db.transaction('kv', modo); const st = tx.objectStore('kv'); const r = fn(st); tx.oncomplete = () => ok(r?.result); tx.onerror = () => erro(tx.error); }); };
  return {
    async ler(k) { try { return await op('readonly', (s) => s.get(k)); } catch { try { const v = localStorage.getItem('fin:' + k); return v ? JSON.parse(v) : undefined; } catch { return undefined; } } },
    async gravar(k, v) { try { await op('readwrite', (s) => s.put(v, k)); } catch { try { localStorage.setItem('fin:' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } },
    async apagar(k) { try { await op('readwrite', (s) => s.delete(k)); } catch { /* */ } },
  };
})();

// ------------------------------------------------------------------ arquivo de sincronização
const Arquivo = {
  // no celular o navegador não consegue reabrir o arquivo depois: lá a sincronização é por Juntar/Salvar
  suportaGravar: typeof window !== 'undefined' && 'showSaveFilePicker' in window && !/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent),
  handle: null,
  async carregarHandle() { this.handle = (await Banco.ler('arquivo')) || null; return this.handle; },
  async permissao(pedir) {
    if (!this.handle) return 'sem';
    const o = { mode: 'readwrite' };
    try {
      let p = await this.handle.queryPermission(o);
      if (p !== 'granted' && pedir) p = await this.handle.requestPermission(o);
      return p;
    } catch { return 'sem'; }
  },
  async escolherExistente() {
    const [h] = await window.showOpenFilePicker({ types: [{ description: 'Dados das finanças', accept: { 'application/json': ['.json'] } }], multiple: false });
    this.handle = h; await Banco.gravar('arquivo', h); return h;
  },
  async criarNovo() {
    const h = await window.showSaveFilePicker({ suggestedName: 'financas.json', types: [{ description: 'Dados das finanças', accept: { 'application/json': ['.json'] } }] });
    this.handle = h; await Banco.gravar('arquivo', h); return h;
  },
  async esquecer() { this.handle = null; await Banco.apagar('arquivo'); },
  async ler() {
    const f = await this.handle.getFile();
    const txt = await f.text();
    return { dados: txt.trim() ? JSON.parse(txt) : null, modificado: f.lastModified, nome: f.name };
  },
  async gravar(E) {
    const w = await this.handle.createWritable();
    await w.write(JSON.stringify(E));
    await w.close();
  },
};
function arquivoParaBaixar(E) {
  const nome = 'financas.json';
  return new File([JSON.stringify(E)], nome, { type: 'application/json' });
}
