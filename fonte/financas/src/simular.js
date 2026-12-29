// =====================================================================================
//  Finanças: "posso comprar?". Testa um ou vários gastos (de uma vez, parcelados ou que se repetem) sem gravar: o resultado na janela e a prévia no app inteiro, com todas as telas já com eles dentro
//  A conta da janela, a prévia e o "lançar" usam a mesma porItens (core.js): o que se viu é o que entra
// =====================================================================================
const espSim = (ms) => new Promise((ok) => setTimeout(ok, ms));
const quandoSim = (s) => (s.freq === 'parcelado' ? `${s.parcelas}x` : s.freq === 'nao' ? ddmmA(s.data || A.hoje) : FREQS.find(([k]) => k === s.freq)?.[1] || '');
const nomeSim = (s) => s.descricao || s.categoria || 'Sem nome';
/** p: {valor, descricao, forma, parcelas, freq, data} para começar preenchido, ou {itens} para voltar da prévia. */
function abrirSimular(p = {}) {
  if (A.simula) { Simula.voltar(); return; } if (A.previa) { toast('Saia da prévia antes'); return; }
  const E = A.E; const cartoes = E.cartoes.filter((c) => c.ativo !== false); const contas = E.contas.filter((c) => c.ativo !== false);
  const novo = (x = {}) => ({ id: uid('L'), valor: '', descricao: '', forma: 'diario', conta_id: A.C.principal, freq: 'nao', parcelas: 2, modo: 'total', data: A.hoje, ate: '', categoria: null, ...x });
  let itens = (p.itens || []).map((x) => ({ ...x })); let s = itens.length ? itens.pop() : novo({ valor: p.valor || '', descricao: p.descricao || '', ...(p.forma ? { forma: p.forma } : {}), ...(p.data ? { data: p.data } : {}), freq: p.freq || (p.parcelas > 1 ? 'parcelado' : 'nao'), ...(p.parcelas > 1 ? { parcelas: p.parcelas, modo: p.modoParc || 'total' } : {}) });
  const formas = [['diario', 'à vista (diário)'], ['saida', 'boleto ou Pix (saída)'], ...cartoes.map((c) => ['k:' + c.id, /cart/i.test(c.nome) ? c.nome : 'cartão ' + c.nome])]; const sel = (k, xs) => `<select data-s="${k}">${xs.map(([v, r]) => `<option value="${esc(v)}"${v === s[k] ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>`;
  const linha = (i, rot, dentro, cls = '') => `<label class="campo ${cls}">${ic(i)}<span class="rot">${rot}</span><span class="esp"></span>${dentro}</label>`;
  const el = abrirCamada('<div class="sim"><div class="sim-l"></div><div class="sim-f"></div><div class="sim-res" aria-live="polite"></div><div class="form-pe sim-pe"><button type="button" class="btn largo" data-ver disabled>ver no app</button><button type="button" class="btn largo salvar" data-lancar disabled>lançar</button></div></div>', { titulo: 'posso comprar?', ajuda: 'Testa gastos sem gravar nada. Pode ser uma compra, um parcelado ou algo que se repete todo mês. "Juntar outro" soma mais de um no mesmo teste. "Ver no app" mostra todas as telas como se já estivesse lançado. Só "lançar" grava, e dá para desfazer.' });
  const res = el.querySelector('.sim-res'); const num = (x) => Math.max(0, lerNumero(x.valor) || 0); const vale = (x) => num(x) > 0; const todos = () => [...itens, s].filter(vale).map((x) => ({ ...x, valor: num(x), categoria: x.categoria || sugestaoPorDescricao(E, x.descricao || '')?.categoria || null }));
  const ler = () => el.querySelectorAll('.sim-f [data-s]').forEach((i) => { s[i.dataset.s] = i.dataset.s === 'parcelas' ? Math.max(2, Math.min(72, Math.round(Number(i.value) || 2))) : i.value; });
  const campos = () => {
    const rep = !['nao', 'parcelado'].includes(s.freq); const cartao = s.forma.startsWith('k:'); const cat = s.categoria || sugestaoPorDescricao(E, s.descricao || '')?.categoria;
    el.querySelector('.sim-l').innerHTML = itens.length ? `<div class="lista">${itens.map((x, i) => `<div class="item sim-i"><button type="button" class="sim-e" data-i="${i}"><span class="tx"><b>${esc(nomeSim(x))}</b><small>${esc(quandoSim(x))}</small></span><span class="vl">${brl(num(x))}</span></button><button type="button" class="ib" data-tira="${i}" aria-label="Tirar ${esc(nomeSim(x))}">${ic('fechar')}</button></div>`).join('')}</div>` : '';
    el.querySelector('.sim-f').innerHTML = `<div class="valor"><span>R$</span><input data-s="valor" inputmode="decimal" placeholder="0,00" value="${esc(typeof s.valor === 'number' ? fmtNum.format(s.valor) : s.valor)}" aria-label="Valor"></div>
      <label class="campo">${ic('lapis')}<input data-s="descricao" placeholder="o que é" value="${esc(s.descricao)}" autocomplete="off"></label>
      ${linha('conta', 'como', sel('forma', formas))}${contas.length > 1 && !cartao ? linha('banco', 'conta', sel('conta_id', contas.map((c) => [c.id, c.nome]))) : ''}
      ${linha('repete', 'repete', sel('freq', [['nao', 'só uma vez'], ['parcelado', 'parcelado'], ...FREQS]))}
      ${s.freq === 'parcelado' ? linha('repete', 'parcelas', `<input data-s="parcelas" type="number" min="2" max="72" value="${s.parcelas}" class="num-curto">`) + linha('cifrao', 'o valor é', sel('modo', [['total', 'o total'], ['parcela', 'de cada parcela']])) : ''}
      ${linha('cal', rep ? 'começa em' : 'quando', `<input type="date" data-s="data" value="${s.data}">`)}${rep ? linha('cal', 'até (opcional)', `<input type="date" data-s="ate" value="${s.ate || ''}">`) : ''}
      <button type="button" class="campo sim-c" data-cat>${ic(cat ? visualCat(cat).ic : 'tag')}<span class="rot">categoria</span><span class="esp"></span><span>${esc(cat || 'escolher')}</span></button>
      <button type="button" class="link-p sim-m" data-mais hidden>${ic('mais')} juntar outro</button>`;
  };
  const calc = () => {
    const xs = todos(); el.querySelectorAll('.sim-pe button').forEach((b) => { b.disabled = !xs.length; }); el.querySelector('[data-mais]').hidden = !vale(s); el.querySelector('[data-lancar]').textContent = xs.length > 1 ? `lançar os ${xs.length}` : 'lançar';
    if (!xs.length) { res.innerHTML = '<p class="txt">Digite o valor para ver o impacto no seu saldo.</p>'; return; }
    const r = simular(A.C, xs); const um = xs.length === 1; const isso = um ? 'isso' : 'esses gastos';
    const V = { cabe: ['pos', 'ok', 'Cabe'], aperta: ['av', 'alerta', 'Cabe, mas aperta'], limite: ['av', 'banco', 'Cabe usando o limite'], nao: ['neg', 'alerta', 'Não cabe agora'], 'ja-negativo': ['neg', 'alerta', 'Não cabe agora'] }[r.nivel];
    const frase = {
      cabe: () => `O menor saldo dos próximos ${r.meses} meses fica em <b>${brl(r.depois.menor.saldo)}</b> (${ddmmA(r.depois.menor.data)}), acima do colchão de ${brl(r.colchao)}.`,
      aperta: () => `O saldo não fica negativo, mas fica abaixo do colchão de ${brl(r.colchao)} a partir de ${ddmmA(r.depois.abaixo.data)}. Menor saldo: <b>${brl(r.depois.menor.saldo)}</b> em ${ddmmA(r.depois.menor.data)}.`,
      limite: () => `O saldo fica negativo em <b>${ddmmA(r.depois.neg.data)}</b>, mas dentro do limite da conta: usa até <b>${brl(-r.depois.menor.saldo)}</b> de ${brl(r.limite)} (${ddmmA(r.depois.menor.data)}). Com juros enquanto estiver negativo.`,
      nao: () => (r.limite ? `O saldo passa do limite da conta em <b>${ddmmA(r.depois.estoura.data)}</b> e chega a ${brl(r.depois.menor.saldo)} em ${ddmmA(r.depois.menor.data)} (limite de ${brl(r.limite)}).` : `O saldo fica negativo em <b>${ddmmA(r.depois.neg.data)}</b> e chega a ${brl(r.depois.menor.saldo)} em ${ddmmA(r.depois.menor.data)}.`),
      'ja-negativo': () => `Mesmo sem ${isso} o saldo já ${r.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmmA((r.antes.estoura || r.antes.neg).data)}. Com ${isso}, o pior saldo vai de ${brl(r.antes.menor.saldo)} para <b>${brl(r.depois.menor.saldo)}</b>${r.depois.neg && r.depois.neg.data < r.antes.neg.data ? ` e o negativo chega antes, em ${ddmmA(r.depois.neg.data)}` : ''}.`,
    }[r.nivel]();
    const parc = um && xs[0].freq === 'parcelado' && partesSim(xs[0]); const fixo = xs.some((x) => !['nao', 'parcelado'].includes(x.freq)); const l = (b, sm, v) => `<div class="item"><span class="tx"><b>${b}</b><small>${sm}</small></span><span class="vl">${v}</span></div>`;
    res.innerHTML = `<div class="veredito ${V[0]}"><span class="ico">${ic(V[1])}</span><span><b>${V[2]}</b>${frase}</span></div>
      <div class="lista">
        ${parc ? l(`${parc.length}× de ${brl(parc[0])}`, xs[0].forma.startsWith('k:') ? 'nas próximas faturas' : 'uma por mês', brl(r.total)) : ''}
        ${fixo || !um ? l('total', 'nos próximos 12 meses', `<b>${brl(r.ano)}</b>`) : ''}
        ${l('menor saldo', `próximos ${r.meses} meses`, `<small class="mut">${brl(r.antes.menor.saldo)} →</small> <b class="${corSaldo(r.depois.menor.saldo)}">${brl(r.depois.menor.saldo)}</b>`)}
        ${l('respiro', 'quanto daria para guardar', `<small class="mut">${brl(r.antes.respiro)} →</small> <b>${brl(r.depois.respiro)}</b>`)}
        ${r.quando ? l('quando cabe', 'à vista, sem ficar abaixo do colchão', `<b class="pos">${ddmmA(r.quando)}</b>`) : ''}
      </div>
      ${graficoPrevisto('simular', r.depois.serie.filter((d) => d.data <= addMeses(A.hoje, 6)), { movimentos: false })}`;
  };
  const tudo = () => { campos(); calc(); }; let tm = null;
  el.addEventListener('input', (e) => { if (!e.target.dataset.s) return; clearTimeout(tm); tm = setTimeout(() => { ler(); calc(); }, 250); });
  el.addEventListener('change', (e) => { const k = e.target.dataset.s; if (!k) return; clearTimeout(tm); ler(); if (['forma', 'freq', 'descricao'].includes(k)) tudo(); else calc(); });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return; const d = b.dataset; const seu = ['mais', 'i', 'tira', 'cat', 'ver', 'lancar'].some((k) => k in d); if (!seu) return; clearTimeout(tm); ler();
    if ('mais' in d) { itens.push(s); s = novo({ forma: s.forma, conta_id: s.conta_id }); tudo(); el.querySelector('[data-s=valor]').focus(); }
    else if ('i' in d) { const [x] = itens.splice(+d.i, 1); if (vale(s)) itens.push(s); s = x; tudo(); }
    else if ('tira' in d) { itens.splice(+d.tira, 1); tudo(); }
    else if ('cat' in d) { const r = await escolherCategoria({ tipo: 'saida', categoria: s.categoria }); if (r) { s.categoria = r.categoria; tudo(); } }
    else if ('ver' in d) Simula.ver(todos()); else { const xs = todos(); if (xs.some((x) => !x.descricao.trim())) { toast('Dê um nome antes de lançar'); el.querySelector('[data-s=descricao]').focus(); return; } fecharCamada(); await Simula.lancar(xs); }
  });
  tudo(); setTimeout(() => el.querySelector('[data-s=valor]')?.focus(), 60);
}
const Simula = {
  /** Mostra o app inteiro como ficaria. O estado real fica em A.real, como na prévia da IA: gravar e sincronizar ficam travados. */
  async ver(itens) {
    if (A.previa) return; if (A.sincEmCurso || A.sinc.estado === 'trab') { toast('Sincronizando. Tente em um instante'); return; } while (pilha.length) { fecharCamada(); await espSim(40); } await espSim(60); if (A.previa) return;
    this.antes = A.C; A.real = A.E; A.E = normalizar(copiaE(A.E)); A.previa = porItens(A.E, itens, A.hoje, A.C.principal).map((x) => x.id); A.simula = itens; A.antesPrevia = { hash: location.hash, y: scrollY, n: history.state?.n, ui: JSON.parse(JSON.stringify({ ...A.ui, sel: undefined })) }; A.ui.sel = null; A.ui.mes = [ymDe(A.hoje), ymDe(itens.map((x) => x.data || A.hoje).sort()[0])].sort()[1]; // abre no primeiro mês que muda
    if (!['saldos', 'horizonte', 'totais', 'cartoes', 'lancamentos'].includes(rota())) history.replaceState(history.state, '', '#saldos'); recalcular(); render(); scrollTo(0, 0);
  },
  /** Faixa da prévia, refeita a cada desenho: acompanha o mês em vista. */
  barra() {
    const itens = A.simula; if (!itens) return; let b = document.querySelector('.sim-pv'); if (!b) { b = document.createElement('div'); b.className = 'ia-pv sim-pv'; b.setAttribute('role', 'status'); document.body.appendChild(b); document.body.classList.add('com-previa'); b.addEventListener('click', (e) => { const d = e.target.closest('button')?.dataset; if (!d) return; if (d.m) { const x = somaMes(A.ui.mes, +d.m); A.ui.mes = x < ymDe(A.hoje) ? ymDe(A.hoje) : x; render(); document.querySelector(`.sim-pv [data-m="${d.m}"]`)?.focus({ preventScroll: true }); } else if ('volta' in d) this.voltar(); else if ('sai' in d) this.sair(); else if ('lanca' in d) this.lancarDaqui(); }); }
    const fim = addMeses(A.hoje, 12); const menor = (C) => saldoDiario(C, A.hoje, fim).reduce((m, x) => (x.saldo < m.saldo ? x : m)); const m0 = menor(this.antes); const m1 = menor(A.C); const mes = A.ui.mes >= ymDe(A.hoje) ? A.ui.mes : ymDe(A.hoje); const f = fimDoMes(mes); const noFim = (C) => saldoDiario(C, A.hoje, f).at(-1).saldo; const par = (rot, a, z) => `<span><small>${rot}</small><i>${brl(a)}</i> → <b class="${corSaldo(z)}">${brl(z)}</b></span>`;
    b.innerHTML = `<div class="ia-px"><div class="ia-tt"><b>${esc(itens.length > 2 ? `${itens.length} gastos em teste` : itens.map((x) => `${nomeSim(x)}, ${quandoSim(x)}`).join(' + '))}</b><button type="button" class="ib" data-sai aria-label="Sair da prévia">${ic('fechar')}</button></div><div class="sim-n"><button type="button" class="ib" data-m="-1" aria-label="Mês anterior"${mes <= ymDe(A.hoje) ? ' disabled' : ''}>${ic('esq')}</button>${par(`fim de ${mesCurto(mes)}`, noFim(this.antes), noFim(A.C))}<button type="button" class="ib" data-m="1" aria-label="Próximo mês"${mes >= ymDe(fim) ? ' disabled' : ''}>${ic('dir')}</button></div><small>${Math.abs(m0.saldo - m1.saldo) < 0.005 ? `Prévia, nada gravado. O menor saldo em 12 meses não muda: ${brl(m1.saldo)}` : `Prévia, nada gravado. Menor saldo em 12 meses: ${brl(m0.saldo)} → <b class="${corSaldo(m1.saldo)}">${brl(m1.saldo)}</b>`}</small></div><div class="ia-pb"><button type="button" class="btn" data-volta>Mudar</button><button type="button" class="btn pri" data-lanca>Lançar</button></div>`;
    document.body.style.setProperty('--previa', `${b.offsetHeight + 24}px`);
  },
  sair() { const xs = A.simula; if (!xs) return null; A.simula = null; this.antes = null; document.querySelector('.sim-pv')?.remove(); document.body.classList.remove('com-previa'); document.body.style.removeProperty('--previa'); MODULO_IA.sairPrevia(); return xs; },
  voltar() { const itens = this.sair(); if (itens) setTimeout(() => abrirSimular({ itens }), 60); },
  async lancarDaqui() { if (A.simula?.some((x) => !x.descricao.trim())) { toast('Dê um nome antes de lançar'); this.voltar(); return; } const xs = this.sair(); if (xs) await this.lancar(xs); },
  async lancar(xs) { let ver = null; await alterar((E) => { const out = porItens(E, xs, A.hoje, A.C.principal); ver = out.find((x) => x.data)?.id; return out; }, xs.length > 1 ? `${xs.length} gastos lançados` : `${nomeSim(xs[0])}: lançado${xs[0].freq === 'nao' ? '' : `, ${quandoSim(xs[0])}`}`); return ver; },
};
