// =====================================================================================
//  Print → lançamentos: interpreta os pedaços de texto que o leitor (ocr/leitor.js) achou na imagem.
//  O OCR devolve só texto solto com posição. Aqui entram as regras: cabeçalho de data, valor, nome, o que é rótulo
//  ("Pix enviado", "Cartão virtual") e o que não é lançamento (abas, saldos, totais). Sem tela e sem dados do app.
// =====================================================================================
const Print = (() => {
  const MESN = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  const SEMN = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
  const RE_VALOR = /([-−–—+])?\s*R\s*[$S5]\s*([-−–—+])?\s*(\d{1,3}(?:[.\s]\d{3})+|\d+)\s*[,.]\s*(\d{2})(?!\d)/i;
  const RE_SECO = /^([-−–—+])?\s*(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})\s*([-−DC])?$/; // sem "R$": só se for o pedaço inteiro
  const RE_SEMCENT = /([-−–—+])?\s*R\s*[$S5]\s*([-−–—+])?\s*(\d{3,})$/i; // centavos pequenos no alto: a vírgula some na leitura
  const RE_MES = /\b([0-3oOlI|]?[\dOoIl|])[ºo°.]?\s*(?:de\s+)?(jan(?:eiro)?|fev(?:ereiro)?|mar(?:co)?|abr(?:il)?|maio?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)\b\.?(?:\s*(?:de\s+|\/|,)?\s*(20\d{2}|\d{2})\b)?/;
  const RE_BARRA = /\b(\d{2})\/(\d{2})(?:\/(\d{4}|\d{2}))?\b/;
  const RE_ROTULO = /^(pix\b.*|(transferencia|ted|doc|tef)\b.*|pagamento\b.*|compra\b.*|cartao (virtual|fisico|adicional|final|de credito|de debito|online)\b.*|final \d{4}|debito automatico|debito|credito|salario|boleto\b.*|saque\b.*|deposito\b.*|tarifa\b.*|estorno\b.*|aprovad[ao]|pendente|agendad[ao]|concluid[ao]|em processamento|parcela\b.*|\d{1,2}\s*(de|x|\/)\s*\d{1,2}|a vista|no (credito|debito)|as? \d{2}[:h]\d{2}.*|\d{2}[:h]\d{2}.*)$/;
  const RE_RESUMO = /^(saldo|limite|total|subtotal|disponivel|valor (total|minimo)|fatura (atual|aberta|fechada|parcial|anterior)|vencimento|vence|fechamento|fecha|melhor (dia|data)|proxima fatura|entradas?$|saidas?$|gastos? (do|em)|economia (do|em))/;
  const RE_PARCELA = /\b(?:parcela\s*)?(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\b/i;
  const raso = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); // só tira acento e maiúscula (o norm do app também tira números)
  const n2 = (s) => +String(s).replace(/[oO]/g, '0').replace(/[lI|]/g, '1');
  const iso = (a, m, d) => `${a}-${pad2(m)}-${pad2(d)}`;
  const existe = (a, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= diasNoMes(a, m);

  /** Valor em reais de um pedaço: { v, sinal, antes, duvida } ou null. sinal: -1, 1 ou 0 (sem sinal). */
  function lerValor(t) {
    const m = RE_VALOR.exec(t) || RE_SECO.exec(t); const s = (x) => (!x ? 0 : x === '+' ? 1 : -1);
    if (m) { const seco = m.length === 5 && RE_SECO.test(t); const int = seco ? m[2] : m[3]; const cent = seco ? m[3] : m[4]; const v = +`${int.replace(/[.\s]/g, '')}.${cent}`; return v > 0 ? { v, sinal: seco ? s(m[1]) || (m[4] === 'C' ? 1 : m[4] ? -1 : 0) : s(m[1]) || s(m[2]), antes: t.slice(0, m.index).trim(), duvida: false } : null; }
    const c = RE_SEMCENT.exec(t); return c ? { v: +c[3] / 100, sinal: s(c[1]) || s(c[2]), antes: t.slice(0, c.index).trim(), duvida: true } : null;
  }
  /** Data de um pedaço: { iso, so } (so: não há mais nada escrito além da data) ou null. Sem ano, vale o mais perto de hoje. */
  function lerData(t, hoje) {
    const n = raso(t).replace(/\s+/g, ' ').trim(); let d = null; let resto = n; const tira = (x) => { resto = resto.replace(x, ' '); };
    const anoDe = (m, dia, a) => { if (a) return +a < 100 ? 2000 + +a : +a; const h = +hoje.slice(0, 4); return existe(h, m, dia) && iso(h, m, dia) > addDias(hoje, 45) ? h - 1 : h; };
    let m = RE_MES.exec(n); if (m) { const mes = MESN[m[2].slice(0, 3)]; const dia = n2(m[1]); const a = anoDe(mes, dia, m[3]); if (existe(a, mes, dia)) { d = iso(a, mes, dia); tira(m[0]); } }
    if (!d && (m = RE_BARRA.exec(n))) { const a = anoDe(+m[2], +m[1], m[3]); if (existe(a, +m[2], +m[1])) { d = iso(a, +m[2], +m[1]); tira(m[0]); } }
    m = /\b(anteontem|ontem|hoje)\b/.exec(n); if (m) { if (!d) d = addDias(hoje, { hoje: 0, ontem: -1, anteontem: -2 }[m[1]]); tira(m[0]); }
    const ds = SEMN.findIndex((x) => new RegExp(`\\b${x}(-feira| feira)?\\b`).test(n)); if (ds >= 0 && !d) { let k = 1; while (diaSemana(addDias(hoje, -k)) !== ds) k++; d = addDias(hoje, -k); }
    if (!d) return null; resto = resto.replace(/\b(domingo|segunda|terca|quarta|quinta|sexta|sabado)\b/g, ' ').replace(/\b(dom|seg|ter|qua|qui|sex|sab|feira|as|a|de|em|dia)\b/g, ' ').replace(/\d{1,2}[:h]\d{2}(:\d{2})?/g, ' ').replace(/[^a-z0-9$]/g, '');
    return { iso: d, so: !resto };
  }
  const meio = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1] || 0; };
  const vivo = (c) => (c ? Math.max(...c) - Math.min(...c) : 0); // quanto a cor foge do cinza
  const texto = (t) => (t.match(/[a-zà-ú0-9]/gi) || []).length;

  /** { larg, alt, pedacos } → { tipo: 'k' | 'c' | null, itens, ref, total, topo, assinatura } */
  function interpretar({ larg, alt, pedacos, matiz = [] }, hoje) {
    const celular = alt > larg * 1.7; // tira a barra de cima e a de baixo do telefone; vale também para captura com rolagem
    let ps = pedacos.filter((p) => p.t && !(celular && (p.y1 < larg * 0.065 || p.y0 > alt - larg * 0.11))).map((p) => ({ ...p, yc: (p.y0 + p.y1) / 2, h: p.y1 - p.y0, n: raso(p.t).trim() }));
    for (const p of ps) { const v = lerValor(p.t); if (v) p.valor = v; else { const d = lerData(p.t, hoje); if (d && (d.so || texto(p.t) < 26)) p.data = d; } }
    // chute fraco do leitor, ícone lido como letra e setas não são texto
    ps = ps.filter((p) => p.valor || p.data?.so || (texto(p.t) >= 2 && p.c >= 55 && !(texto(p.t) < 4 && /[^\w\sà-ú.,*&'-]/i.test(p.t))));
    if (!ps.some((p) => p.valor)) return { tipo: null, itens: [], topo: '', matiz };
    const H = meio(ps.map((p) => p.h)) || 24; const junto = (a, b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.4 * Math.min(a.h, b.h);
    const tudo = ps.map((p) => p.n).join(' · '); const conta = (re) => (tudo.match(re) || []).length;
    const pk = conta(/cartao virtual|cartao fisico|\bfatura|melhor dia|antecipar pagamento|\bvencimento|\bfechamento|limite|parcela \d|encargos|\bcartao .{0,24}\d{4}/g); const pc = conta(/\bpix\b|\bextrato|saldo (do dia|em conta|dispon|final)|transferencia (env|rec)|compra (no )?debito|entradas e saidas|deposito|\brendeu|\brendimento/g); const tipo = pk === pc ? null : pk > pc ? 'k' : 'c';

    // abas de meses (dois ou mais valores na mesma linha, sem nome ao lado): dizem qual fatura está aberta
    let ref = null; let total = null; const fora = new Set();
    for (const p of ps) {
      if (!p.valor || fora.has(p)) continue; const lado = ps.filter((q) => q.valor && junto(p, q)); if (lado.length < 2) continue; const xs = lado.sort((a, b) => a.x0 - b.x0);
      if (ps.some((q) => !q.valor && !q.data && junto(p, q) && q.x1 < xs[0].x0 && texto(q.t) > 2)) { xs.slice(1).forEach((q) => fora.add(q)); continue; } // tabela com valor e saldo: vale o primeiro
      xs.forEach((q) => fora.add(q)); const [a, b] = [...xs].sort((x, y) => vivo(y.cor) - vivo(x.cor)); if (vivo(a.cor) < vivo(b.cor) + 40) continue;
      const rot = ps.filter((q) => !q.valor && q.y1 <= a.y0 + 4 && a.y0 - q.y1 < H * 3 && Math.abs((q.x0 + q.x1) - (a.x0 + a.x1)) < larg * 0.14).sort((x, y) => y.y1 - x.y1)[0]; const m = rot && /\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\.?\s*(?:\/|de)?\s*(\d{4}|\d{2})?/.exec(rot.n);
      if (m) { const mes = MESN[m[1]]; const h = +hoje.slice(0, 4); const an = m[2] ? (+m[2] < 100 ? 2000 + +m[2] : +m[2]) : [h - 1, h, h + 1].sort((x, y) => Math.abs(dataDe(iso(x, mes, 15)) - dataDe(hoje)) - Math.abs(dataDe(iso(y, mes, 15)) - dataDe(hoje)))[0]; ref = `${an}-${pad2(mes)}`; total = a.valor.v; }
    }
    // saldo, limite, vencimento: com o rótulo no mesmo pedaço ou na mesma linha
    for (const p of ps) {
      const r = p.valor ? raso(p.valor.antes) : p.n; if (!RE_RESUMO.test(r)) continue; const linha = ps.filter((q) => q !== p && junto(p, q)); if (/^venc/.test(r)) { const d = p.data?.iso || linha.find((q) => q.data)?.data.iso; if (d) ref = d.slice(0, 7); }
      if (p.valor || linha.some((q) => q.valor)) { const v = p.valor || linha.find((q) => q.valor).valor; if (!total && /^(total|valor total|fatura (atual|aberta|fechada))/.test(r)) total = v.v; }
      if (p.valor) fora.add(p); else if (!linha.some((q) => q.valor) || linha.every((q) => q.valor || q.data)) { fora.add(p); linha.forEach((q) => fora.add(q)); }
    }
    ps = ps.filter((p) => !fora.has(p));
    // datas: sozinha na linha é cabeçalho; ao lado de um nome é a data daquele lançamento
    const cabs = []; for (const p of ps) if (p.data?.so && !ps.some((q) => q !== p && !q.valor && !q.data?.so && junto(p, q))) { cabs.push(p); for (const q of ps) if (q.valor && junto(p, q)) q.tira = true; }
    let resto = ps.filter((p) => !cabs.includes(p) && !p.tira).sort((a, b) => a.y0 - b.y0); cabs.sort((a, b) => a.y0 - b.y0);

    // blocos: um lançamento por bloco. O espaço que separa um do outro muda em cada banco, então testo vários e fico com o que explica melhor
    const cortar = (vao) => { const out = []; let b = null; let fim = 0; for (const p of resto) { if (b && p.y0 - fim <= vao && !cabs.some((c) => c.yc > b[0].y0 && c.yc < p.yc)) { b.push(p); fim = Math.max(fim, p.y1); } else { b = [p]; fim = p.y1; out.push(b); } } return out; };
    const nota = (bs) => bs.reduce((a, b) => { const v = b.filter((p) => p.valor).length; const t = b.some((p) => !p.valor && !p.data); return a + (v === 1 ? (t ? 2 : -1.5) : v > 1 ? -v : -0.2) - (v === 1 && b.length > 7 ? 1 : 0); }, 0);
    let blocos = []; let melhor = -1e9; for (const k of [0.3, 0.5, 0.75, 1, 1.3, 1.7, 2.2, 2.8, 3.6]) { const bs = cortar(k * H); const n = nota(bs); if (n > melhor + 0.01) { melhor = n; blocos = bs; } }
    // bloco com vários valores (lista apertada): cada nome vai para o valor da mesma linha ou, se o valor vem embaixo, para o próximo
    blocos = blocos.flatMap((b) => { const vs = b.filter((p) => p.valor); if (vs.length < 2) return [b]; const lateral = vs.filter((v) => b.some((p) => !p.valor && junto(p, v) && p.x1 < v.x0)).length >= vs.length / 2; const g = vs.map((v) => [v]); for (const p of b) if (!p.valor) { let i = 0; if (lateral) vs.forEach((v, j) => { if (Math.abs(v.yc - p.yc) < Math.abs(vs[i].yc - p.yc)) i = j; }); else { i = vs.findIndex((v) => v.yc >= p.yc); if (i < 0) i = vs.length - 1; } g[i].push(p); } return g; });

    const itens = []; for (const b of blocos) {
      const v = b.find((p) => p.valor); if (!v) continue; let ts = b.filter((p) => !p.valor && !p.data?.so).sort((a, c) => a.y0 - c.y0 || a.x0 - c.x0);
      const x0 = meio(ts.map((p) => p.x0)); if (ts.length > 1) ts = ts.filter((p) => !(p.x1 - p.x0 < larg * 0.1 && texto(p.t) < 4 && p.x1 < x0)); // ícone à esquerda dos nomes
      if (v.valor.antes && texto(v.valor.antes) > 1) ts.push({ t: v.valor.antes, n: raso(v.valor.antes).trim(), y0: v.y0, x0: v.x0, h: v.h, c: v.c }); if (!ts.length) continue;
      const nomes = ts.filter((p) => !RE_ROTULO.test(p.n)); const rotulos = ts.filter((p) => RE_ROTULO.test(p.n)); const nome = nomes[0] || rotulos[0]; const junta = ts.map((p) => p.n).join(' · ');
      const propria = b.find((p) => p.data?.so)?.data.iso; const cab = [...cabs].reverse().find((c) => c.yc < v.yc); const depois = cabs.find((c) => c.yc > v.yc); const data = propria || cab?.data.iso || null; const pn = /\s\(?(\d{1,2})\/(\d{1,2})\)?$/.exec(nome.t); const pm = pn || RE_PARCELA.exec(ts.filter((p) => p !== nome || /parcela/i.test(p.t)).map((p) => p.t).join(' · ')); const [r, g, az] = v.cor || [0, 0, 0];
      let sinal = v.valor.sinal; const diz = /recebid|deposito|salario|estorno|reembolso|devolucao|rendimento|rendeu|resgat|credito em conta/.test(junta) ? 1 : /enviad|pagamento|compra|debito|saque|tarifa|boleto|aplicac|efetuad/.test(junta) ? -1 : 0; if (!sinal && tipo !== 'k') sinal = diz || (vivo(v.cor) > 45 ? (g > r && g >= az ? 1 : r > g + 40 ? -1 : 0) : 0);
      const duvida = []; if (!data) duvida.push('data'); if (v.valor.duvida || v.c < 70) duvida.push('valor'); if (nome.c < 60) duvida.push('nome'); if (!sinal && tipo !== 'k') duvida.push('sentido');
      const parcela = pm && +pm[2] > 1 && +pm[1] >= 1 && +pm[1] <= +pm[2] ? `${+pm[1]}/${+pm[2]}` : undefined;
      itens.push({ nome: pn && parcela ? nome.t.slice(0, pn.index) : nome.t, rotulo: rotulos.map((p) => p.t).filter((t) => t !== nome.t).join(' · '), valor: v.valor.v, sinal, data: data || depois?.data.iso || hoje, parcela, duvida, caixa: { x0: Math.min(...b.map((p) => p.x0)), y0: Math.min(...b.map((p) => p.y0)), x1: Math.max(...b.map((p) => p.x1)), y1: Math.max(...b.map((p) => p.y1)) } });
    }
    // jeito da tela: o mesmo app sempre dá a mesma assinatura, e o app guarda para qual conta ou cartão ela foi
    const c0 = cabs[0]; const v0 = blocos.map((b) => b.find((p) => p.valor)).find(Boolean); const forma = c0 ? c0.t.replace(/[A-ZÀ-Ú]/g, 'A').replace(/[a-zà-ú]+/g, 'a').replace(/\d+/g, '0').replace(/\s+/g, ' ') : ''; const assinatura = v0 ? [tipo || '?', forma, c0 ? Math.round((c0.x0 / larg) * 60) : '', v0.x0 > larg * 0.5 ? 'd' : 'e', vivo(v0.cor) > 60 ? 'c' : 'p'].join('|') : '';
    return { tipo, itens, ref, total, assinatura, matiz, topo: ps.filter((p) => !p.valor && p.y1 < Math.min(alt * 0.3, (cabs[0]?.y0 ?? alt) + 1)).map((p) => p.n).join(' · ') };
  }

  /** Junta prints da mesma rolagem: o que aparece no fim de um e no começo do outro conta uma vez só. */
  function juntar(listas) {
    const igual = (a, b) => Math.abs(a.valor - b.valor) < 0.005 && a.sinal === b.sinal && (a.data === b.data || a.duvida.includes('data') || b.duvida.includes('data')) && perto(a.nome, b.nome) > 0.7;
    const encaixe = (a, b) => { for (let k = Math.min(a.length, b.length); k > 0; k--) { let ok = true; for (let i = 0; i < k && ok; i++) ok = igual(a[a.length - k + i], b[i]); if (ok) return k; } return 0; }; const une = (a, b, k) => [...a.slice(0, a.length - k), ...a.slice(a.length - k).map((x, i) => (x.duvida.length > b[i].duvida.length ? b[i] : x)), ...b.slice(k)];
    const grupos = listas.filter((l) => l.length); let mudou = true;
    while (mudou) { mudou = false; for (let i = 0; i < grupos.length && !mudou; i++) for (let j = 0; j < grupos.length && !mudou; j++) if (i !== j) { const k = encaixe(grupos[i], grupos[j]); if (k) { grupos[i] = une(grupos[i], grupos[j], k); grupos.splice(j, 1); mudou = true; } } }
    return grupos.flat();
  }
  const esprem = (s) => raso(s).replace(/[^a-z0-9]/g, '');
  /** Rótulo que o banco põe antes do nome ("Pix enviado", "Compra no débito")? */
  const ehRotulo = (t) => { const n = raso(t).trim(); return RE_ROTULO.test(n) || /^(reembolso|devolucao|valor adicionado|resgate|aplicacao|recarga|credito em conta)\b/.test(n); };
  /** Quanto dois nomes se parecem, de 0 a 1, sem contar espaços, pontos e troca de letras do leitor. Abaixo de min, nem calcula. */
  function perto(a, b, min = 0) {
    a = esprem(a); b = esprem(b); if (!a || !b) return 0; if (a === b) return 1; const [c, l] = a.length < b.length ? [a, b] : [b, a]; if (c.length >= 5 && c.length > l.length * 0.6 && l.startsWith(c)) return 0.95; // nome cortado pelo banco
    if (c.length / l.length < min) return 0;
    let ant = Array.from({ length: c.length + 1 }, (_, i) => i); for (let i = 1; i <= l.length; i++) { const at = [i]; for (let j = 1; j <= c.length; j++) at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (l[i - 1] === c[j - 1] ? 0 : 1)); ant = at; } return 1 - ant[c.length] / l.length;
  }
  /** Tira o que o banco cola no nome (código da maquininha, cidade e "BRA"), a letra que sobrou de um nome cortado e acerta maiúsculas. */
  function limparNome(t) {
    let s = t.replace(/\s+/g, ' ').trim(); if (/bra?$/i.test(s)) s = s.replace(/\s*(s[aã]o paulo|sao pau\w*|osasco|barueri|franca|guarulhos|campinas|rio de ja\w*|curitiba|belo hori\w*|bras[ií]lia|florianopol\w*|porto alegre|santo andre|diadema|maua|santos|sorocaba)?\s*bra?$/i, '') || s;
    s = s.replace(/^(pg|pb|mlp|mp|ec|dl|pag|ifd|pp|paypal|htm|ebn|ebw|zig|sumup|stone|ton|iz|mercadopago|mercpago|mpago)\s*\*\s*/i, '').replace(/\s*[-–—]\s*\w?$/, '').replace(/^(.{14,})\s+\w$/, '$1').trim() || t; const letras = s.replace(/[^a-zà-ú]/gi, '');
    if (letras === letras.toUpperCase() || letras.slice(1) === letras.slice(1).toLowerCase()) s = s.toLowerCase().replace(/(^|[\s*.\-/])([a-zà-ú])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(De|Da|Do|Dos|Das|E)\b/g, (x) => x.toLowerCase()); return s[0].toUpperCase() + s.slice(1);
  }
  return { interpretar, juntar, perto, esprem, limparNome, lerValor, lerData, ehRotulo };
})();
