// Consultas ao Finanças que a IA pode fazer, iguais no Notas e no Finanças. pega() devolve {M: funções do core.js, E, C}. Só leitura; valores em reais.
const ferramentasFin = (pega) => {
  const cat = (l) => l.categoria || 'Sem categoria'; const conta = (E, id) => E.contas.find((c) => c.id === id)?.nome; const cartao = (E, id) => E.cartoes.find((c) => c.id === id)?.nome;
  return [{
    name: 'fin_resumo', rotulo: 'Lendo os totais do Finanças', description: 'Panorama das finanças: saldo hoje, por conta; totais e gastos por categoria de cada mês; faturas; economias; limites do mês; repetições; saldo previsto dos próximos meses. Comece por aqui em qualquer análise.',
    parameters: { type: 'OBJECT', properties: { meses: { type: 'INTEGER', description: 'Quantos meses para trás, além do atual (padrão 3, máximo 12)' } } },
    fazer: ({ meses = 3 }) => {
      const { M, E, C } = pega(); const h = C.hoje; const ym = M.ymDe(h); const n = Math.max(0, Math.min(12, meses)); const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
      const prev = M.saldoDiario(C, h, M.fimDoMes(M.somaMes(ym, 3))); const pior = prev.reduce((m, d) => (!m || d.saldo < m.saldo ? d : m), null);
      return { hoje: h, saldo_hoje: r2(C.contas.reduce((a, c) => a + C.saldoConta(c.id, h, true), 0)), contas: C.contas.map((c) => ({ id: c.id, nome: c.nome, saldo: C.saldoConta(c.id, h, true), limite_especial: Number(c.limite) || 0 })),
        meses: Array.from({ length: n + 1 }, (_, i) => M.somaMes(ym, i - n)).map((m) => { const t = M.totaisMes(C, m); return { mes: m, atual: m === ym, entradas: t.entradas, saidas: t.saidas, diarios: t.diarios, cartao: t.cartao, guardado: t.economias, previsto_ainda: t.previsao, sobra: t.performance, por_categoria: Object.fromEntries(M.porCategoria(C, m).map((c) => [c.categoria, c.valor])) }; }),
        faturas: C.faturas.filter((f) => f.vencimento >= M.somaMes(ym, -1) && f.vencimento <= M.fimDoMes(M.somaMes(ym, 2))).map((f) => ({ cartao: cartao(E, f.cartao_id), vencimento: f.vencimento, fechamento: f.fechamento, situacao: f.situacao, lancado: f.real, previsto: f.previsto, pago: f.pago, ...(f.deles ? { paga_por_outra_pessoa: true } : {}) })),
        economias: E.porquinhos.map((p) => ({ id: p.id, nome: p.nome, guardado: C.saldoPorquinho(p.id), meta: Number(p.meta) || null, prazo: p.data_meta || null })), limites_do_mes: E.orcamento.filter((o) => o.mes === ym && Number(o.valor) > 0).map((o) => ({ categoria: o.categoria, limite: Number(o.valor) })),
        repeticoes: E.series.filter((s) => !s.congelada && (!s.fim || s.fim >= h)).map((s) => ({ id: s.id, tipo: s.tipo, descricao: s.descricao, valor: Number(s.valor), categoria: s.categoria, frequencia: s.freq, dia: s.dia, ate: s.fim || null })),
        saldo_previsto: [1, 2, 3].map((i) => M.fimDoMes(M.somaMes(ym, i - 1))).map((d) => ({ dia: d, saldo: r2(prev.find((x) => x.data === d)?.saldo) })), menor_saldo_previsto: pior && { dia: pior.data, saldo: r2(pior.saldo) } };
    },
  }, {
    name: 'fin_lancamentos', rotulo: 'Lendo lançamentos', description: 'Lançamentos do período, com filtros opcionais. Devolve também a quantidade e a soma de todos os encontrados.',
    parameters: { type: 'OBJECT', properties: { de: { type: 'STRING', description: 'AAAA-MM-DD' }, ate: { type: 'STRING', description: 'AAAA-MM-DD' }, texto: { type: 'STRING', description: 'Parte da descrição ou observação' }, categoria: { type: 'STRING' }, sem_categoria: { type: 'BOOLEAN' }, tipo: { type: 'STRING', enum: ['entrada', 'saida', 'diario', 'cartao', 'economia', 'resgate', 'fatura', 'transferencia', 'rendimento', 'ajuste'] }, maximo: { type: 'INTEGER', description: 'Padrão 200, até 500' } }, required: ['de', 'ate'] },
    fazer: ({ de, ate, texto, categoria, sem_categoria: sem, tipo, maximo = 200 }) => {
      const { M, E, C } = pega(); const b = M.norm(texto || ''); const xs = C.todos.filter((l) => !l.virtual && !l.prevista && l.data >= de && l.data <= ate && (!tipo || l.tipo === tipo) && (!categoria || cat(l) === categoria) && (!sem || !l.categoria) && (!b || M.norm(`${l.descricao} ${l.obs || ''}`).includes(b))).sort((x, y) => (x.data < y.data ? 1 : -1));
      return { quantidade: xs.length, soma: Math.round(xs.reduce((a, l) => a + (Number(l.valor) || 0), 0) * 100) / 100, lancamentos: xs.slice(0, Math.max(1, Math.min(500, maximo))).map((l) => ({ id: l.id, data: l.data, tipo: l.tipo, valor: Number(l.valor), descricao: l.descricao, categoria: l.categoria || null, ...(l.cartao_id ? { cartao: cartao(E, l.cartao_id) } : l.conta_id ? { conta: conta(E, l.conta_id) } : {}), ...(l.parcela ? { parcela: l.parcela } : {}), ...(l.serie_id ? { repeticao: l.serie_id } : {}), ...(l.tags?.length ? { tags: l.tags } : {}), ...(l.obs ? { obs: l.obs } : {}), ...(l.tipo === 'cartao' ? {} : { pago: !!l.pago }), ...(l._deles ? { pago_por_outra_pessoa: true } : {}) })) };
    },
  }];
};
