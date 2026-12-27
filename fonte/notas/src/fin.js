// =====================================================================================
//  Notas: valores do Finanças, só para ler. Usa o motor dele (core.js) dentro de uma função própria, para os nomes não se misturarem.
//  Os valores são calculados na hora e nunca vão para o notas.json: lá fica só a ligação (f:saldo, f:pq:<id>, f:cat:<nome>...).
// =====================================================================================
const FinMotor = () => {
/*__CORE__*/
  return { normalizar, juntar, materializar, calcular, totaisMes, porCategoria, saldoDiario, livrePorDia, socorroAutomatico, agendadoPorquinhos, hojeISO, ymDe, fimDoMes, somaMes, norm };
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
  calcular(E) { if (!E) return; const h = hojeISO(); this.M.materializar(E, h); this.E = E; this.dia = h;
    // o mesmo que recalcular(), no app.js do Finanças: sem previsões e, só se ligado aqui, com o plano de socorro
    const semPrev = (x) => ({ ...x, config: { ...x.config, previsao_diario: 'nenhuma', previsao_cartao: false, orcamento_na_projecao: false } }); let base = E; this.plano = [];
    if (E.config?.socorro?.auto) { this.plano = this.M.socorroAutomatico(this.M.calcular(Visao.soReal ? semPrev(E) : E, h)); for (const l of this.plano) { l._dia = l.data; l._pago = false; l._atrasado = false; } if (Visao.soc && this.plano.length) base = { ...E, lancamentos: [...E.lancamentos, ...this.plano] }; }
    this.C = this.M.calcular(Visao.soReal ? semPrev(base) : base, h); },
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
  /** Meses com algo agendado nos porquinhos: ref f:guardado (todos) ou f:pq:<id>. */
  agendado(ref) { const ids = ref === 'f:guardado' ? this.E.porquinhos.filter((p) => !p.arquivado).map((p) => p.id) : ref?.startsWith('f:pq:') ? [ref.slice(5)] : []; return ids.length ? this.M.agendadoPorquinhos(this.C, ids) : []; },
  /** O que ainda vai ser guardado (ou tirado) num mês, com "valores a guardar" ligado. */
  aGuardar(ym) { return (Visao.ag && this.agendado('f:guardado').find((g) => g.ym === ym)) || { v: 0, ls: [] }; },
  /** "mais R$ X em janeiro", com "valores a guardar" ligado. */
  textoAgendado(ref) { const g = Visao.ag && this.agendado(ref)[0]; return g ? `${g.v < 0 ? 'menos' : 'mais'} ${valorCom(Math.abs(g.v), 'R$')} em ${MESES_LONGOS[+g.ym.slice(5) - 1]}` : ''; },
  /** Dívida = só compra parcelada: as parcelas que ainda não foram pagas, por fatura. Fora: compra à vista, assinatura, previsão e cartão que outra pessoa paga. Fatura paga em parte: vale o que resta dela, até o valor das parcelas. */
  dividas() {
    const cent = (n) => Math.round(n * 100) / 100; const soma = (xs) => xs.reduce((a, l) => a + (Number(l.valor) || 0), 0); const h = hojeISO();
    const fs = this.C.faturas.filter((f) => !f.deles).map((f) => { const ls = f.compras.filter((l) => !l.prevista && !l.virtual && (!l.serie_id || l.data <= h)); const ps = ls.filter((l) => !l.serie_id && (l.parcela || l.grupo)); return { f, ls: ps, v: cent(Math.max(0, Math.min(soma(ls) - f.pago, soma(ps)))) }; }).filter((x) => x.v > 0.004);
    return { v: cent(fs.reduce((a, x) => a + x.v, 0)), ate: fs.reduce((a, x) => (!a || x.f.ref > a ? x.f.ref : a), null), fs };
  },
  /** {nome, sub, v, alvo, prazo, teto, tela} ou null, se não existe mais. */
  medir(ref) {
    const { C, E, M } = this; const [, k, ...r] = ref.split(':'); const id = r.join(':'); const h = hojeISO(); const ym = h.slice(0, 7); const mes = MESES_LONGOS[+ym.slice(5) - 1];
    const saldo = () => C.contas.reduce((a, c) => a + C.saldoConta(c.id, h, true), 0); const pqs = () => E.porquinhos.filter((p) => !p.arquivado).reduce((a, p) => a + C.saldoPorquinho(p.id), 0); const T = () => M.totaisMes(C, ym);
    switch (k) {
      case 'saldo': return { nome: 'Saldo hoje', sub: 'Contas', v: saldo(), tela: 'saldos' };
      case 'guardado': return { nome: 'Total guardado', sub: 'Economias', mais: this.textoAgendado(ref), v: pqs(), tela: 'economias' };
      case 'total': return { nome: 'Saldo e economias', sub: 'Contas e economias', v: saldo() + pqs(), tela: 'saldos' };
      case 'fim': return { nome: `Saldo no fim de ${mes}`, sub: Visao.nome([ref]), v: M.saldoDiario(C, h, M.fimDoMes(ym)).at(-1)?.saldo || 0, tela: 'saldos' };
      case 'livre': return { nome: 'Livre por dia', sub: Visao.nome([ref]), v: M.livrePorDia(C).valor, tela: 'saldos' };
      case 'entrou': return { nome: `Entrou em ${mes}`, sub: 'Totais', v: T().recebido, tela: 'totais' };
      case 'gastou': { const t = T(); return { nome: `Gastos de ${mes}`, sub: 'Totais', v: t.saidas + t.diarios + t.cartao, teto: true, tela: 'totais' }; }
      case 'guardou': { const t = T(); const pos = t.aplicado - t.aGuardar; const tirou = pos - t.guardado; const ag = this.aGuardar(ym); const v = Math.round((t.guardado + ag.v) * 100) / 100; const falta = ag.ls.length > 0; return { nome: `Guardado em ${mes}`, sub: 'Totais', v, tela: 'economias', ...(v < -0.004 ? { pre: 'Tirou', pos: `das economias, a mais do que ${falta ? 'guarda no mês' : 'guardou'}` } : {}), ...(falta ? { mais: `já contando ${valorCom(Math.abs(ag.v), 'R$')} a ${ag.v < 0 ? 'resgatar' : 'guardar'}` } : {}), det: tirou > 0.004 || falta ? [['Guardou', pos], ...(tirou > 0.004 ? [['Resgatou', tirou]] : []), ...(falta ? [[ag.v < 0 ? 'Ainda vai resgatar' : 'Ainda vai guardar', Math.abs(ag.v)]] : [])] : null }; }
      case 'div': { const d = this.dividas(); return { nome: 'Parcelas a pagar', sub: d.ate ? `Parcelas até ${MESES_LONGOS[+d.ate.slice(5) - 1]}${d.ate.slice(0, 4) === h.slice(0, 4) ? '' : ` de ${d.ate.slice(0, 4)}`}` : 'Nenhuma parcela em aberto', v: d.v, menos: true, tela: 'cartoes' }; }
      case 'lan': { const l = C.todos.find((x) => x.id === id && !x.cancelado); return l ? { nome: l.descricao || 'Entrada', sub: `${l._pago ? 'Recebido em' : 'Previsto para'} ${ddmm(l.data)}/${l.data.slice(0, 4)}`, v: Number(l.valor) || 0, tela: 'saldos' } : null; }
      case 'pq': { const p = E.porquinhos.find((x) => x.id === id); return p ? { nome: p.nome, sub: 'Economias', mais: this.textoAgendado(ref), v: C.saldoPorquinho(id), alvo: Number(p.meta) || null, prazo: p.data_meta || null, tela: 'economias' } : null; }
      case 'cat': return { nome: id, sub: `Gasto em ${mes}`, v: M.porCategoria(C, ym).find((c) => c.categoria === id)?.valor || 0, alvo: Number(E.orcamento.find((o) => o.mes === ym && o.categoria === id)?.valor) || null, teto: true, tela: 'orcamento' };
      case 'fat': { const c = E.cartoes.find((x) => x.id === id); const f = c && C.faturas.find((x) => x.cartao_id === id && x.situacao === 'aberta'); return c ? { nome: `Fatura ${c.nome}`, sub: 'Aberta', v: f?.real || 0, teto: true, tela: 'cartoes' } : null; }
      default: return null;
    }
  },
};
/** A linha de visão do Finanças. Três escolhas independentes, as duas primeiras guardadas e iguais nos dois módulos, neste aparelho:
    previsões (estimativa do que se costuma gastar) ou só o lançado; valores a guardar (o agendado nos porquinhos); e o socorro, que não é guardado, como lá.
    Cada uma só é oferecida onde muda algum número: refs são as ligações que estão na tela. */
