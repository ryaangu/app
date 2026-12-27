// =====================================================================================
//  Notas: valores do Finanças, só para ler. Usa o motor dele (core.js) dentro de uma função própria, para os nomes não se misturarem.
//  Os valores são calculados na hora e nunca vão para o notas.json: lá fica só a ligação (f:saldo, f:pq:<id>, f:cat:<nome>...).
// =====================================================================================
const FinMotor = () => {
/*__CORE__*/
  return { normalizar, juntar, materializar, calcular, totaisMes, porCategoria, saldoDiario, livrePorDia, hojeISO, ymDe, fimDoMes, somaMes, norm };
};
const Fin = {
  M: null, E: null, C: null, dia: null, estado: '', viu: 0,
  /** Lê o que está neste aparelho e, com o OneDrive ligado, junta com o arquivo (no máximo a cada 10 min). Nada é gravado. */
  async carregar(forcar) {
    if (this.estado === 'trab') return; const antes = this.estado; this.estado = 'trab'; let E = null;
    try {
      this.M ||= FinMotor(); const local = await BancoLogin.ler('estado'); if (local?.lancamentos) E = this.M.normalizar(clone(local));
      this.calcular(E); if (E && antes !== 'ok') this.avisar();
      if (Nuvem.ativo() && navigator.onLine && (forcar || Date.now() - this.viu > 600000)) {
        this.viu = Date.now(); const r = await Nuvem.lerTexto(Nuvem.cfg.caminho || 'financas.json'); const d = r?.texto.trim() ? JSON.parse(r.texto) : null;
        if (d?.app === 'financas') this.nuvem = d;
      }
      if (this.nuvem) { E = E ? this.M.juntar(E, clone(this.nuvem)) : this.M.normalizar(clone(this.nuvem)); this.calcular(E); }
    } catch { /* fica com o que já tinha */ }
    this.estado = this.C ? 'ok' : 'vazio'; this.avisar();
  },
  calcular(E) { if (!E) return; const h = hojeISO(); this.M.materializar(E, h); this.E = E; this.C = this.M.calcular(E, h); this.dia = h; },
  avisar() { if (!pilha.length && !A.pegando) render(); else setTimeout(() => this.avisar(), 600); },
  pronto() { if (!this.estado || (this.dia && this.dia !== hojeISO() && this.estado === 'ok')) this.carregar(); return !!this.C; },
  /** Tudo o que dá para ligar: [{ref, nome, sub}] */
  lista() {
    if (!this.pronto()) return []; const E = this.E; const ym = hojeISO().slice(0, 7); const cats = new Set([...this.M.porCategoria(this.C, ym).map((c) => c.categoria), ...E.orcamento.filter((o) => o.mes === ym).map((o) => o.categoria)]); cats.delete('Sem categoria');
    return [['saldo'], ['guardado'], ['total'], ['fim'], ['livre'], ['entrou'], ['gastou'], ['guardou'], ['div'], ...this.aReceber().slice(0, 8).map((l) => ['lan', l.id]), ...E.porquinhos.filter((p) => !p.arquivado).map((p) => ['pq', p.id]), ...[...cats].map((c) => ['cat', c]), ...E.cartoes.filter((c) => c.ativo !== false).map((c) => ['fat', c.id])]
      .map((r) => { const ref = `f:${r.join(':')}`; return { ref, ...this.medir(ref) }; }).filter((x) => x.nome);
  },
  /** Entradas lançadas para a frente, fora das repetições (PLR, 13º, restituição). */
  aReceber() { const h = hojeISO(); return this.C ? this.C.todos.filter((l) => l.tipo === 'entrada' && !l._pago && !l.virtual && !l.prevista && !l.serie_id && !l._deles && !l.congelado && l.data >= h).sort((a, b) => (a.data < b.data ? -1 : 1)) : []; },
  /** O que falta pagar dos cartões: faturas em aberto e parcelas que ainda vão cair. Fora: previsão, assinatura que ainda não aconteceu e cartão que outra pessoa paga. */
  dividas() { const h = hojeISO(); let v = 0; let parc = 0; let ate = null; for (const f of this.C.faturas) { if (f.deles) continue; const ls = f.compras.filter((l) => !l.prevista && !l.virtual && (!l.serie_id || l.data <= h)); const soma = (xs) => xs.reduce((a, l) => a + (Number(l.valor) || 0), 0); const x = soma(ls) - f.pago; if (x > 0.004) { v += x; parc += Math.max(0, Math.min(x, soma(ls.filter((l) => l.parcela || l.grupo)))); if (!ate || f.ref > ate) ate = f.ref; } } return { v: Math.round(v * 100) / 100, parc: Math.round(parc * 100) / 100, ate }; },
  /** {nome, sub, v, alvo, prazo, teto, tela} ou null, se não existe mais. */
  medir(ref) {
    const { C, E, M } = this; const [, k, ...r] = ref.split(':'); const id = r.join(':'); const h = hojeISO(); const ym = h.slice(0, 7); const mes = MESES_LONGOS[+ym.slice(5) - 1];
    const saldo = () => C.contas.reduce((a, c) => a + C.saldoConta(c.id, h, true), 0); const pqs = () => E.porquinhos.filter((p) => !p.arquivado).reduce((a, p) => a + C.saldoPorquinho(p.id), 0); const T = () => M.totaisMes(C, ym);
    switch (k) {
      case 'saldo': return { nome: 'Saldo hoje', sub: 'Contas', v: saldo(), tela: 'saldos' };
      case 'guardado': return { nome: 'Total guardado', sub: 'Economias', v: pqs(), tela: 'economias' };
      case 'total': return { nome: 'Saldo e economias', sub: 'Contas e economias', v: saldo() + pqs(), tela: 'saldos' };
      case 'fim': return { nome: `Saldo no fim de ${mes}`, sub: 'Previsto', v: M.saldoDiario(C, h, M.fimDoMes(ym)).at(-1)?.saldo || 0, tela: 'saldos' };
      case 'livre': return { nome: 'Livre por dia', sub: 'Até o fim do mês', v: M.livrePorDia(C).valor, tela: 'saldos' };
      case 'entrou': return { nome: `Entrou em ${mes}`, sub: 'Totais', v: T().recebido, tela: 'totais' };
      case 'gastou': { const t = T(); return { nome: `Gastos de ${mes}`, sub: 'Totais', v: t.saidas + t.diarios + t.cartao, teto: true, tela: 'totais' }; }
      case 'guardou': { const t = T(); const pos = t.aplicado - t.aGuardar; const tirou = pos - t.guardado; return { nome: `Guardado em ${mes}`, sub: 'Totais', v: t.guardado, tela: 'economias', ...(t.guardado < -0.004 ? { pre: 'Tirou', pos: 'das economias, a mais do que guardou' } : {}), det: tirou > 0.004 ? [['Guardou', pos], ['Resgatou', tirou]] : null }; }
      case 'div': { const d = this.dividas(); return { nome: 'Dívidas nos cartões', sub: d.ate ? `${valorCom(d.parc, 'R$')} em parcelas, até ${MESES_LONGOS[+d.ate.slice(5) - 1]}${d.ate.slice(0, 4) === h.slice(0, 4) ? '' : ` de ${d.ate.slice(0, 4)}`}` : 'Nada em aberto', det: d.ate ? [['Parcelas que faltam', d.parc], ['Compras à vista e assinaturas ainda não pagas', d.v - d.parc]] : null, v: d.v, menos: true, tela: 'cartoes' }; }
      case 'lan': { const l = C.todos.find((x) => x.id === id && !x.cancelado); return l ? { nome: l.descricao || 'Entrada', sub: `${l._pago ? 'Recebido em' : 'Previsto para'} ${ddmm(l.data)}/${l.data.slice(0, 4)}`, v: Number(l.valor) || 0, tela: 'saldos' } : null; }
      case 'pq': { const p = E.porquinhos.find((x) => x.id === id); return p ? { nome: p.nome, sub: 'Economias', v: C.saldoPorquinho(id), alvo: Number(p.meta) || null, prazo: p.data_meta || null, tela: 'economias' } : null; }
      case 'cat': return { nome: id, sub: `Gasto em ${mes}`, v: M.porCategoria(C, ym).find((c) => c.categoria === id)?.valor || 0, alvo: Number(E.orcamento.find((o) => o.mes === ym && o.categoria === id)?.valor) || null, teto: true, tela: 'orcamento' };
      case 'fat': { const c = E.cartoes.find((x) => x.id === id); const f = c && C.faturas.find((x) => x.cartao_id === id && x.situacao === 'aberta'); return c ? { nome: `Fatura ${c.nome}`, sub: 'Aberta', v: f?.real || 0, teto: true, tela: 'cartoes' } : null; }
      default: return null;
    }
  },
};
/** O mesmo olho do Finanças: escondeu lá, esconde aqui. */
const Olho = { get on() { try { return localStorage.getItem('fin:oculto') === '1'; } catch { return false; } }, trocar() { try { localStorage.setItem('fin:oculto', this.on ? '' : '1'); } catch { /* */ } render(); } };