const Visao = {
  soc: false, refs: [], get soReal() { try { return localStorage.getItem('fin:soReal') === '1'; } catch { return false; } }, get ag() { try { return localStorage.getItem('fin:aGuardar') !== '0'; } catch { return true; } },
  itens(refs = this.refs) {
    const frente = refs.some((r) => ['f:fim', 'f:livre'].includes(r)); const pq = !!Fin.C && refs.some((r) => !!r && (['f:guardado', 'f:guardou'].includes(r) || r.startsWith('f:pq:')) && Fin.agendado(r === 'f:guardou' ? 'f:guardado' : r).length > 0);
    return [...(frente ? [['prev', 'com previsões', !this.soReal], ['real', 'só o lançado', this.soReal]] : []), ...(pq ? [['ag', 'com valores a guardar', this.ag]] : []), ...(frente && Fin.plano?.length ? [['soc', 'com o socorro', this.soc]] : [])];
  },
  nome(refs) { const xs = this.itens(refs); return xs.filter((x) => x[2]).map((x) => (x[0] === 'ag' && xs.length > 1 ? 'a guardar' : x[1])).join(' · ') || (xs.length ? 'sem valores a guardar' : ''); },
  mudar(k) { if (k === 'soc') this.soc = !this.soc; else try { if (k === 'ag') localStorage.setItem('fin:aGuardar', this.ag ? '0' : '1'); else localStorage.setItem('fin:soReal', k === 'real' ? '1' : ''); } catch { /* */ } Fin.calcular(Fin.E); render(); },
  botao(refs) { this.refs = refs; const xs = Fin.C ? this.itens() : []; return xs.length ? `<div class="vs-l"><button type="button" class="vs-bt${xs.some(([k, , on]) => (k === 'real' || k === 'soc') && on) ? ' on' : ''}" data-a="visao" aria-haspopup="menu">${ic('ajustes')}<span>${this.nome()}</span>${ic('baixo')}</button></div>` : ''; },
};
/** O mesmo olho do Finanças: escondeu lá, esconde aqui. */
const Olho = { get on() { try { return localStorage.getItem('fin:oculto') === '1'; } catch { return false; } }, trocar() { try { localStorage.setItem('fin:oculto', this.on ? '' : '1'); } catch { /* */ } render(); } };
