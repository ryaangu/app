// =====================================================================================
//  Formulários, ações e inicialização
// =====================================================================================
const VERSAO = '2.0';

// ------------------------------------------------------------------ adicionar
let frAtual = []; // os frequentes da janela aberta, para segurar ou clicar com o botão direito
/** O que é menos usado, no botão "mais": [chave, nome, ícone, cor]. */
const MENOS_USADOS = [['fatura', 'pagar fatura', 'cartao', TIPOS.fatura.cor], ['resgate', 'resgatar do porquinho', 'porco', TIPOS.resgate.cor], ['transferencia', 'transferir entre contas', 'transferir', '#4E86B8'], ['rendimento', 'rendimento', 'porcento', '#4FA37A'], ['ajuste', 'acertar o saldo', 'alvo', '#7D92B5']];
const DO_BANCO = [['print', 'print do banco', 'foto', '#6C7FD0'], ['arquivo', 'arquivo CSV ou OFX', 'arquivo', '#3E9FA6']];
function fazerMais(k, preset = {}) { if (k === 'simular') abrirSimular(); else if (k === 'print') pedirPrints(); else if (k === 'arquivo') pedirArquivo(); else if (k === 'escrever') abrirAdicionar(preset, true); else abrirForm({ tipo: k, ...preset }); }
/** Escrever tudo numa linha, repetir um gasto comum ou escolher o tipo. */
function abrirAdicionar(preset = {}, escrever = false) { if (soOlhar()) return;
  const fr = frequentes(4); frAtual = fr; const escond = Object.values(A.E.config.frequentes || {}).some((x) => x.o);
  const tile = (k, nome, icone, cor) => `<button type="button" class="ad-t" data-t="${k}"><span class="lq-ic" style="--c:${cor}">${ic(icone)}</span><b>${nome}</b></button>`;
  const el = abrirCamada(`<div class="rapido"><input data-rapido placeholder="mercado 45,90 nubank" enterkeyhint="go" autocomplete="off" aria-label="Escreva o lançamento numa linha">${Voz.tem ? `<button type="button" class="btn" data-voz aria-label="Falar" data-dica="falar">${ic('mic')}</button>` : ''}<button class="btn pri" data-ok-rapido aria-label="Continuar">${ic('seta')}</button></div>
    ${fr.length || escond ? `<div class="sec px-sec"><span>repetir</span><button type="button" class="link-p" data-freq>editar</button></div><div class="lc-ops">${fr.map((x, i) => `<button class="lc-chip" data-fr="${i}">${ic(visualCat(x.categoria || SEM_CAT).ic)}${esc(x.nome)}</button>`).join('')}</div>` : ''}
    <div class="ad-g">${Leque.TIPO.map(([k, nome, i]) => tile(k, nome, i, TIPOS[k].cor)).join('')}${tile('mais', 'mais', 'pontos', 'var(--t-neutro)')}</div>`,
  { titulo: 'adicionar', ajuda: 'Escreva numa linha, do seu jeito: "mercado 45,90 nubank", "luz 132 ontem", "tênis 300 12x". O app acha o valor, o dia, o cartão ou a conta e as parcelas; o resto vira a descrição, e a categoria vem de lançamentos parecidos. Entrada: dinheiro que entra na conta. Saída: gastos fixos e boletos. Diário: gastos do dia a dia. Cartão: compra no crédito, entra na fatura. Economia: guardar num porquinho.' });
  const ed = el.querySelector('[data-freq]'); if (ed) ed.onclick = () => { fecharCamada(); organizarFrequentes(); };
  el.querySelectorAll('[data-fr]').forEach((b) => { b.onclick = () => { fecharCamada(); abrirForm({ ...fr[+b.dataset.fr].preset, ...(preset.data ? { data: preset.data } : {}) }); }; });
  el.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { if (b.dataset.t !== 'mais') { fecharCamada(); abrirForm({ tipo: b.dataset.t, ...preset }); return; }
    Leque.resto(b, [...MENOS_USADOS, ['simular', 'posso comprar?', 'sacola', '#D9864F'], ...DO_BANCO], (k) => { fecharCamada(); fazerMais(k, preset); }); }; });
  const ir = () => { const v = el.querySelector('[data-rapido]').value; if (!v.trim()) return;
    fecharCamada(); linhaEscrita(v, preset); };
  const vz = el.querySelector('[data-voz]'); if (vz) vz.onclick = () => { fecharCamada(); Voz.ouvir(preset); };
  el.querySelector('[data-ok-rapido]').onclick = ir;
  el.querySelector('[data-rapido]').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ir(); } });
  if (pc() || escrever) setTimeout(() => el.querySelector('[data-rapido]')?.focus(), 60);
}
/** Uma linha escrita ou falada vira o formulário preenchido ("posso ..." abre a simulação). */
function linhaEscrita(v, preset = {}) {
    if (/\b(reais|real|centavos?|vezes)\b/i.test(v)) v = Voz.escrita(v); // ditado pelo teclado ou pelo sistema
    if (/^\s*posso\b/i.test(v)) { let w = v.replace(/^\s*posso\s+(comprar\s+|pagar\s+)?/i, '').replace(/\?/g, ''); let freq; const tira = (re, k) => { const m = re.exec(w); if (m && !freq) { freq = typeof k === 'function' ? k(m) : k; if (freq) w = w.replace(m[0], ' '); } }; tira(/\ba cada ([236]) meses\b/i, (m) => `mensal-${m[1]}`); tira(/\b(tod[ao]s? (os )?m[eê]s(es)?|por m[eê]s|mensal(mente)?)(?!\p{L})/iu, 'mensal-1'); tira(/\b(todo ano|por ano|anual(mente)?)(?!\p{L})/iu, 'anual-1'); tira(/\b(toda semana|por semana|semanal(mente)?)(?!\p{L})/iu, 'semanal-1'); const q = interpretarTexto(w); abrirSimular({ valor: q.valor, descricao: q.descricao, parcelas: q.parcelas, modoParc: q.modoParc, data: q.data, freq, forma: q.tipo === 'cartao' && q.cartao_id ? 'k:' + q.cartao_id : undefined }); return; }
    abrirForm({ ...preset, ...interpretarTexto(v) });
}

// ------------------------------------------------------------------ formulário de lançamento
function novoLanc(p = {}) {
  const E = A.E; const principal = A.C.principal;
  const l = { id: null, tipo: p.tipo || 'diario', valor: p.valor ?? '', descricao: p.descricao || '', data: p.data || A.hoje, pago: undefined,
    conta_id: principal, conta_destino_id: null, cartao_id: E.cartoes.find((c) => c.ativo !== false)?.id || null,
    porquinho_id: E.porquinhos.find((x) => !x.arquivado)?.id || null, categoria: null, subcategoria: null, tags: [], obs: '', fatura: null, ...p };
  if (l.pago === undefined) l.pago = l.data <= A.hoje;
  if (p.alvoPq) { l.conta_id = null; }
  return l;
}
/**
 * Formulário de um lançamento: valor, descrição e uma pílula para cada escolha (data, onde, categoria, pago). O que é pouco usado fica no botão "mais"
 * e só vira pílula quando está em uso. aoSalvar(registro): em vez de gravar, devolve o que foi preenchido (conferência de importação). topo(caixa): preenche o espaço acima do valor.
 */
function abrirForm(lanc, { editar, aoSalvar, topo } = {}) { if (soOlhar()) return;
  const f = editar ? { ...lanc, tags: [...(lanc.tags || [])] } : novoLanc(lanc);
  if (editar && lanc.tipo === 'ajuste') f.alvo = lanc.porquinho_id ? 'p:' + lanc.porquinho_id : 'c:' + (lanc.conta_id || A.C.principal);
  else if (!editar && f.tipo === 'ajuste') f.alvo = lanc.alvoPq && f.porquinho_id ? 'p:' + f.porquinho_id : 'c:' + (f.conta_id || A.C.principal);
  f.repete = f.repete || 'nao'; f.parcelas = f.parcelas || 2;
  const el = abrirCamada('', { tipo: 'tela' });
  const curta = (n) => String(n).replace(/^(conta( corrente)?|cart[ãa]o)\s+(?=\S)/i, '');
  const quando = (d) => (d === A.hoje ? 'hoje' : d === addDias(A.hoje, -1) ? 'ontem' : d === addDias(A.hoje, 1) ? 'amanhã' : d ? (d.slice(0, 4) === A.hoje.slice(0, 4) || Math.abs(diasAte(d)) < 90 ? `${SEMANA[diaSemana(d)]}, ${ddmm(d)}` : ddmmaa(d)) : 'data');
  const REPETE = { nao: 'não repete', parcelado: 'parcelado', mensal: 'todo mês', semanal: 'toda semana', diaria: 'todo dia', anual: 'todo ano' };
  // cada pílula mostra só o valor; o controle de verdade fica por cima dela, transparente
  const ROT = { data: 'Data', conta_id: 'Conta', conta_destino_id: 'Para', cartao_id: 'Cartão', porquinho_id: 'Porquinho', fatura: 'Fatura', alvo: 'Saldo de', alvoRend: 'Onde rendeu', repete: 'Repetição', ate: 'Até quando', pago: 'Situação', pago_em: 'Quando', espelho: 'Devolução', cat: 'Categoria', tags: 'Tags', dividir: 'Dividido', pagador: 'Colchão', reembolso: 'Devolução', pontual: 'Média', congelado: 'Saldo' };
  const rot = (k) => (sobrio() ? `<em class="pl-r">${k === 'conta_id' && ['economia', 'transferencia', 'fatura'].includes(f.tipo) ? 'Sai de' : k === 'conta_id' && f.tipo === 'resgate' ? 'Cai em' : ROT[k] || ''}</em>` : ''); // no sóbrio, cada escolha é uma linha: nome e valor
  const pil = (icone, texto, dentro = '', cls = '', k = '') => `<label class="pil${cls ? ` ${cls}` : ''}">${ic(icone)}${rot(k)}<span>${esc(texto)}</span>${dentro}</label>`;
  const pilSel = (icone, nome, dica, lista, atual, { pre = '', vazio = '', rotulo } = {}) => { const op = lista.find(([v]) => String(v) === String(atual ?? '')); return pil(icone, rotulo || (op ? (sobrio() ? '' : pre) + curta(op[1]) : vazio || dica), `<select data-f="${nome}" aria-label="${dica}">${vazio ? `<option value="">${esc(vazio)}</option>` : ''}${lista.map(([v, r]) => `<option value="${esc(v)}"${String(atual ?? '') === String(v) ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>`, op ? '' : 'falta', nome); };
  const pilData = (nome, texto, valor, dica, obrig) => pil('cal', texto, `<input type="date" data-f="${nome}" value="${valor || ''}" aria-label="${dica}"${obrig ? ' required' : ''}>`, '', nome);
  const pilLiga = (icone, nome, texto, on, cls = 'liga') => pil(icone, texto, `<input type="checkbox" data-f="${nome}"${on ? ' checked' : ''}>`, `${cls}${on ? ' on' : ''}`, nome);
  const pilCat = () => { const v = f.categoria ? visualCat(f.categoria) : null; return `<button type="button" class="pil${v ? ' cat' : ' falta'}" data-a="f-cat"${v ? ` style="--c:${v.cor}"` : ''}>${ic(v ? v.ic : 'cat')}${rot('cat')}<span>${esc(f.categoria ? `${f.categoria}${f.subcategoria ? ' · ' + f.subcategoria : ''}` : sobrio() ? 'escolher' : 'categoria')}</span></button>`; };
  const sugestoes = () => { const ds = f.descricao && !editar ? descricoesConhecidas(A.E).filter((d) => norm(d).includes(norm(f.descricao)) && d !== f.descricao).slice(0, 8) : []; return ds.length ? `<div class="sugest">${ds.map((d) => `<button type="button" data-sug="${esc(d)}">${esc(d)}</button>`).join('')}</div>` : ''; };
  /** A mesma descrição já foi lançada em outro tipo: mostra os dois, com o escolhido marcado. */
  const comoAntes = () => { if (editar || aoSalvar || !f.descricao) return null; const s = sugestaoPorDescricao(A.E, f.descricao); return s && !s.fraca && norm(s.descricao) === norm(f.descricao) && TROCAM.includes(s.tipo) ? s : null; };
  const escolhaTipo = () => {
    const s = comoAntes(); if (!s || !TROCAM.includes(f.tipo) || (s.tipo === f.tipo && !f._antes)) return ''; const meu = f._antes || f; if (meu.tipo === s.tipo) return '';
    const b = (v, on, tx) => `<button type="button" class="chip${on ? ' on' : ''}" data-a="f-como" data-v="${v}" aria-pressed="${on}">${tx}</button>`; const onde = s.tipo === 'cartao' ? nomeCartao(s.cartao_id) : `${TIPOS[s.tipo].nome}${s.conta_id ? ` · ${curta(nomeConta(s.conta_id))}` : ''}`;
    return `<div class="f-como"><span>Da última vez foi em ${esc(onde)}. Lançar como:</span><div>${b('meu', !f._antes, TIPOS[meu.tipo].nome)}${b('antes', !!f._antes, esc(onde))}</div></div>`;
  };
  const recebe = () => ['entrada', 'resgate', 'rendimento'].includes(f.tipo); const foiEm = () => f.pago && !['cartao', 'ajuste'].includes(f.tipo) && (f._outroDia || (f.pago_em && f.pago_em !== f.data));
  const podeRepetir = () => f.tipo !== 'ajuste' && !f.serie_id && !editar && !aoSalvar; const natural = () => { const c = A.E.cartoes.find((x) => x.id === f.cartao_id); return f.tipo === 'cartao' && c && f.data && !f.parcela ? refDaCompra(c, f.data) : null; };
  const refsPerto = (nat) => [...new Set([nat, ...[-1, 1, 2, 3].map((i) => somaMes(nat, i)), ...(f.fatura ? [f.fatura] : [])])].sort(); const nomeRef = (r) => `${mesCurto(r)} · vence ${ddmm(datasDaFatura(A.E.cartoes.find((c) => c.id === f.cartao_id), r).vencimento)}`;

  /** Onde: de que conta ou cartão sai, para onde vai. */
  function pilsOnde() {
    const t = f.tipo; const contas = A.E.contas.filter((c) => c.ativo !== false || c.id === f.conta_id).map((c) => [c.id, c.nome]); const cartoes = A.E.cartoes.filter((c) => c.ativo !== false || c.id === f.cartao_id).map((c) => [c.id, c.nome]); const pqs = A.E.porquinhos.filter((p) => !p.arquivado || p.id === f.porquinho_id).map((p) => [p.id, p.nome]);
    const vai = (h, tx) => `<a href="${h}" class="pil falta">${ic('mais')}<span>${tx}</span></a>`;
    if (t === 'cartao') { const nat = natural(); return (cartoes.length ? pilSel('cartao', 'cartao_id', 'cartão', cartoes, f.cartao_id) : vai('#cartoes', 'cadastrar cartão')) + (nat && f.fatura && f.fatura !== nat ? pilSel('cal', 'fatura', 'fatura', refsPerto(nat).map((r) => [r, nomeRef(r)]), f.fatura, { rotulo: `fatura de ${mesCurto(f.fatura)}` }) : ''); }
    if (t === 'economia' || t === 'resgate') return (pqs.length ? pilSel('porco', 'porquinho_id', 'porquinho', pqs, f.porquinho_id) : vai('#economias', 'criar porquinho')) + pilSel('conta', 'conta_id', 'conta', [...contas, ['', 'nenhuma (não mexe no caixa)']], f.conta_id ?? '', { rotulo: f.conta_id ? `${sobrio() ? '' : t === 'economia' ? 'sai de ' : 'cai em '}${curta(nomeConta(f.conta_id))}` : 'sem mexer no caixa' });
    if (t === 'rendimento') return pilSel('porco', 'alvoRend', 'onde rendeu', [...pqs.map(([id, n]) => ['p:' + id, n]), ...contas.map(([id, n]) => ['c:' + id, n])], f.porquinho_id ? 'p:' + f.porquinho_id : 'c:' + (f.conta_id || ''));
    if (t === 'ajuste') return pilSel('conta', 'alvo', 'saldo de', [...contas.map(([id, n]) => ['c:' + id, n]), ...pqs.map(([id, n]) => ['p:' + id, n])], f.alvo);
    if (t === 'transferencia') return pilSel('conta', 'conta_id', 'de qual conta', contas, f.conta_id, { pre: 'de ' }) + pilSel('conta', 'conta_destino_id', 'para qual conta', contas, f.conta_destino_id, { pre: 'para ', vazio: 'para qual conta?' });
    if (t === 'fatura') { const fats = A.C.faturas.filter((x) => x.cartao_id === f.cartao_id && (x.devedor > 0.004 || x.ref === f.fatura)).map((x) => [x.ref, `${mesCurto(x.ref)} · ${brl(x.devedor)}`]); return pilSel('cartao', 'cartao_id', 'cartão', cartoes, f.cartao_id) + pilSel('cal', 'fatura', 'fatura', fats, f.fatura, { vazio: 'qual fatura?' }) + pilSel('conta', 'conta_id', 'paga pela conta', contas, f.conta_id, { pre: 'sai de ' }); }
    return contas.length > 1 ? pilSel('conta', 'conta_id', 'conta', contas, f.conta_id) : contas.length ? '' : vai('#contas', 'criar conta');
  }
  /** O que é pouco usado: só vira pílula quando está em uso. O resto fica no "mais". */
  function pilsExtras() {
    const t = f.tipo; const rep = podeRepetir() && (t === 'cartao' || f.repete !== 'nao');
    return `${rep ? pilSel('repete', 'repete', 'repetição', Object.entries({ ...REPETE, nao: t === 'cartao' ? 'à vista' : REPETE.nao }), f.repete, { rotulo: f.repete === 'parcelado' ? `${f.parcelas}×` : undefined }) : ''}${podeRepetir() && !['nao', 'parcelado'].includes(f.repete) ? pilData('ate', f.ate ? `até ${ddmmaa(f.ate)}` : 'sem data para acabar', f.ate, 'Repete até') : ''}
      ${f.serie_id ? `<span class="pil fixa">${ic('repete')}${rot('repete')}<span>${sobrio() ? 'faz parte de uma' : 'repetição'}</span></span>` : ''}${f.parcela ? `<span class="pil fixa">${ic('repete')}${rot('repete')}<span>parcela ${esc(f.parcela.replace('/', ' de '))}</span></span>` : ''}
      ${foiEm() ? pilData('pago_em', `${recebe() ? 'recebido' : 'pago'} ${/^\w+$/.test(quando(f.pago_em || A.hoje)) ? '' : 'em '}${quando(f.pago_em || (f.data <= A.hoje ? f.data : A.hoje)).replace(/^\w+, /, '')}`, f.pago_em || (f.data <= A.hoje ? f.data : A.hoje), 'Pago em') : ''}
      ${podeEspelho() && f.espelho ? pilData('espelho', `volta ${t === 'economia' ? 'ao saldo' : 'ao porquinho'} em ${ddmmA(f.espelho)}`, f.espelho, 'Devolver em') : ''}${pares().map((x) => `<button type="button" class="pil" data-a="f-par" data-v="${esc(x.l.id)}">${ic('repete')}${rot('espelho')}<span>${ehVolta(f) ? `volta do dia ${ddmmA(x.l.data)}` : f.espelho ? 'ver a devolução' : `devolução em ${ddmmA(x.l.data)}`}</span>${ic('dir', 'mini')}</button>`).join('')}
      ${f.tags.length ? `<button type="button" class="pil" data-a="f-tags">${ic('tag')}${rot('tags')}<span>${f.tags.map((x) => '#' + esc(x)).join(' ')}</span></button>` : ''}${t === 'entrada' && f.pagador ? pilLiga('cartao', 'pagador', `colchão de ${nomePagador(f)}`, true, 'uso') : ''}${f.pontual ? pilLiga('fluxo', 'pontual', 'fora da média', true, 'uso') : ''}${f.congelado ? pilLiga('floco', 'congelado', 'congelado', true, 'uso') : ''}${divide() && f.dividido?.length ? `<button type="button" class="pil" data-a="f-dividir">${ic('pessoas')}${rot('dividir')}<span>${esc(textoDividido(f.dividido, lerNumero(f.valor) || 0))}</span></button>` : ''}${t === 'entrada' && f.reembolso ? pilLiga('pessoas', 'reembolso', `${esc(f.reembolso)} devolveu`, true, 'uso') : ''}`;
  }
  const pares = () => (editar && ['economia', 'resgate'].includes(f.tipo) && A.pares.get(lanc.id)) || []; // o outro lado da devolução: tocar abre
  const podeEspelho = () => ['economia', 'resgate'].includes(f.tipo) && !f.espelho_de && !aoSalvar && (editar ? !lanc.virtual : f.repete === 'nao');
  const divide = () => ['saida', 'diario', 'cartao'].includes(f.tipo) && !f.pagador;
  /** Itens do "mais": [chave, nome, ícone, cor]. */
  function resto() {
    const t = f.tipo; const nat = natural();
    return [podeEspelho() && !f.espelho && ['espelho', t === 'economia' ? 'devolver ao saldo depois' : 'devolver ao porquinho depois', 'repete', '#2F9F94'], podeRepetir() && t !== 'cartao' && f.repete === 'nao' && ['repetir', 'repetir ou parcelar', 'repete', '#3E9FA6'], nat && !(f.fatura && f.fatura !== nat) && ['fatura', 'mudar a fatura', 'cartao', '#8A75CC'], f.pago && !['cartao', 'ajuste'].includes(t) && !foiEm() && ['outrodia', `${recebe() ? 'recebido' : 'pago'} em outro dia`, 'cal', '#6C7FD0'],
      ...(t === 'entrada' && !f.pagador ? A.E.cartoes.filter((c) => c.pagador && c.ativo !== false).map((c) => [`pg:${c.id}`, `é o depósito de ${c.pagador}`, 'cartao', '#8A75CC']) : []), divide() && !aoSalvar && !f.dividido?.length && ['dividir', 'dividir com alguém', 'pessoas', '#C46A9A'], ...(t === 'entrada' && !f.reembolso && !f.pagador ? quemDeve(A.E, A.hoje).filter((x) => x.falta > 0.004).slice(0, 4).map((x) => [`rb:${x.p}`, `é ${x.p} me pagando`, 'pessoas', '#C46A9A']) : []), !f.tags.length && ['tags', 'tags', 'tag', '#C46A9A'], !f.obs && !f._obs && ['obs', 'observação', 'nota', '#7D92B5'], ['diario', 'cartao'].includes(t) && !f.serie_id && !f.parcela && f.repete !== 'parcelado' && !f.pontual && ['pontual', 'deixar fora da média', 'fluxo', '#D9864F'], !f.congelado && ['congelar', 'congelar (fora do saldo)', 'floco', '#4E86B8']].filter(Boolean);
  }
  /** Sóbrio: as escolhas mais usadas ficam à vista, com nome curto; o resto, em "⋯". */
  const CURTO = { repetir: 'Repetir', dividir: 'Dividir', tags: 'Tag', obs: 'Observação', espelho: 'Devolver depois' };
  function extras() { const xs = resto(); const v = xs.filter(([k]) => CURTO[k]).slice(0, 4); const m = xs.filter((x) => !v.includes(x)); return xs.length ? `<div class="pr-m f-ex">${v.map(([k, , i]) => `<button type="button" data-a="f-ex" data-v="${k}">${ic(i)} ${CURTO[k]}</button>`).join('')}${m.length ? `<button type="button" data-a="f-mais" aria-label="Mais opções" aria-haspopup="menu">${ic('pontos')}</button>` : ''}</div>` : ''; }
  async function fazer(k) {
    if (k === 'repetir') { const v = await escolher('repetir', Object.entries(REPETE).filter(([x]) => x !== 'nao').map(([valor, rotulo]) => ({ valor, rotulo })), null); if (v) f.repete = v; }
    else if (k === 'fatura') { const nat = natural(); const v = await escolher('fatura', refsPerto(nat).map((r) => ({ valor: r, rotulo: mesNome(r), dica: `vence ${ddmmaa(datasDaFatura(A.E.cartoes.find((c) => c.id === f.cartao_id), r).vencimento)}` })), f.fatura || nat); if (v) f.fatura = v === nat ? null : v; }
    else if (k === 'espelho') {
      const v = lerNumero(f.valor); if (!(v > 0)) { toast('Informe o valor primeiro'); return; } const eco = f.tipo === 'economia'; const sug = quandoVolta(A.C, { tipo: f.tipo, valor: v, data: f.data }, !!editar && !lanc.congelado); const vira = `${somaMes(ymDe(f.data > A.hoje ? f.data : A.hoje), 1)}-01`;
      const op = [{ valor: 'outra', rotulo: 'escolher a data', dica: !sug ? (eco ? 'nos próximos 12 meses o saldo não precisa dele' : 'nos próximos 12 meses não sobra saldo com folga para devolver') : '' }, sug && { valor: sug, rotulo: ddmmA(sug), dica: eco ? 'sugestão: primeiro dia em que o saldo precisa do dinheiro' : 'sugestão: primeiro dia em que o saldo aguenta, com folga' }, vira !== sug && { valor: vira, rotulo: ddmmA(vira), dica: 'começo do próximo mês' }].filter(Boolean);
      const r = await escolher(eco ? 'quando volta ao saldo?' : 'quando volta ao porquinho?', op, null); if (!r) return; f.espelho = r === 'outra' ? vira : r; if (r === 'outra') f._abreVolta = true;
    }
    else if (k === 'outrodia') { f._outroDia = true; f.pago_em = f.pago_em || (f.data <= A.hoje ? f.data : A.hoje); }
    else if (k === 'tags') { const v = await escolherTags(f.tags); if (v) f.tags = v; }
    else if (k === 'dividir') { const v = lerNumero(f.valor); if (!(v > 0)) { toast('Informe o valor primeiro'); return; } const r = await dividirCom(v, f.dividido); if (r) f.dividido = r.length ? r : null; } else if (k.startsWith('rb:')) f.reembolso = k.slice(3);
    else if (k.startsWith('pg:')) f.pagador = k.slice(3); else if (k === 'obs') f._obs = true; else if (k === 'pontual') f.pontual = true; else if (k === 'congelar') f.congelado = true;
    if (!el.isConnected) return; desenhar(); if (k === 'obs') el.querySelector('[data-f=obs]').focus(); if (k === 'outrodia') abrirCalendario(el.querySelector('[data-f=pago_em]')); if (f._abreVolta) { f._abreVolta = false; setTimeout(() => { const i = el.querySelector('[data-f=espelho]'); if (i) abrirCalendario(i); }, 60); }
  }
  const desenhar = () => {
    const t = f.tipo; const T = TIPOS[t]; const fem = ['entrada', 'saida', 'economia', 'transferencia', 'fatura'].includes(t); const pl = podeRepetir() && f.repete === 'parcelado' ? planoParcelas(f) : null;
    const pagoTx = t === 'ajuste' ? ['conferido', 'a conferir'] : recebe() ? ['recebido', 'a receber'] : t === 'transferencia' || t === 'economia' ? ['feita', 'a fazer'] : ['pago', 'a pagar'];
    el.querySelector('.in').innerHTML = `
      <div class="fform"><h2><button type="button" class="f-tipo" data-a="f-tipo">${bolinha(t, true)}<span>${aoSalvar ? `conferir ${T.nome}` : editar ? (lanc.virtual ? 'pagar fatura' : `editar ${T.nome}`) : `${fem && t !== 'fatura' ? 'nova' : 'novo'} ${T.nome}`}</span>${ic('baixo', 'mini')}</button></h2><button class="ib" data-a="f-cancelar" aria-label="Fechar">${ic('x')}</button></div>${topo ? '<div class="f-topo"></div>' : ''}
      <div class="valor"><span>R$</span><input data-f="valor" inputmode="decimal" placeholder="0,00" value="${esc(f.valor === '' || Number.isNaN(lerNumero(f.valor)) ? f.valor : fmtNum.format(lerNumero(f.valor)))}" aria-label="Valor">${botaoCopiar('o valor')}</div>
      <label class="campo f-desc">${ic('lapis')}<input data-f="descricao" placeholder="${sobrio() ? 'Descrição' : 'descrição'}" value="${esc(f.descricao)}" autocomplete="off" enterkeyhint="done"></label>
      ${sugestoes()}${escolhaTipo()}${editar && f.nome_banco && Print.esprem(f.nome_banco) !== Print.esprem(f.descricao) ? `<p class="f-banco">${ic('banco')}<span>no banco, ${esc(f.nome_banco)}</span><button type="button" class="link-p" data-a="f-esquecer">esquecer</button></p>` : ''}
      ${t === 'ajuste' ? '<p class="txt" style="padding-top:12px">Informe o <b>saldo real</b> no fim do dia: o app calcula a diferença.</p>' : ''}
      <div class="pils">${pilData('data', quando(f.data), f.data, 'Data', true)}${pilsOnde()}${COM_CAT.includes(t) && !(t === 'entrada' && f.pagador) ? pilCat() : ''}${t !== 'cartao' ? pilLiga('check', 'pago', pagoTx[f.pago ? 0 : 1], f.pago) : ''}${pilsExtras()}${sobrio() ? '' : resto().length ? `<button type="button" class="pil f-mais" data-a="f-mais" aria-haspopup="menu">${ic('pontos')}<span>mais</span></button>` : ''}</div>
      ${podeRepetir() && f.repete === 'parcelado' ? `<div class="f-parc"><label><span>parcelas</span><input data-f="parcelas" type="number" min="2" max="72" value="${f.parcelas}"></label><label><span>o valor é</span><select data-f="modoParc"><option value="total"${f.modoParc !== 'parcela' ? ' selected' : ''}>o total</option><option value="parcela"${f.modoParc === 'parcela' ? ' selected' : ''}>de cada uma</option></select></label><label><span>1ª parcela</span><input data-f="primeiraParc" inputmode="decimal" placeholder="igual" value="${esc(f.primeiraParc || '')}"></label>${pl ? `<p>${pl.resumo} · total ${brl(pl.total)}</p>` : ''}</div>` : ''}
      ${sobrio() ? extras() : ''}${f.obs || f._obs ? `<label class="campo f-obs">${ic('nota')}<input data-f="obs" placeholder="observação" value="${esc(f.obs || '')}" enterkeyhint="done"></label>` : ''}
      <div class="form-pe"><button class="btn largo salvar" data-a="f-salvar">${aoSalvar ? 'pronto' : editar ? 'salvar' : 'adicionar'}</button>
        ${editar && !lanc.virtual ? `<div class="f-pe2"><button type="button" class="link-p" data-a="f-duplicar">duplicar</button><button type="button" class="link-p neg" data-a="f-excluir">excluir</button></div>` : ''}</div>
      ${editar && lanc.criado ? `<p class="txt mut f-quando">lançado em ${ddmmaa(lanc.criado.slice(0, 10))}${lanc.upd && lanc.upd.slice(0, 16) !== lanc.criado.slice(0, 16) ? ` · alterado em ${ddmmaa(lanc.upd.slice(0, 10))}` : ''}</p>` : ''}`;
    topo?.(el.querySelector('.f-topo'));
    if (!editar && !aoSalvar && !f._focou) { f._focou = true; setTimeout(() => el.querySelector('[data-f=valor]')?.focus(), 60); }
  };
  const ler = (alvo) => {
    const k = alvo.dataset.f; if (!k) return;
    if (k === 'pago') f.pago = alvo.checked;
    else if (k === 'pontual') f.pontual = alvo.checked;
    else if (k === 'pagador') f.pagador = alvo.checked ? f.pagador : null;
    else if (k === 'congelado') f.congelado = alvo.checked; else if (k === 'reembolso') f.reembolso = alvo.checked ? f.reembolso : null;
    else if (k === 'parcelas') f.parcelas = Math.max(2, Math.min(72, Number(alvo.value) || 2));
    else if (k === 'alvoRend') { const v = alvo.value; if (v.startsWith('p:')) { f.porquinho_id = v.slice(2); f.conta_id = null; } else { f.porquinho_id = null; f.conta_id = v.slice(2); } }
    else f[k] = alvo.value;
  };
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.f; ler(e.target); if (k !== 'descricao') return;
    const s = sugestaoPorDescricao(A.E, f.descricao); if (s && !editar) aplicarSugestao(f, s, false);
    // troca só a faixa de sugestões e a pílula da categoria, sem perder o foco
    el.querySelectorAll('.sugest, .f-como').forEach((x) => x.remove()); e.target.closest('.campo').insertAdjacentHTML('afterend', sugestoes() + escolhaTipo()); const c = el.querySelector('[data-a=f-cat]'); if (c) c.outerHTML = pilCat();
  });
  el.addEventListener('change', (e) => {
    const k = e.target.dataset.f; if (!k) return; ler(e.target); if (['descricao', 'obs'].includes(k) || (k === 'valor' && f.repete !== 'parcelado')) return;
    if (k === 'data' && !editar) { f.pago = f.data <= A.hoje; f.pago_em = null; f._outroDia = false; } if (k === 'pago' && !f.pago) { f.pago_em = null; f._outroDia = false; }
    const foco = document.activeElement === e.target && ['select-one', 'date', 'checkbox'].includes(e.target.type); desenhar(); if (foco) el.querySelector(`[data-f="${k}"]`)?.focus({ preventScroll: true });
  });
  el.addEventListener('pronto', (e) => { if (e.target.dataset.f === 'valor' && !editar && !aoSalvar && !f.descricao) el.querySelector('[data-f=descricao]').focus(); }); // "✓" no teclado de números: segue para a descrição
  // Enter: do valor para a descrição e dela para gravar (PC); no celular, fecha o teclado
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && pc() && e.target.matches?.('[data-f=valor]')) { e.preventDefault(); el.querySelector('[data-f=descricao]').focus(); } else if (e.key === 'Enter' && e.target.matches?.('[data-f=descricao], [data-f=obs]')) { e.preventDefault(); if (pc() && lerNumero(el.querySelector('[data-f=valor]').value) > 0) el.querySelector('[data-a=f-salvar]').click(); else e.target.blur(); } });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button,[data-sug]'); if (!b) return;
    if (b.dataset.sug) { f.descricao = b.dataset.sug; const s = sugestaoPorDescricao(A.E, f.descricao); if (s) aplicarSugestao(f, s, true); desenhar(); return; }
    const a = b.dataset.a; if (!a) return;
    e.preventDefault();
    el.querySelectorAll('[data-f]').forEach((x) => { if (x.type !== 'checkbox') ler(x); });
    if (a === 'f-cancelar') fecharCamada();
    else if (a === 'f-par') { const l = A.E.lancamentos.find((x) => x.id === b.dataset.v); if (l) { fecharCamada(); abrirForm(l, { editar: true }); } }
    else if (a === 'f-dividir') await fazer('dividir');
    else if (a === 'f-ex') await fazer(b.dataset.v);
    else if (a === 'f-mais') Leque.resto(b, sobrio() ? resto().filter(([k]) => !el.querySelector(`[data-a=f-ex][data-v="${k}"]`)) : resto(), fazer);
    else if (a === 'f-como') {
      if (b.dataset.v === 'meu') { if (f._antes) { Object.assign(f, f._antes); f._antes = null; } }
      else { const s = comoAntes(); if (s && !f._antes) { f._antes = { tipo: f.tipo, conta_id: f.conta_id, cartao_id: f.cartao_id, pago: f.pago }; f.tipo = s.tipo; if (s.cartao_id) f.cartao_id = s.cartao_id; if (s.conta_id) f.conta_id = s.conta_id; if (s.tipo !== 'cartao') f.pago ??= f.data <= A.hoje; } }
      desenhar();
    }
    else if (a === 'f-tipo') { const v = await escolher('tipo', [...PRINCIPAIS, ...MAIS].map((t) => ({ valor: t, rotulo: TIPOS[t].nome, dica: TIPOS[t].dica, icone: bolinha(t, true) })), f.tipo); if (v) { f.tipo = v; f._antes = null; if (v !== 'cartao') f.pago ??= f.data <= A.hoje; if (v === 'ajuste') f.alvo = 'c:' + (f.conta_id || A.C.principal); else if (v !== 'cartao' && f.conta_id === null && !['economia', 'resgate', 'rendimento'].includes(v)) f.conta_id = A.C.principal; if (v === 'fatura' && !f.fatura) f.fatura = A.C.faturas.find((x) => x.cartao_id === f.cartao_id && x.devedor > 0.004 && x.situacao !== 'aberta')?.ref || null; desenhar(); } }
    else if (a === 'f-cat') { const v = await escolherCategoria(f); if (v) { f.categoria = v.categoria; f.subcategoria = null; desenhar(); } }
    else if (a === 'f-tags') { const v = await escolherTags(f.tags); if (v) { f.tags = v; desenhar(); } }
    else if (a === 'f-esquecer') { const k = Print.esprem(f.nome_banco); f.nome_banco = null; await alterar((E) => E.lancamentos.filter((l) => l.nome_banco && Print.esprem(l.nome_banco) === k).map((l) => { delete l.nome_banco; return l; }), 'Esqueci esse nome'); desenhar(); }
    else if (a === 'f-salvar' && aoSalvar) { const erro = validarForm(f); if (erro) toast(erro); else { fecharCamada(); aoSalvar(registroDe(f)); } }
    else if (a === 'f-salvar') await salvarForm(f, lanc, editar);
    else if (a === 'f-excluir') { if (await excluirLanc(lanc)) fecharCamada(); }
    else if (a === 'f-duplicar') { fecharCamada(); abrirForm({ ...lanc, id: null, serie_id: null, parcela: null, grupo: null, nome_banco: null, espelho: null, espelho_id: null, espelho_de: null, tags: [...(lanc.tags || [])], data: A.hoje, pago: undefined }); }
  });
  desenhar();
}
const TROCAM = ['saida', 'diario', 'cartao', 'entrada'];
/** O tipo é sempre o que o dono escolheu; se o histórico diz outro, o formulário oferece os dois (outroTipo). */
function aplicarSugestao(f, s, forte) {
  if (forte || !f.categoria) f.categoria = s.categoria || f.categoria;
  if (s.fraca) return;
  if (forte && s.tipo === f.tipo && TROCAM.includes(f.tipo)) { if (s.cartao_id) f.cartao_id = s.cartao_id; if (s.conta_id) f.conta_id = s.conta_id; }
  if (forte && (f.valor === '' || f.valor == null) && s.valor) f.valor = s.valor;
  if (forte && !f.tags.length && s.tags?.length) f.tags = [...s.tags];
}
function escolherCategoria(f) {
  return new Promise((ok) => {
    const cats = categoriasDe(A.E, f.tipo);
    const el = abrirCamada(`<div class="chips com-ic" style="padding:14px 16px 18px">${cats.map((c) => `<button class="chip${c === f.categoria ? ' on' : ''}" data-c="${esc(c)}">${ic(visualCat(c).ic)}${esc(c)}</button>`).join('')}<button class="chip add" data-nova>+ nova</button></div>`,
      { titulo: 'categoria', aoFechar: () => ok(null) });
    const fim = (v) => { el._aoFechar = null; fecharCamada(); ok(v); };
    el.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => fim({ categoria: b.dataset.c }); });
    el.querySelector('[data-nova]').onclick = async () => { const v = await pedirTexto('nova categoria'); if (v && v.trim()) fim({ categoria: v.trim() }); };
  });
}
function escolherTags(atuais) {
  return new Promise((ok) => {
    const sel = new Set(atuais);
    const todas = [...new Set([...todasTags(A.E), ...atuais])];
    const el = abrirCamada('', { titulo: 'tags', aoFechar: () => ok(null) });
    const des = () => {
      el.querySelector('.fcorpo').innerHTML = `<div class="busca" style="position:static"><input placeholder="nova tag (ex.: viagem-rio)" data-nova enterkeyhint="done"><button class="btn mini pri" data-add>criar</button></div>
        ${todas.length ? `<div class="chips" style="padding-top:12px">${todas.map((t) => `<button class="chip${sel.has(t) ? ' on' : ''}" data-t="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : `<div class="vazio"><div class="ic">${ic('tag')}</div>sem tags por aqui. Crie uma acima.</div>`}
        <div class="form-pe"><button class="btn pri largo" data-ok>salvar</button></div>`;
    };
    des();
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t !== undefined) { sel.has(b.dataset.t) ? sel.delete(b.dataset.t) : sel.add(b.dataset.t); des(); }
      if (b.hasAttribute('data-add')) { const v = el.querySelector('[data-nova]').value.trim().replace(/^#/, '').replace(/\s+/g, '-').toLowerCase(); if (v) { todas.unshift(v); sel.add(v); des(); } }
      if (b.hasAttribute('data-ok')) { el._aoFechar = null; fecharCamada(); ok([...sel]); }
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-nova]')) el.querySelector('[data-add]').click(); });
  });
}
function validarForm(f) {
  const v = lerNumero(f.valor);
  if (f.tipo === 'ajuste' ? Number.isNaN(v) : !(v > 0)) return 'Informe o valor';
  if (!f.data) return 'Informe a data';
  if (f.tipo === 'cartao' && !f.cartao_id) return 'Cadastre ou escolha um cartão';
  if (['economia', 'resgate'].includes(f.tipo) && !f.porquinho_id) return 'Escolha o porquinho';
  if (f.tipo === 'transferencia' && (!f.conta_destino_id || f.conta_destino_id === f.conta_id)) return 'Escolha contas diferentes';
  if (f.tipo === 'fatura' && !f.fatura) return 'Escolha a fatura';
  if (['economia', 'resgate'].includes(f.tipo) && f.espelho && f.espelho < f.data) return 'A volta precisa ser depois da data';
  return null;
}
function registroDe(f) {
  const r = { tipo: f.tipo, valor: arred(lerNumero(f.valor)), descricao: (f.descricao || '').trim() || TIPOS[f.tipo].nome, data: f.data,
    conta_id: f.conta_id ?? null, conta_destino_id: f.tipo === 'transferencia' ? f.conta_destino_id : null,
    cartao_id: ['cartao', 'fatura'].includes(f.tipo) ? f.cartao_id : null, porquinho_id: ['economia', 'resgate'].includes(f.tipo) || (f.tipo === 'rendimento' && f.porquinho_id) ? f.porquinho_id : null,
    fatura: f.tipo === 'fatura' ? f.fatura : (f.tipo === 'cartao' ? f.fatura || null : null), categoria: ['economia', 'resgate', 'rendimento'].includes(f.tipo) ? 'Investimentos' : f.categoria || (f.tipo === 'fatura' ? 'Cartão de crédito' : null),
    subcategoria: f.subcategoria || null, tags: f.tags || [], obs: (f.obs || '').trim() || null, pontual: f.pontual && ['diario', 'cartao'].includes(f.tipo) ? true : undefined, congelado: f.congelado ? true : undefined, espelho: ['economia', 'resgate'].includes(f.tipo) && !f.espelho_de && f.espelho && (!f.repete || f.repete === 'nao') ? f.espelho : undefined, pagador: f.tipo === 'entrada' && f.pagador ? f.pagador : undefined, reembolso: f.tipo === 'entrada' && f.reembolso ? f.reembolso : undefined, dividido: ['saida', 'diario', 'cartao'].includes(f.tipo) ? acertaDivisao(f.dividido, arred(lerNumero(f.valor))) : undefined, pago: f.tipo === 'cartao' ? undefined : !!f.pago };
  const pe = f.pago && f.tipo !== 'cartao' && f.tipo !== 'ajuste' ? (f.pago_em || (f.data <= A.hoje ? f.data : A.hoje)) : null;
  r.pago_em = pe && pe !== f.data ? pe : undefined;
  if (f.tipo === 'cartao') r.conta_id = null;
  if (f.tipo === 'ajuste') { const [k, id] = [f.alvo.slice(0, 1), f.alvo.slice(2)]; r.porquinho_id = k === 'p' ? id : null; r.conta_id = k === 'c' ? id : null; }
  return r;
}
/** Valores das parcelas: o valor digitado pode ser o total ou o de cada parcela; a 1ª pode ser diferente; centavos que sobram vão na última. */
function planoParcelas(f) {
  const n = Math.max(2, Math.min(72, Number(f.parcelas) || 2)); const v = lerNumero(f.valor) || 0; if (!(v > 0)) return null;
  const p1 = lerNumero(f.primeiraParc || '') || 0;
  let vals;
  if ((f.modoParc || 'total') === 'parcela') vals = Array.from({ length: n }, (_, i) => (i === 0 && p1 > 0 ? p1 : v));
  else {
    const resto = p1 > 0 ? v - p1 : v; const qtd = p1 > 0 ? n - 1 : n;
    if (resto <= 0) return null;
    const parte = Math.floor((resto / qtd) * 100) / 100;
    const outras = Array.from({ length: qtd }, (_, i) => (i === qtd - 1 ? arred(resto - parte * (qtd - 1)) : parte));
    vals = p1 > 0 ? [p1, ...outras] : outras;
  }
  vals = vals.map(arred);
  const total = arred(vals.reduce((a, x) => a + x, 0));
  // resumo: agrupa valores iguais em sequência (ex.: "1× R$ 150,00 + 9× R$ 100,00")
  const grupos = []; for (const x of vals) { const g = grupos[grupos.length - 1]; if (g && g.v === x) g.n++; else grupos.push({ v: x, n: 1 }); }
  return { vals, total, resumo: grupos.map((g) => `${g.n}× ${brl(g.v)}`).join(' + ') };
}
async function salvarForm(f, original, editar) {
  const erro = validarForm(f); if (erro) { toast(erro); return; }
  const r = registroDe(f);
  if (!editar) {
    if (f.repete === 'parcelado') {
      const pl = planoParcelas(f); if (!pl) { toast('Confira o valor e a 1ª parcela'); return; }
      const n = pl.vals.length; const grupo = uid('G'); const um = uid('L');
      await alterar((E) => { const out = []; for (let i = 0; i < n; i++) { const x = { ...r, id: i ? uid('L') : um, grupo, parcela: `${i + 1}/${n}`, valor: pl.vals[i], dividido: r.dividido && acertaDivisao(r.dividido.map((d) => ({ ...d, f: d.f || d.v / r.valor })), pl.vals[i]), data: addMeses(r.data, i), fatura: r.fatura ? somaMes(r.fatura, i) : null, pago: r.pago === undefined ? undefined : i === 0 ? r.pago : false, tags: [...r.tags] }; E.lancamentos.push(x); out.push(x); } return out; }, `${n} parcelas lançadas: ${pl.resumo}`, { ver: um });
    } else if (f.repete !== 'nao') {
      const sid = uid('S');
      await alterar((E, t) => {
        const s = { id: sid, v: 0, tipo: r.tipo, valor: r.valor, descricao: r.descricao, categoria: r.categoria, subcategoria: r.subcategoria, tags: r.tags, dividido: r.dividido,
          conta_id: r.conta_id, cartao_id: r.cartao_id, porquinho_id: r.porquinho_id, conta_destino_id: r.conta_destino_id,
          freq: f.repete, meses: 1, dia: +r.data.slice(8), dia_util: false, inicio: r.data, fim: f.ate || null, gerado_ate: null, upd: t };
        E.series.push(s); materializar(E, A.hoje);
        const primeira = E.lancamentos.find((l) => l.id === `${sid}.0@${r.data}`);
        if (primeira) { primeira.pago = r.pago; primeira.obs = r.obs; }
        return [s, primeira];
      }, `${TIPOS[r.tipo].nome} lançada, repetindo ${{ mensal: 'todo mês', semanal: 'toda semana', diaria: 'todo dia', anual: 'todo ano' }[f.repete]}`, { ver: `${sid}.0@${r.data}` });
    } else {
      const id = uid('L'); await alterar((E) => { const x = { ...r, id }; E.lancamentos.push(x); return [x]; }, `${TIPOS[r.tipo].nome} ${['entrada', 'saida', 'economia', 'transferencia'].includes(r.tipo) ? 'adicionada' : 'adicionado'}`, { ver: id });
    }
    fecharCamada(); return;
  }
  if (original.virtual) { // fatura prevista → vira pagamento real
    await alterar((E) => { const x = { ...r, id: uid('L') }; E.lancamentos.push(x); return [x]; }, 'Pagamento registrado'); fecharCamada(); return;
  }
  let escopo = 'este';
  if (original.serie_id && A.E.series.some((s) => s.id === original.serie_id)) {
    const mudouModelo = ['valor', 'descricao', 'categoria', 'conta_id', 'cartao_id', 'porquinho_id', 'tipo'].some((k) => String(original[k] ?? '') !== String(r[k] ?? '')) || original.data !== r.data || JSON.stringify(original.dividido || null) !== JSON.stringify(r.dividido || null);
    if (mudouModelo) {
      escopo = await escolher('aplicar a', [{ valor: 'este', rotulo: 'só este', dica: ddmmaa(original.data) }, { valor: 'proximos', rotulo: 'este e os próximos', dica: 'muda a repetição daqui para frente' }], null);
      if (!escopo) return;
    }
  }
  await alterar((E) => {
    const x = E.lancamentos.find((l) => l.id === original.id); if (!x) return [];
    Object.assign(x, r);
    const out = [x];
    if (escopo === 'proximos') {
      const s = E.series.find((y) => y.id === original.serie_id);
      Object.assign(s, { tipo: r.tipo, valor: r.valor, descricao: r.descricao, categoria: r.categoria, subcategoria: r.subcategoria, tags: r.tags, dividido: r.dividido, conta_id: r.conta_id, cartao_id: r.cartao_id, porquinho_id: r.porquinho_id });
      if (original.data !== r.data && (s.freq === 'mensal' || s.freq === 'anual')) s.dia = +r.data.slice(8);
      s.v = (s.v || 0) + 1;
      const t = agoraISO();
      for (const l of [...E.lancamentos]) if (l.serie_id === s.id && l.id !== x.id && l.data > original.data && !l.pago) excluirRegistro(E, 'lancamentos', l.id, t);
      s.gerado_ate = r.data > original.data ? r.data : original.data;
      if (original.data !== r.data) s.inicio = s.inicio > r.data ? r.data : s.inicio;
      out.push(s);
    }
    return out;
  }, escopo === 'proximos' ? 'Repetição atualizada daqui para frente' : 'Salvo');
  fecharCamada();
}
async function excluirLanc(l, rapido = false) { if (soOlhar()) return;
  let escopo = 'este';
  if (l.serie_id && A.E.series.some((s) => s.id === l.serie_id)) {
    escopo = await escolher('excluir', [{ valor: 'este', rotulo: 'só este', dica: ddmmaa(l.data) }, { valor: 'proximos', rotulo: 'este e os próximos', dica: 'encerra a repetição' }], null);
    if (!escopo) return;
  } else if (l.grupo && A.E.lancamentos.filter((x) => x.grupo === l.grupo).length > 1) {
    escopo = await escolher('excluir', [{ valor: 'este', rotulo: 'só esta parcela' }, { valor: 'grupo', rotulo: 'todas as parcelas' }], null);
    if (!escopo) return;
  } else if (!rapido && !(await confirmar(`Excluir "${l.descricao}" (${brl(l.valor)})?`, 'Excluir'))) return;
  await alterar((E, t) => {
    const out = [];
    if (escopo === 'grupo') for (const x of [...E.lancamentos]) { if (x.grupo === l.grupo) excluirRegistro(E, 'lancamentos', x.id, t); }
    else if (escopo === 'este') out.push(...excluirVez(E, l.id, t)); else excluirRegistro(E, 'lancamentos', l.id, t);
    if (escopo === 'proximos') {
      const s = E.series.find((y) => y.id === l.serie_id); s.fim = addDias(l.data, -1); out.push(s);
      for (const x of [...E.lancamentos]) if (x.serie_id === s.id && x.data >= l.data && !x.pago) excluirRegistro(E, 'lancamentos', x.id, t);
    }
    return out;
  }, 'Excluído');
  return true;
}

// ------------------------------------------------------------------ folha do dia
function abrirDia(iso) {
  const el = abrirViva(() => {
  const C = A.C;
  const itens = C.todos.filter((l) => (l.tipo === 'cartao' ? l.data : l._dia) === iso || (l.data === iso && l._atrasado));
  const unicos = [...new Map(itens.map((l) => [l.id, l])).values()].sort((a, b) => (TIPOS[b.tipo].sinal || 0) - (TIPOS[a.tipo].sinal || 0));
  const d = saldoDiario(C, iso, iso)[0];
  return `<div class="resumo"><div class="kpi"><small>saldo no início</small><b>${brl(d.inicial)}</b></div><div class="kpi"><small>saldo no fim do dia</small><b class="${corSaldo(d.saldo)}">${brl(d.saldo)}</b></div></div>
    ${(() => {
      if (!unicos.length) return `<div class="vazio"><div class="ic">${ic('calendario')}</div>Nada lançado neste dia.</div>`;
      // compras no cartão não saem da conta no dia: entram na fatura (que sai no vencimento)
      const conta = unicos.filter((l) => l.tipo !== 'cartao'); const cart = unicos.filter((l) => l.tipo === 'cartao');
      const efeito = arred(d.saldo - d.inicial);
      return `${conta.length ? `<div class="sec">Mexem no saldo · ${efeito >= 0 ? '+' : '−'}${brl(Math.abs(efeito))}</div><div class="lista">${conta.map((l) => linhaLanc(l)).join('')}</div>` : ''}
        ${cart.length ? `<div class="sec">Compras no cartão · vão para a fatura</div><div class="lista">${cart.map((l) => linhaLanc(l)).join('')}</div>` : ''}`;
    })()}
    ${iso === A.hoje && A.C.todos.some((l) => l._atrasado) ? '<p class="txt">Itens atrasados (de dias anteriores, ainda não pagos) contam hoje.</p>' : ''}
    <div class="form-pe"><button class="btn pri largo" data-a="add-dia">adicionar em ${ddmm(iso)}</button></div>`;
  }, { titulo: `${SEMANA[diaSemana(iso)]}, ${ddmmaa(iso)}` });
  el.addEventListener('click', (e) => { if (e.target.closest('[data-a=add-dia]')) abrirAdicionar({ data: iso }); });
}

// ------------------------------------------------------------------ cadastros simples
function formSimples(titulo, campos, valores, { aoSalvar, aoExcluir, extra = '' } = {}) {
  const html = `<form class="fs" style="padding-top:12px">${campos.map((c) => {
    const v = valores[c.k] ?? c.padrao ?? '';
    if (c.tipo === 'check') return `<label class="check"><input type="checkbox" name="${c.k}"${v ? ' checked' : ''}> ${c.r}</label>`;
    if (c.tipo === 'cor') { const livre = v && !ehDaPaleta(v); const b = (k, on, r, st) => `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${on}" data-corf="${k}" aria-label="${r}" style="--k:${st}">${k ? '' : 'auto'}</button>`; return `<div class="fs-cor" data-campo="${c.k}"><span>${c.r}</span><input type="hidden" name="${c.k}" value="${esc(v)}"><div>${c.auto ? b('', !v, 'Automática', 'transparent') : ''}${CORES_CARTAO.map(([h, n]) => b(h, h.toLowerCase() === String(v).toLowerCase(), n, h)).join('')}<button type="button" class="outra${livre ? ' on' : ''}" aria-pressed="${!!livre}" data-corf="livre" aria-label="Outra cor" ${livre ? `style="--k:${esc(v)}"` : ''}>${livre ? '' : ic('mais')}</button></div></div>`; }
    if (c.tipo === 'select') return `<label>${c.r}<select name="${c.k}">${c.opcoes.map(([o, r]) => `<option value="${esc(o)}"${String(v) === String(o) ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>`;
    return `<label>${c.r}<input name="${c.k}" ${c.tipo === 'num' ? 'inputmode="decimal"' : c.tipo ? `type="${c.tipo}"` : ''} value="${esc(c.tipo === 'num' && v !== '' ? fmtNum.format(Number(v) || 0) : v)}" ${c.obrig ? 'required' : ''} ${c.attrs || ''}>${c.dica ? `<small style="font-weight:400">${c.dica}</small>` : ''}</label>`;
  }).join('')}${extra}<button class="btn pri largo">Salvar</button>${aoExcluir ? '<button type="button" class="link" data-excl style="color:var(--neg)">Excluir</button>' : ''}</form>`;
  const el = abrirCamada(html, { titulo: esc(titulo) });
  el.addEventListener('click', async (e) => { const b = e.target.closest('[data-corf]'); if (!b) return; const g = b.closest('.fs-cor'); const inp = g.querySelector('input'); let v = b.dataset.corf; if (v === 'livre') { const nome = el.querySelector('[name=nome]')?.value || 'cartão'; const am = (h) => [['#FFFFFF', '#18202C', 'No claro'], ['#161D26', '#E5EAF1', 'No escuro']].map(([s, t, n]) => `<div class="cr-t k" style="background:${Ajustes.mistura(h, s, 0.4)};color:${t}"><small>${n}</small><em>${esc(nome)}</em><strong>${brl(1234.56)}</strong></div>`).join(''); v = await escolherCorLivre({ cor: /^#[0-9a-f]{6}$/i.test(inp.value) ? inp.value : '#C2557A', amostra: am, acertar: Ajustes.tomCartao }); if (!v) return; }
    inp.value = v; const livre = v && !ehDaPaleta(v); g.querySelectorAll('[data-corf]').forEach((x) => { const on = x.dataset.corf === 'livre' ? !!livre : x.dataset.corf.toLowerCase() === v.toLowerCase(); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); const o = g.querySelector('.outra'); if (livre) { o.style.setProperty('--k', v); o.innerHTML = ''; } else { o.style.removeProperty('--k'); o.innerHTML = ic('mais'); } });
  el.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(e.target); const out = {};
    for (const c of campos) { const raw = fd.get(c.k); out[c.k] = c.tipo === 'check' ? raw === 'on' : c.tipo === 'num' ? (raw === '' || raw === null ? (c.vazio ? null : 0) : lerNumero(raw)) : c.tipo === 'number' ? Number(raw) : (raw || '').trim(); }
    const erro = await aoSalvar(out); if (erro) { toast(erro); return; }
    fecharCamada();
  };
  if (aoExcluir) el.querySelector('[data-excl]').onclick = async () => { if (await aoExcluir()) fecharCamada(); };
  return el;
}
function formConta(c = {}) { if (soOlhar()) return;
  formSimples(c.id ? 'conta' : 'nova conta', [{ k: 'nome', r: 'Nome', obrig: true }, { k: 'saldo_inicial', r: 'Saldo inicial (R$)', tipo: 'num' }, { k: 'data_inicial', r: 'Data do saldo inicial', tipo: 'date', padrao: A.hoje },
    { k: 'limite', r: 'Limite da conta / cheque especial (R$)', tipo: 'num', dica: 'O saldo pode ficar negativo até esse valor; o socorro dos porquinhos só entra se passar dele.' },
    { k: 'cor', r: 'Cor', tipo: 'cor', padrao: '#3E8E5A' }, { k: 'principal', r: 'Conta principal (salário e fixos caem aqui)', tipo: 'check', padrao: !A.E.contas.length }, { k: 'ativo', r: 'Ativa', tipo: 'check', padrao: true }], c,
  { aoSalvar: async (v) => { await alterar((E) => { let x = E.contas.find((y) => y.id === c.id); if (!x) { x = { id: uid('C') }; E.contas.push(x); } Object.assign(x, v); const out = [x]; if (v.principal) for (const y of E.contas) if (y.id !== x.id && y.principal) { y.principal = false; out.push(y); } return out; }, 'Conta salva'); },
    aoExcluir: c.id ? async () => { const n = A.E.lancamentos.filter((l) => l.conta_id === c.id || l.conta_destino_id === c.id).length; if (n) { toast(`A conta tem ${n} lançamento(s): desative em vez de excluir`); return false; } if (!(await confirmar('Excluir a conta?', 'Excluir'))) return false; await alterar((E, t) => { excluirRegistro(E, 'contas', c.id, t); }, 'Conta excluída'); return true; } : null });
}
function formCartao(c = {}) { if (soOlhar()) return;
  // faturas que podem ser a primeira a valer: por padrão, a mais antiga que ainda não foi paga
  const h = ymDe(A.hoje); const aberta = c.id ? A.C.faturas.find((f) => f.cartao_id === c.id && f.devedor > 0.004 && f.real > 0.004 && f.ref >= somaMes(h, -3))?.ref : null; const desde = c.pagador_desde || aberta || h; const refs = [...new Set([desde, ...[-2, -1, 0, 1, 2].map((i) => somaMes(h, i))])].sort();
  const el = formSimples(c.id ? 'cartão' : 'adicionar cartão', [{ k: 'nome', r: 'Nome', obrig: true }, { k: 'limite', r: 'Limite (R$)', tipo: 'num' }, { k: 'fechamento', r: 'Dia do fechamento', tipo: 'number', padrao: 1, attrs: 'min="1" max="31"' },
    { k: 'vencimento', r: 'Dia do vencimento', tipo: 'number', padrao: 10, attrs: 'min="1" max="31"' }, { k: 'conta_id', r: 'Fatura paga pela conta', tipo: 'select', opcoes: A.E.contas.map((x) => [x.id, x.nome]), padrao: A.C.principal },
    { k: 'outro', r: 'Outra pessoa paga esta fatura (não conta no meu saldo)', tipo: 'check' }, { k: 'pagador', r: 'Quem paga', padrao: 'Família' }, { k: 'pagador_desde', r: 'A partir da fatura de', tipo: 'select', opcoes: refs.map((r) => [r, mesNome(r)]), padrao: desde },
    { k: 'cor', r: 'Cor', tipo: 'cor', auto: true, padrao: '' },
    { k: 'ativo', r: 'Ativo', tipo: 'check', padrao: true }], { ...c, cor: c.cor && (c.cor_livre || ehDaPaleta(c.cor)) ? c.cor : '', outro: !!c.pagador, pagador: c.pagador || undefined },
  { aoSalvar: async (v) => { if (!v.cor) v.cor = null; v.cor_livre = !!v.cor && !ehDaPaleta(v.cor); if (v.outro) v.pagador = v.pagador || 'Família'; else { v.pagador = null; v.pagador_desde = null; } delete v.outro; if (!(v.fechamento >= 1 && v.fechamento <= 31 && v.vencimento >= 1 && v.vencimento <= 31)) return 'Dias entre 1 e 31'; await alterar((E) => { let x = E.cartoes.find((y) => y.id === c.id); if (!x) { x = { id: uid('K') }; E.cartoes.push(x); } Object.assign(x, v); return [x]; }, 'Cartão salvo'); },
    aoExcluir: c.id ? async () => { const n = A.E.lancamentos.filter((l) => l.cartao_id === c.id).length; if (n) { toast(`O cartão tem ${n} lançamento(s): desative em vez de excluir`); return false; } if (!(await confirmar('Excluir o cartão?', 'Excluir'))) return false; await alterar((E, t) => { excluirRegistro(E, 'cartoes', c.id, t); }, 'Cartão excluído'); return true; } : null });
  const on = el.querySelector('[name=outro]'); const ver = () => { for (const k of ['pagador', 'pagador_desde']) el.querySelector(`[name=${k}]`).closest('label').hidden = !on.checked; }; on.addEventListener('change', ver); ver();
}
function formPorquinho(p = {}) { if (soOlhar()) return;
  const saldo = p.id ? A.C.saldoPorquinho(p.id) : 0;
  const movs = p.id ? A.C.todos.filter((l) => l.porquinho_id === p.id).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 30) : [];
  formSimples(p.id ? p.nome : 'novo porquinho', [{ k: 'nome', r: 'Nome', obrig: true }, { k: 'meta', r: 'Meta (R$)', tipo: 'num' },
    { k: 'data_meta', r: 'Até quando', tipo: 'date' }, { k: 'rentabilidade', r: 'Onde/rentabilidade (ex.: 115% do CDI)' },
    ...(p.id ? [] : [{ k: 'saldo_existente', r: 'Já tem saldo? Saldo atual (R$)', tipo: 'num', dica: 'Para um cofrinho que já existe: entra só no porquinho, sem tirar das suas contas.' },
      { k: 'rend_existente', r: 'Quanto desse saldo é rendimento (R$)', tipo: 'num', dica: 'Opcional. Aparece em azul ao lado do saldo, como o quanto já rendeu.' }])], p,
  { extra: `<button type="button" class="link-p" data-a="reserva">${ic('boia')} Calcular a reserva de emergência</button>` + (p.id ? `<p>Saldo hoje: <b>${brl(saldo)}</b></p>${movs.length ? `<div class="lista" style="margin:0 -16px">${movs.map((l) => linhaLanc(l, { mostrarData: true, doPq: true })).join('')}</div>` : ''}` : ''),
    aoSalvar: async (v) => {
      const saldoEx = arred(Number(v.saldo_existente) || 0); const rendEx = arred(Math.min(saldoEx, Math.max(0, Number(v.rend_existente) || 0)));
      delete v.saldo_existente; delete v.rend_existente;
      await alterar((E) => {
        let x = E.porquinhos.find((y) => y.id === p.id); if (!x) { x = { id: uid('P'), ordem: E.porquinhos.length }; E.porquinhos.push(x); }
        Object.assign(x, v); const out = [x];
        // cofrinho que já existe: o saldo entra como ajuste do próprio porquinho (não mexe nas contas); a parte que não é rendimento conta como já guardada
        if (saldoEx > 0) { const l = { id: uid('L'), tipo: 'ajuste', porquinho_id: x.id, conta_id: null, valor: saldoEx, data: A.hoje, pago: true, descricao: 'Saldo de quando o porquinho foi criado', inicial: true, aporte: arred(saldoEx - rendEx), tags: [] }; E.lancamentos.push(l); out.push(l); }
        return out;
      }, saldoEx > 0 ? `Porquinho criado com ${brl(saldoEx)}` : 'Porquinho salvo');
    },
    aoExcluir: p.id ? async () => { const n = A.E.lancamentos.filter((l) => l.porquinho_id === p.id).length; if (!(await confirmar(n ? `Excluir o porquinho? Os ${n} lançamento(s) dele continuam no histórico das contas, sem porquinho.` : 'Excluir o porquinho?', 'Excluir'))) return false; await alterar((E, t) => { excluirRegistro(E, 'porquinhos', p.id, t); }, 'Excluído'); return true; } : null });
}
function acertarFatura(cid, ref) {
  const f = A.C.faturas.find((x) => x.cartao_id === cid && x.ref === ref); if (!f) return;
  const id = `AJF-${cid}-${ref}`;
  const atual = A.E.lancamentos.find((l) => l.id === id);
  const semAcerto = arred(f.total - (atual ? Number(atual.valor) || 0 : 0) - f.compras.filter((l) => l.prevista).reduce((a, l) => a + (Number(l.valor) || 0), 0));
  formSimples(`acertar fatura ${mesCurto(ref)}`, [{ k: 'valor', r: 'Valor da fatura no banco (R$)', tipo: 'num', obrig: true }], { valor: f.total - f.compras.filter((l) => l.prevista).reduce((a, l) => a + (Number(l.valor) || 0), 0) },
    { extra: `<p>Somado no app: <b>${brl(semAcerto)}</b>${atual ? ` + acerto atual de ${brl(atual.valor)}` : ''}. A diferença vira um lançamento "Acerto da fatura" no próprio cartão, sem categoria de gasto, e a fatura passa a bater com o banco.</p>`,
      aoSalvar: async (v) => {
        const dif = arred(v.valor - semAcerto);
        await alterar((E, t) => {
          if (Math.abs(dif) < 0.01) { if (atual) excluirRegistro(E, 'lancamentos', id, t); return []; }
          let x = E.lancamentos.find((l) => l.id === id);
          if (!x) { x = { id, tipo: 'cartao', descricao: 'Acerto da fatura (valor do banco)', cartao_id: cid, fatura: ref, data: addDias(f.fechamento, -1), categoria: 'Ajuste de fatura', tags: [] }; E.lancamentos.push(x); }
          x.valor = dif; return [x];
        }, Math.abs(dif) < 0.01 ? 'A fatura já batia com o banco' : `Fatura acertada (${brlSinal(dif)})`);
      } });
}
async function confirmarNaFatura(ids, sim = true) { if (soOlhar()) return;
  await alterar((E) => { const out = []; for (const id of ids) { const x = E.lancamentos.find((y) => y.id === id); if (!x) continue; if (sim) x.confirmado = true; else delete x.confirmado; out.push(x); } return out; },
    sim ? (ids.length > 1 ? `${ids.length} confirmadas na fatura` : 'Confirmado na fatura') : 'Voltou para previsto');
}
function verFatura(cid, ref) {
  const achar = () => A.C.faturas.find((x) => x.cartao_id === cid && x.ref === ref);
  if (!achar()) return;
  let so = null; // categoria escolhida na faixa
  const el = abrirViva(() => { const f = achar() || faturaVazia(cid, ref);
    return `<div class="acoes" style="padding:14px 16px 2px;gap:8px;flex-wrap:wrap"><button class="btn pri" data-a="gasto-cartao" data-id="${esc(cid)}" data-ref="${ref}">${ic('mais')} adicionar compra</button><button class="btn" data-a="importar" data-cartao="${esc(cid)}" data-ref="${ref}">${ic('foto')} importar</button></div><div class="resumo"><div class="kpi"><small>lançado</small><b>${brl(f.real)}${botaoCopiar('o valor da fatura')}</b><span>${f.compras.filter((l) => !l.prevista && !l._aConfirmar).length} compra(s)${f.previsto > 0.004 ? ` · + ${brl(f.previsto)} previsto = ${brl(f.total)}` : ''}</span></div><div class="kpi"><small>${f.situacao}</small><b>${brl(f.devedor)}</b><span>vence ${ddmm(f.vencimento)}</span></div></div>${precisaPagar(f) ? `<div class="acoes" style="padding:0 16px 4px"><button class="btn pri" data-pagar-fatura="${esc(cid)}|${ref}">${ic('ok')} pagar ${brl(f.devedor)}</button></div>` : ''}
    ${listasFatura(f, cid, ref, so)}`; }, { titulo: `${esc(nomeCartao(cid))} · ${mesCurto(ref)}` });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-fcat]'); if (b) { so = so === b.dataset.fcat ? null : b.dataset.fcat; atualizarVivas(); } });
}

// ------------------------------------------------------------------ socorro / respiro / salário
async function programarSocorro() { if (soOlhar()) return;
  const so = socorro(A.C); if (!so.precisa || !so.coberto) return;
  const conta = A.C.principal;
  const txt = `${so.etapas.map((e) => `${brl(e.coberto)} em ${ddmm(e.data)}`).join(' + ')}${so.devolucao ? `, devolvendo em ${ddmm(so.devolucao)}` : ''}`;
  if (!(await confirmar(`Programar o socorro: retirar ${txt}? Os resgates e a devolução entram como "a pagar"; dê baixa quando fizer no banco.`, 'Programar'))) return;
  await alterar((E) => {
    const out = []; const tag = 'socorro';
    for (const e of so.etapas) for (const it of e.itens) if (it.retirar > 0) {
      const x = { id: uid('L'), tipo: 'resgate', valor: it.retirar, descricao: `Socorro · retirada de ${nomePq(it.pid)}`, data: e.data, pago: false, conta_id: conta, porquinho_id: it.pid, categoria: 'Investimentos', tags: [tag], obs: so.devolucao ? `devolver em ${ddmmaa(so.devolucao)}` : null };
      E.lancamentos.push(x); out.push(x);
      if (so.devolucao) { const d = { id: uid('L'), tipo: 'economia', valor: x.valor, descricao: `Socorro · devolução para ${nomePq(it.pid)}`, data: so.devolucao, pago: false, conta_id: conta, porquinho_id: it.pid, categoria: 'Investimentos', tags: [tag], espelho_de: x.id }; x.espelho = d.data; x.espelho_id = d.id; E.lancamentos.push(d); out.push(d); }
    }
    return out;
  }, 'Socorro programado');
}
// ------------------------------------------------------------------ indicadores: como funciona + o que compõe
function explicarIndicador(k) {
  const C = A.C;
  if (k === 'livre') {
    const lv = livrePorDia(C);
    abrirCamada(`<p class="txt" style="font-size:15px">Quanto dá para gastar em <b>diários</b> por dia, de hoje até o fim do mês, sem o saldo ficar abaixo do colchão nos próximos ${lv.meses} meses.</p>
      <div class="lista">
        <div class="item"><span class="tx"><b>menor saldo previsto</b><small>${ddmm(lv.menor.data)}, já contando contas, faturas e previsões</small></span><span class="vl">${brl(lv.menor.saldo)}</span></div>
        <div class="item"><span class="tx"><b>colchão</b><small>em Configurações</small></span><span class="vl">− ${brl(lv.colchao)}</span></div>
        <div class="item"><span class="tx"><b>diários já previstos</b><small>média de ${brl(lv.media)} por dia até o fim do mês</small></span><span class="vl">+ ${brl(lv.previsto)}</span></div>
        <div class="item"><span class="tx"><b>÷ ${lv.dias} dia(s)</b><small>de hoje até o fim do mês</small></span><span class="vl"><b>${brl(lv.valor)}</b></span></div></div>
      <p class="txt">Gastando até isso por dia, o saldo não fica abaixo do colchão. Um gasto grande hoje diminui o valor dos próximos dias.</p>`, { titulo: 'livre para diários' });
    return;
  }
  const ym = A.ui.totMes || ymDe(A.hoje);
  const txt = { performance: 'Performance = entradas − saídas − diários − economias − gastos com cartão − previsões do resto do mês. Positivo: está sobrando; negativo: está gastando mais do que entra.',
    custo: 'Custo de vida = saídas + diários + gastos com cartão (pela data da compra) + previsões do resto do mês. Pagamentos de fatura não entram para não contar duas vezes.',
    diario: 'Diário médio = diários lançados até hoje ÷ dias que já passaram no mês. A previsão usa a média dos últimos 90 dias.' }[k];
  const tipos = { performance: ['entrada', 'saida', 'diario', 'economia', 'resgate', 'cartao'], custo: ['saida', 'diario', 'cartao'], diario: ['diario'] }[k] || [];
  const L = lancsDoMes(C, ym).filter((l) => tipos.includes(l.tipo) && (k !== 'diario' || l.data <= A.hoje));
  const P = k === 'diario' ? [] : C.todos.filter((l) => l.prevista && ymDe(l.data) === ym);
  const grupos = tipos.map((t) => [TIPOS[t].nome, L.filter((l) => l.tipo === t)]).filter(([, g]) => g.length);
  if (P.length) grupos.push(['previsões', P]);
  const tot = (g) => g.reduce((a, l) => a + (Number(l.valor) || 0), 0);
  abrirCamada(`<p class="txt" style="font-size:15px">${txt}</p>${grupos.map(([n, g]) => `<div class="sec">${esc(n)} · ${brl(tot(g))}</div><div class="lista">${g.sort((a, b) => a.data.localeCompare(b.data)).map((l) => linhaLanc(l, { mostrarData: true })).join('')}</div>`).join('') || '<p class="txt">Nada lançado neste mês.</p>'}`,
    { titulo: `${{ performance: 'performance', custo: 'custo de vida', diario: 'diário médio' }[k]} · ${mesCurto(ym)}` });
}

// ------------------------------------------------------------------ rendimento pelo saldo: você informa quanto tem hoje, o app calcula quanto rendeu
function rendimentoPeloSaldo(pid) { if (soOlhar()) return;
  const p = A.E.porquinhos.find((x) => x.id === pid); if (!p) return;
  const noApp = arred(A.C.saldoPorquinho(pid, A.hoje)); const rendeu = rendeuPorquinho(A.C, pid);
  formSimples(`rendimento · ${p.nome}`, [{ k: 'saldo', r: 'Quanto tem hoje no banco (R$)', tipo: 'num', vazio: true, dica: `No app: ${brl(noApp)}. A diferença vira o rendimento de hoje.` },
    { k: 'rend', r: 'Quanto já rendeu, segundo o banco (R$)', tipo: 'num', vazio: true, dica: `No app: ${brl(rendeu)}. Só corrige o total rendido: o saldo não muda.` }], { saldo: '', rend: '' }, {
    extra: '<p>Preencha só o que não bate. Nenhum dos dois mexe nas contas.</p>',
    aoSalvar: async (v) => {
      const tem = (x) => x !== null; if ([v.saldo, v.rend].some((x) => tem(x) && !Number.isFinite(x))) return 'Confira o valor digitado'; const real = arred(Number(v.saldo) || 0); const dif = tem(v.saldo) ? arred(real - noApp) : 0; const mexeSaldo = Math.abs(dif) >= 0.01;
      const falta = tem(v.rend) ? arred((Number(v.rend) || 0) - rendeu - dif) : 0; const mexeRend = Math.abs(falta) >= 0.01; // a diferença do saldo já conta como rendimento
      if (!mexeSaldo && !mexeRend) { toast(tem(v.saldo) || tem(v.rend) ? 'Já estava igual ao banco' : 'Nada para acertar'); return; }
      await alterar((E) => {
        const out = [];
        // rendeu: lança o rendimento; diminuiu (IOF, taxa): ajusta o saldo para o valor do banco
        if (mexeSaldo) { const l = dif > 0
          ? { id: uid('L'), tipo: 'rendimento', porquinho_id: pid, conta_id: null, valor: dif, data: A.hoje, pago: true, descricao: `Rendimento ${p.nome}`, tags: [] }
          : { id: uid('L'), tipo: 'ajuste', porquinho_id: pid, conta_id: null, valor: real, data: A.hoje, pago: true, descricao: `Saldo do banco (${p.nome})`, tags: [] }; E.lancamentos.push(l); out.push(l); }
        if (mexeRend) { const x = E.porquinhos.find((y) => y.id === pid); x.rend_acerto = arred((Number(x.rend_acerto) || 0) + falta); out.push(x); }
        return out;
      }, mexeRend ? `Total rendido: ${brl(v.rend)}` : dif > 0 ? `Rendeu ${brl(dif)}` : `Saldo ajustado: ${brl(dif)}`);
    },
  });
}

// ------------------------------------------------------------------ o que vai ser guardado e atrapalha o socorro
function verAtrapalha() { if (soOlhar()) return;
  const r = A.atrapalha; if (!r) { toast('Nada do que você vai guardar está atrapalhando'); return; }
  const on = new Set(r.usar); const m0 = r.medir(new Set()); const ajudam = r.ajudam(); let todos = ajudam.length === r.usar.size;
  const el = abrirCamada('<div class="at"></div>', { titulo: 'o que impede a devolução', ajuda: 'Os marcados são o mínimo que você deixaria de guardar para o socorro conseguir devolver tudo o que der. Pode trocar por outro que também ajude. Congelar deixa o lançamento na lista, sem contar no saldo. Para voltar atrás, descongele o lançamento ou toque em desfazer. O que se repete continua nos outros meses.' }); const c = el.querySelector('.at');
  const pinta = () => {
    const m = r.medir(on); const soma = arred(r.itens.filter((x) => on.has(x.l.id)).reduce((a, x) => a + x.valor, 0)); const lin = (n, a, z, cls = '') => `<div class="item"><span class="tx"><b>${n}</b></span><span class="vl"><small class="mut">${a} →</small> <b class="${cls}">${z}</b></span></div>`;
    const mostra = todos ? ajudam : ajudam.filter((x) => r.usar.has(x.l.id)); c.innerHTML = `<p class="txt" style="padding-top:12px"><b>${brl(m0.sem)}</b> do que o socorro tira não têm data para voltar, porque o dinheiro vai para ${mostra.length === 1 && !todos ? 'este valor' : 'estes valores'} a guardar:</p><div class="lista">${mostra.map((x) => `<label class="item"><input type="checkbox" data-id="${esc(x.l.id)}"${on.has(x.l.id) ? ' checked' : ''}><span class="tx"><b>${esc(x.l.descricao || 'Guardar')}</b><small>${ddmmA(x.l.data)} · ${esc(nomePq(x.l.porquinho_id))}</small></span><span class="vl">${brl(x.valor)}</span></label>`).join('')}</div>${todos ? '' : `<button type="button" class="link-p" data-outros>ver outros que também ajudam (${ajudam.length - r.usar.size})</button>`}
      <div class="sec">Se você não guardar os marcados</div><div class="lista">${lin('tirar dos porquinhos', brl(m0.retira), brl(m.retira))}${lin('fica sem devolver', brl(m0.sem), brl(m.sem), m.sem < 0.01 ? 'pos' : 'neg')}${m.volta ? lin('termina de devolver', m0.volta && m0.sem < 0.01 ? ddmmA(m0.volta) : 'sem data', m.sem < 0.01 ? ddmmA(m.volta) : 'só uma parte') : ''}</div>
      <p class="txt">O dinheiro que iria para guardar repõe primeiro o que saiu dos porquinhos.</p><div class="form-pe"><button class="btn largo salvar" data-congela${on.size ? '' : ' disabled'}>${on.size ? `Congelar ${on.size === 1 ? 'este' : `os ${on.size}`} (${brl(soma)})` : 'Marque algum'}</button></div>`;
  }; pinta();
  c.addEventListener('change', (e) => { const id = e.target.dataset.id; if (!id) return; if (e.target.checked) on.add(id); else on.delete(id); pinta(); });
  c.addEventListener('click', async (e) => { if (e.target.closest('[data-outros]')) { todos = true; pinta(); return; } if (!e.target.closest('[data-congela]') || !on.size) return; fecharCamada(); await alterar((E) => { const out = E.lancamentos.filter((l) => on.has(l.id)); for (const l of out) l.congelado = true; return out; }, on.size === 1 ? 'Valor a guardar congelado' : `${on.size} valores a guardar congelados`); });
}

// ------------------------------------------------------------------ redistribuir economias programadas
/** A conta segue a visão da tela, e dá para trocar aqui: com previsões ou só pelo lançado. */
function abrirRedistribuir(soReal = !!A.ui.soReal) { if (soOlhar()) return;
  const r = redistribuirEconomias(calcular(comVisao(A.E, { soReal }), A.hoje));
  if (!r.pend.length) { toast('Nenhuma economia programada'); return; }
  const mudam = r.movs.filter((m) => !m.igual && m.partes.length);
  const pq = (id) => nomePq(id);
  const linhas = r.movs.map((m) => `<div class="item rd-item${m.igual ? ' rd-igual' : ''}"><span class="tx"><b>${esc(m.l.descricao)} <span class="mut" style="font-weight:500">· ${esc(pq(m.l.porquinho_id))}</span></b>
      <small>${m.igual ? `fica em ${ddmmA(m.l.data)}` : `${m.partes.length ? `${ddmmA(m.l.data)} → ` : `fica em ${ddmmA(m.l.data)}`}${m.partes.map((p) => `<b>${ddmmA(p.data)}</b>${m.partes.length > 1 || m.resta ? ` (${brl(p.valor)})` : ''}`).join(' + ')}${m.resta >= 0.01 ? ` · <span class="neg">${brl(m.resta)} não cabe: o saldo já fica em ${brl(m.trava.saldo)} em ${ddmmA(m.trava.data)}${m.trava.prev ? ', com as previsões' : ''}</span>` : ''}`}</small></span><span class="vl">${brl(m.l.valor)}</span></div>`).join('');
  abrirCamada(`<p class="txt" style="padding-top:12px">Recoloca cada economia que ainda não foi feita na primeira data em que cabe sem o saldo das contas ficar abaixo de ${brl(r.colchao)}: a data original ou o próximo dia de entrada (salário, 13º). Se só cabe parte, guarda a parte e o resto vai para a entrada seguinte. A ordem e os porquinhos não mudam.${r.comPrev ? ` As previsões contam só nos próximos ${r.janela} ${r.janela > 1 ? 'meses' : 'mês'}; daí em diante, vale o que está lançado.` : ''}</p>
    <div class="chips" role="group" aria-label="Contar">${[[false, 'com previsões'], [true, 'só o lançado']].map(([v, n]) => `<button type="button" class="chip${v === soReal ? ' on' : ''}" data-rd-v="${v ? 1 : ''}" aria-pressed="${v === soReal}">${n}</button>`).join('')}</div>
    <div class="lista">
      <div class="item"><span class="tx"><b>pior saldo</b><small>antes → depois</small></span><span class="vl"><span class="${corSaldo(r.menorAntes.saldo)}">${brl(r.menorAntes.saldo)}</span> → <b class="${corSaldo(r.menorDepois.saldo) || 'pos'}">${brl(r.menorDepois.saldo)}</b></span></div>
    </div>
    <div class="sec">${mudam.length ? `${mudam.length} de ${r.movs.length} muda${mudam.length > 1 ? 'm' : ''} de data` : r.sobra.length ? 'nada muda de data' : 'todas cabem na data em que estão'}</div><div class="lista">${linhas}</div>
    <div class="form-pe"><button class="btn largo salvar" data-aplicar-rd${mudam.length ? '' : ' disabled'}>Aplicar</button></div>`, { titulo: 'redistribuir economias', ajuda: 'Nada muda até você tocar em Aplicar. Antes, o app guarda uma versão para dar para voltar.' });
  document.querySelectorAll('[data-rd-v]').forEach((x) => { x.onclick = () => { if (!!x.dataset.rdV === soReal) return; fecharCamada(); setTimeout(() => abrirRedistribuir(!!x.dataset.rdV), 60); }; });
  document.querySelector('[data-aplicar-rd]').onclick = async () => {
    await guardarVersao('antes de redistribuir economias', true);
    await alterar((E) => {
      const out = [];
      for (const m of mudam) {
        const l = E.lancamentos.find((x) => x.id === m.l.id); if (!l) continue;
        if (!m.partes.length) continue; // não coube nada: fica como está (o aviso de socorro continua)
        const [p1, ...outras] = m.partes;
        if (m.resta >= 0.01) outras.push({ data: addMeses(m.partes[m.partes.length - 1].data, 1), valor: m.resta }); // o que não coube fica para depois, sem sumir
        l.data = p1.data; l.valor = p1.valor; delete l.pago_em; out.push(l);
        for (const p of outras) { const x = { ...l, id: uid('L'), serie_id: null, data: p.data, valor: p.valor, tags: [...(l.tags || [])] }; E.lancamentos.push(x); out.push(x); }
      }
      return out;
    }, `${mudam.length} economia(s) redistribuída(s)`);
    fecharCamada();
  };
}

/** Guardar o respiro: divide entre os porquinhos, com o valor de cada um à mão. Com um porquinho só, vai direto ao lançamento. */
function guardarRespiro() { if (soOlhar()) return;
  const rs = respiro(A.C); if (!(rs.valor > 0)) { toast('Sem respiro no momento'); return; }
  const pqs = A.E.porquinhos.filter((p) => !p.arquivado);
  if (pqs.length < 2) { abrirForm({ tipo: 'economia', valor: rs.valor, data: rs.data, descricao: 'Guardar (respiro)', ...(pqs[0] ? { porquinho_id: pqs[0].id } : {}) }); return; }
  const cfg = A.E.config.respiro || {}; const contas = A.E.contas.filter((c) => c.ativo !== false);
  let fora = (cfg.fora || []).filter((id) => pqs.some((p) => p.id === id)); if (fora.length === pqs.length) fora = [];
  const modos = [['igual', 'partes iguais'], ['meta', 'pelo que falta na meta'], ['saldo', 'pelo saldo de cada um']].filter(([k]) => k !== 'meta' || pqs.some((p) => Number(p.meta) > 0));
  const modo = modos.some(([k]) => k === cfg.dividir) ? cfg.dividir : 'igual';
  const el = abrirCamada(`<form class="sim gr">
    <div class="valor"><span>R$</span><input data-g="total" inputmode="decimal" value="${fmtNum.format(rs.valor)}" aria-label="Valor a guardar"></div>
    <label class="campo">${ic('porco')}<span class="rot">dividir</span><span class="esp"></span><select data-g="modo">${modos.map(([k, n]) => `<option value="${k}"${k === modo ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    ${pqs.map((p) => { const m = planoMeta(A.C, p); return `<div class="campo gr-pq" data-pq-linha="${esc(p.id)}"><label class="gr-nome"><input type="checkbox" data-g="usa"${fora.includes(p.id) ? '' : ' checked'}><span><b>${esc(p.nome)}</b><small><i>tem ${brl(A.C.saldoPorquinho(p.id, A.hoje))}</i>${m ? ` <i>${m.falta > 0 ? `faltam ${brl(m.falta)}` : 'meta atingida'}</i>` : ''}</small></span></label><input class="gr-v" data-g="v" inputmode="decimal" aria-label="Quanto guardar em ${esc(p.nome)}"></div>`; }).join('')}
    ${contas.length > 1 ? `<label class="campo">${ic('banco')}<span class="rot">sai da conta</span><span class="esp"></span><select data-g="conta">${contas.map((c) => `<option value="${esc(c.id)}"${c.id === A.C.principal ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>` : ''}
    <label class="campo">${ic('cal')}<span class="rot">quando</span><span class="esp"></span><input type="date" data-g="data" value="${rs.data}"></label>
    <label class="campo gr-nome"><input type="checkbox" data-g="pago"${rs.ehHoje ? ' checked' : ''}><span><b>já guardei no banco</b><small>sem marcar, fica a guardar</small></span></label>
    <p class="txt gr-aviso" aria-live="polite" hidden></p>
    <div class="form-pe"><button class="btn largo salvar">guardar</button></div></form>`, { titulo: 'guardar o respiro', ajuda: 'O valor é dividido entre os porquinhos marcados. Dá para mudar o total ou o valor de cada um. Quem chega na meta para de receber enquanto houver outro que precise. O app lembra o jeito de dividir e quem ficou de fora.' });
  const q = (k) => el.querySelector(`[data-g=${k}]`); const linhas = [...el.querySelectorAll('[data-pq-linha]')].map((n) => ({ n, id: n.dataset.pqLinha, usa: n.querySelector('[data-g=usa]'), v: n.querySelector('[data-g=v]') }));
  const num = (i) => Math.max(0, lerNumero(i.value) || 0); const soma = () => arred(linhas.reduce((a, l) => a + (l.usa.checked ? num(l.v) : 0), 0));
  const foraAgora = () => linhas.filter((l) => !l.usa.checked).map((l) => l.id);
  const conferir = () => {
    const t = soma(); const av = el.querySelector('.gr-aviso'); av.hidden = !(t > rs.valor + 0.004); if (!av.hidden) av.innerHTML = `Passa ${brl(t - rs.valor)} do que dá para guardar (${brl(rs.valor)}): o saldo pode ficar abaixo de ${brl(rs.colchao)}.`;
    for (const l of linhas) { l.n.classList.toggle('gr-fora', !l.usa.checked); l.v.disabled = !l.usa.checked; }
    el.querySelector('.salvar').disabled = !(t > 0);
  };
  const dividir = () => { const D = dividirGuardar(A.C, num(q('total')), q('modo').value, foraAgora()); for (const l of linhas) l.v.value = fmtNum.format(D.find((x) => x.id === l.id)?.valor || 0); conferir(); };
  el.addEventListener('input', (e) => { const k = e.target.dataset.g; if (k === 'total') dividir(); else if (k === 'v') { q('total').value = fmtNum.format(soma()); conferir(); } });
  el.addEventListener('change', (e) => { const k = e.target.dataset.g; if (k === 'usa' || k === 'modo') dividir(); else if (k === 'data') q('pago').checked = q('data').value <= A.hoje; });
  el.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); const partes = linhas.filter((l) => l.usa.checked).map((l) => ({ id: l.id, valor: arred(num(l.v)) })).filter((x) => x.valor > 0); if (!partes.length) return;
    const data = q('data').value || A.hoje; const pago = q('pago').checked; const conta = q('conta')?.value || A.C.principal; const jeito = q('modo').value; const f = foraAgora();
    fecharCamada();
    await alterar((E) => {
      const out = partes.map((x) => ({ id: uid('L'), tipo: 'economia', valor: x.valor, descricao: 'Guardar (respiro)', data, pago, ...(pago && data > A.hoje ? { pago_em: A.hoje } : {}), conta_id: conta, porquinho_id: x.id, categoria: 'Investimentos', tags: [] }));
      E.lancamentos.push(...out); E.config.respiro = { ...E.config.respiro, dividir: jeito, fora: f }; return [...out, E.config];
    }, `${brl(partes.reduce((a, x) => a + x.valor, 0))} ${pago ? 'guardados' : 'a guardar'} em ${partes.length} porquinho${partes.length > 1 ? 's' : ''}`);
  };
  dividir();
}
function programarSalario() { if (soOlhar()) return;
  const c = A.E.config;
  formSimples('programar salário', [{ k: 'v1', r: `Adiantamento (dia ${c.dia_adiantamento}) R$`, tipo: 'num' }, { k: 'v2', r: `Salário (dia ${c.dia_salario}) R$`, tipo: 'num' }, { k: 'inicio', r: 'A partir de', tipo: 'date', padrao: A.hoje }], {},
    { extra: '<p>Cria duas repetições mensais de entrada na conta principal. Fim de semana antecipa para sexta (ajuste nas configurações).</p>',
      aoSalvar: async (v) => {
        if (!(v.v1 > 0 || v.v2 > 0)) return 'Informe ao menos um valor';
        await alterar((E, t) => {
          const out = [];
          for (const [val, dia, nome] of [[v.v1, c.dia_adiantamento, 'Adiantamento salarial'], [v.v2, c.dia_salario, 'Salário']]) if (val > 0) {
            const ini = (() => { let d = addMeses(v.inicio.slice(0, 8) + '01', 0, dia); if (d < v.inicio) d = addMeses(d, 1, dia); return d; })();
            const s = { id: uid('S'), v: 0, tipo: 'entrada', valor: val, descricao: nome, categoria: 'Salário', conta_id: A.C.principal, freq: 'mensal', meses: 1, dia, dia_util: !!c.ajustar_dia_util, inicio: ini, fim: null, gerado_ate: null, tags: [] };
            E.series.push(s); out.push(s);
          }
          return out;
        }, 'Salário programado');
      } });
}

// ------------------------------------------------------------------ exportar CSV (a importação fica em importar.js)
const csvNum = (v) => (Number(v) || 0).toFixed(2).replace('.', ',');
const csvTxt = (s) => { const x = String(s ?? ''); return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
function baixarCsv(nome, cab, linhas) {
  const txt = '﻿' + [cab.join(';'), ...linhas.map((l) => l.map((x) => (typeof x === 'number' ? csvNum(x) : csvTxt(x))).join(';'))].join('\r\n');
  baixar(new File([txt], nome, { type: 'text/csv' }));
}
function exportar(qual) {
  const C = A.C;
  if (qual === 'lancamentos') {
    baixarCsv('lancamentos.csv', ['id', 'data', 'mes', 'tipo', 'descricao', 'categoria', 'subcategoria', 'valor', 'efeito_saldo', 'conta', 'cartao', 'fatura', 'porquinho', 'pago', 'parcela', 'repeticao', 'tags', 'obs'],
      C.todos.filter((l) => !l.virtual).sort((a, b) => a.data.localeCompare(b.data)).map((l) => [l.id, l.data, ymDe(l.data), TIPOS[l.tipo].nome, l.descricao, l.categoria || '', l.subcategoria || '', Number(l.valor) || 0,
        l._deles ? (l._meu || 0) : l.tipo === 'ajuste' ? (l._efeito || 0) : (TIPOS[l.tipo].sinal || 0) * (Number(l.valor) || 0), l.conta_id ? nomeConta(l.conta_id) : '', l.cartao_id ? nomeCartao(l.cartao_id) : '', l._ref || l.fatura || '', l.porquinho_id ? nomePq(l.porquinho_id) : '',
        l.tipo === 'cartao' ? 'sim' : l.pago ? 'sim' : 'não', l.parcela || '', l.serie_id ? 'sim' : '', (l.tags || []).join(' '), l.obs || '']));
  } else if (qual === 'saldos') {
    const datas = C.todos.map((l) => l.data).sort(); const ini = datas[0] || A.hoje;
    const fim = fimDoMes(somaMes(ymDe(A.hoje), A.E.config.horizonte_meses || 12));
    baixarCsv('saldo_diario.csv', ['data', 'mes', 'saldo_inicial', 'entradas', 'saidas', 'saldo_final', 'situacao'], saldoDiario(C, ini, fim).map((d) => [d.data, ymDe(d.data), d.inicial, d.ent, d.sai, d.saldo, d.data <= A.hoje ? 'realizado' : 'previsto']));
  } else if (qual === 'faturas') {
    baixarCsv('faturas.csv', ['cartao', 'fatura', 'fechamento', 'vencimento', 'total', 'pago', 'em_aberto', 'situacao'], C.faturas.map((f) => [nomeCartao(f.cartao_id), f.ref, f.fechamento, f.vencimento, f.total, f.pago, f.devedor, f.situacao]));
  } else if (qual === 'mensal') {
    const ms = [...new Set(C.todos.map((l) => ymDe(l.data)))].sort();
    baixarCsv('mes_a_mes.csv', ['mes', 'entradas', 'saidas', 'diarios', 'cartao', 'economias', 'rendimentos', 'performance', 'economizado_pct'], ms.map((m) => { const t = totaisMes(C, m); return [m, t.entradas, t.saidas, t.diarios, t.cartao, t.economias, t.rendimentos, t.performance, t.economizado * 100]; }));
  }
}

// ------------------------------------------------------------------ eventos
/** Troca de tela. Se uma janela acabou de fechar, espera ela sair do histórico: senão ficaria uma parada sobrando no caminho. */
function irPara(h, t = 0) {
  if (A.ui.sel) sairSel(); if (history.state?.camada && !pilha.length && t < 25) { setTimeout(() => irPara(h, t + 1), 20); return; }
  if (location.hash === h) render(); else location.hash = h;
}
document.addEventListener('click', async (e) => {
  if (e.target.closest('.tela') && e.target.closest('.tela') !== pilha[pilha.length - 1]) return;
  const fechar = e.target.closest('[data-fechar]'); if (fechar) { fecharCamada(); return; }
  if (e.target.closest('.tela')) return; // a tela de formulário trata os próprios cliques
  const b = e.target.closest('[data-a],[data-ir],[data-voltar],[data-mes],[data-hz],[data-dia],[data-editar],[data-editar-conta],[data-editar-cartao],[data-editar-serie],[data-pq],[data-pagar-fatura],[data-acertar-fatura],[data-ver-fatura],[data-gasto],[data-cat-ic],[data-cat],[data-div],[data-exportar],[data-versao],[data-conflito],[data-pontual],[data-fora-desc]');
  if (!b || b.matches('input[type=file]')) return;
  const ds = b.dataset;
  if (b.tagName === 'A' && !ds.pq) { if (pilha.length) { const h = b.getAttribute('href'); e.preventDefault(); fecharTudo(); setTimeout(() => irPara(h), 30); } return; }
  e.preventDefault();
  if (ds.ir) { if (ds.verCartao) { A.ui.cartao = ds.verCartao; A.ui.fatRef = null; } fecharTudo(); irPara(ds.ir); return; }
  if (ds.voltar !== undefined) { if (A.navegou) history.back(); else irPara(rota() === 'horizonte' ? '#saldos' : '#menu'); return; }
  if (ds.mes) { const k = ds.mes; A.ui[k] = somaMes(A.ui[k], +ds.d); render(); return; }
  if (ds.hz) { A.ui.hzIni = somaMes(A.ui.hzIni, +ds.hz * 3); render(); return; }
  if (ds.dia) { abrirDia(ds.dia); return; }
  if (ds.gasto) { abrirGasto(ds.gasto, ds.ym, ds.ct ? contasSel() : null); return; }
  if (ds.editar) {
    const l = A.C.todos.find((x) => x.id === ds.editar) || A.socorroAuto.find((x) => x.id === ds.editar) || A.E.lancamentos.find((x) => x.id === ds.editar); if (!l) return;
    fecharAteViva();
    if (l.prevista) { abrirCamada(`<p class="txt" style="padding:16px 20px;font-size:14.5px;color:var(--txt)">${l.origem === 'orcamento' ? `É o que falta gastar do orçamento de <b>${esc(l.categoria)}</b> neste mês, dividido por semana. Diminui conforme você lança os gastos reais dessa categoria.` : l.tipo === 'cartao' ? `Previsão das compras do dia a dia no <b>${esc(nomeCartao(l.cartao_id))}</b>, pela média dos últimos 90 dias (sem parcelas, repetições e compras fora da curva). Diminui conforme você lança as compras reais.` : 'Previsão dos diários pela média dos últimos 90 dias. Diminui conforme você lança os diários reais.'}</p>
      <p class="txt">Para não usar previsões, desligue em Configurações.</p>`, { titulo: 'valor previsto' }); return; }
    if (l.auto) { abrirCamada(`<p class="txt" style="padding:16px 20px;font-size:14.5px;color:var(--txt)">Plano do <b>socorro automático</b>: ${l.tipo === 'resgate' ? `tirar ${brl(l.valor)} de <b>${esc(nomePq(l.porquinho_id))}</b> em ${ddmm(l.data)}, porque o saldo passaria do limite da conta nesse dia.` : `devolver ${brl(l.valor)} para <b>${esc(nomePq(l.porquinho_id))}</b> em ${ddmm(l.data)}, quando o saldo já aguenta sem voltar a passar do limite.`}</p>
      ${A.pares.get(l.id) ? `<div class="sec">${l.tipo === 'resgate' ? 'devolução' : 'o que está sendo devolvido'}</div><div class="lista">${A.pares.get(l.id).map((x) => linhaLanc(x.l, { mostrarData: true, doPq: true })).join('')}</div>` : `<p class="txt">${textoSemVoltar() || 'Ainda sem data para devolver.'}</p>`}
      <p class="txt">Ainda não é um lançamento: no dia, a tela de Saldos mostra o aviso e, ao tocar em <b>Fiz no banco</b>, vira lançamento de verdade. O plano se refaz sozinho se os seus lançamentos mudarem. Para mudar as regras, Configurações › Socorro.</p>`, { titulo: 'socorro automático' }); return; }
    if (l.virtual) abrirForm({ tipo: 'fatura', valor: l.valor, cartao_id: l.cartao_id, fatura: l.fatura, conta_id: l.conta_id, data: A.hoje < l.data ? A.hoje : A.hoje, descricao: `Fatura ${nomeCartao(l.cartao_id)} ${mesCurto(l.fatura)}` });
    else abrirForm(A.E.lancamentos.find((x) => x.id === l.id), { editar: true });
    return;
  }
  if (ds.editarConta) { formConta(A.E.contas.find((c) => c.id === ds.editarConta)); return; }
  if (ds.editarCartao) { formCartao(A.E.cartoes.find((c) => c.id === ds.editarCartao)); return; }
  if (ds.editarSerie) { formSerie(A.E.series.find((s) => s.id === ds.editarSerie)); return; }
  if (ds.pq) { formPorquinho(A.E.porquinhos.find((p) => p.id === ds.pq)); return; }
  if (ds.pagarFatura) { const [cid, ref] = ds.pagarFatura.split('|'); const f = A.C.faturas.find((x) => x.cartao_id === cid && x.ref === ref); const c = A.E.cartoes.find((x) => x.id === cid);
    abrirForm({ tipo: 'fatura', valor: f.devedor, cartao_id: cid, fatura: ref, conta_id: c.conta_id || A.C.principal, data: A.hoje, descricao: `Fatura ${c.nome} ${mesCurto(ref)}`, categoria: 'Cartão de crédito' }); return; }
  if (ds.acertarFatura) { acertarFatura(...ds.acertarFatura.split('|')); return; }
  if (ds.foraDesc) { await alterar((E) => { const xs = new Set(E.config.previsao_excluir_desc || []); if (xs.has(ds.foraDesc)) xs.delete(ds.foraDesc); else xs.add(ds.foraDesc); E.config.previsao_excluir_desc = [...xs]; return [E.config]; }, null); return; }
  if (ds.pontual) { await alterar((E) => { const l = E.lancamentos.find((x) => x.id === ds.pontual); if (!l) return []; l.pontual = !l.pontual; if (!l.pontual) delete l.pontual; return [l]; }, null); return; }
  if (ds.verFatura) { const [cid, ref] = ds.verFatura.split('|'); verFatura(cid, ref); return; }
  if (ds.exportar) { exportar(ds.exportar); return; }
  if (ds.versao !== undefined) { const vs = (await Banco.ler('versoes')) || []; const v = vs[+ds.versao]; if (v && await confirmar(`Restaurar a versão de ${ddmmaa(v.quando.slice(0, 10))} (${v.n} lançamentos)? A situação atual é guardada antes, como versão.`, 'Restaurar')) { await guardarVersao('antes de restaurar', true); await restaurarPara(v.E, 'Versão restaurada'); } return; }
  if (ds.conflito !== undefined) { const cs = (await Banco.ler('conflitos')) || []; const c = cs[+ds.conflito]; if (!c) return;
    await alterar((E, t) => { const lista = E[c.colecao]; const i = lista.findIndex((r) => r.id === c.id); const r = { ...c.perdeu }; if (i >= 0) lista[i] = r; else { lista.push(r); delete E.excluidos[c.id]; } return [r]; }, 'Versão descartada restaurada');
    cs.splice(+ds.conflito, 1); await Banco.gravar('conflitos', cs); render(); return; }
  if (ds.catIc) { escolherVisual(ds.catIc); return; }
  if (ds.cat) { const v = await pedirTexto('renomear categoria', { valor: ds.cat, dica: 'Vale para todos os lançamentos e repetições com essa categoria.' }); if (v && v.trim() && v.trim() !== ds.cat) await alterar((E) => { const out = []; for (const l of E.lancamentos) if (l.categoria === ds.cat) { l.categoria = v.trim(); out.push(l); } for (const s of E.series) if (s.categoria === ds.cat) { s.categoria = v.trim(); out.push(s); } return out; }, 'Categoria renomeada'); if (v && v.trim() && v.trim() !== ds.cat) levarVisual(ds.cat, v.trim()); return; }
  if (ds.div !== undefined) { const d = divergencias(A.E)[+ds.div]; const [cat, sub] = d.cats[0][0].split(' · '); await alterar((E) => { const out = []; for (const l of E.lancamentos) if (d.ids.includes(l.id)) { l.categoria = cat === '—' ? null : cat; l.subcategoria = sub || null; out.push(l); } return out; }, `"${d.nome}" padronizado como ${d.cats[0][0]}`); return; }
  switch (ds.a) {
    case 'adicionar': abrirAdicionar(); break;
    case 'novo-tipo': abrirForm({ tipo: ds.tipo, alvoPq: !!ds.pq }); break;
    case 'pq-acao': if (ds.tipo === 'rendimento') { rendimentoPeloSaldo(ds.id); break; } abrirForm({ tipo: ds.tipo, porquinho_id: ds.id, ...(ds.tipo === 'ajuste' ? { alvoPq: true } : {}) }); break;
    case 'ir-hoje': A.ui.mes = ymDe(A.hoje); A.ui.rolarHoje = true; render(); break;
    case 'tot-hoje': A.ui.totMes = ymDe(A.hoje); render(); break;
    case 'col-tipo': { const v = await escolher('mostrar na coluna', Object.entries(COLS).map(([k, r]) => ({ valor: k, rotulo: r, icone: k === 'todos' ? '' : bolinha(k, true) })), A.ui.colTipo); if (v) { A.ui.colTipo = v; Banco.gravar('colTipo', v); render(); } break; }
    case 'explicar': explicarIndicador(ds.k); break;
    case 'simular': abrirSimular(); break;
    case 'reserva': if (pilha.length) { fecharCamada(); setTimeout(abrirReserva, 80); } else abrirReserva(); break;
    case 'socorro-feito': {
      // vira lançamento de verdade: as retiradas de hoje (pagas) e a devolução planejada (a pagar, na data)
      const hojeAuto = (A.socorroAuto || []).filter((l) => l.data <= A.hoje);
      const pids = new Set(hojeAuto.filter((l) => l.tipo === 'resgate').map((l) => l.porquinho_id));
      const devs = (A.socorroAuto || []).filter((l) => l.tipo === 'economia' && l.data > A.hoje && pids.has(l.porquinho_id));
      const devPorPq = {}; for (const d of devs) if (!devPorPq[d.porquinho_id]) devPorPq[d.porquinho_id] = d;
      await alterar((E) => {
        const out = [];
        for (const l of hojeAuto) { const x = { ...l, id: uid('L'), virtual: undefined, auto: undefined, pago: true, data: A.hoje, descricao: l.tipo === 'resgate' ? `Socorro · retirada de ${nomePq(l.porquinho_id)}` : `Socorro · devolução para ${nomePq(l.porquinho_id)}` }; delete x.virtual; delete x.auto; E.lancamentos.push(x); out.push(x); }
        for (const l of hojeAuto.filter((x) => x.tipo === 'resgate')) { const d = devPorPq[l.porquinho_id]; if (!d) continue; const x = { ...d, id: uid('L'), valor: l.valor, pago: false, descricao: `Socorro · devolução para ${nomePq(d.porquinho_id)}` }; delete x.virtual; delete x.auto; E.lancamentos.push(x); const o = out.find((y) => y.tipo === 'resgate' && y.porquinho_id === l.porquinho_id && !y.espelho); if (o) { o.espelho = x.data; o.espelho_id = x.id; x.espelho_de = o.id; } out.push(x); delete devPorPq[l.porquinho_id]; }
        return out;
      }, 'Socorro registrado');
      break;
    }
    case 'visao': if (popAberto) fecharPop(); else abrirVisao(b); break;
    case 'ocultar': alternarOculto(); break;
    case 'sinc-estado': toast(b.dataset.txt || 'Sincronização'); break;
    case 'px-ok': await Mov.troca(ds.id, () => marcarFeito(ds.id)); break;
    case 'px-tudo': A.ui.pxTudo = true; render(); break;
    case 'mes-todo': A.ui.mesTodo = A.ui.mes; render(); break;
    case 'gastos-outras': A.ui.gastosOutras = !A.ui.gastosOutras; render(); break;
    case 'ver-gastos': A.ui.totMes = ds.ym; irPara('#totais'); break;
    case 'redistribuir': abrirRedistribuir(); break;
    case 'gasto-cartao': abrirForm({ tipo: 'cartao', cartao_id: ds.id, ...(ds.ref ? { fatura: ds.ref } : {}) }); break;
    case 'confirmar-um': confirmarNaFatura([ds.id]); break;
    case 'confirmar-fatura': { const f = A.C.faturas.find((x) => x.cartao_id === ds.id && x.ref === ds.ref); if (f) confirmarNaFatura(f.compras.filter((l) => l._aConfirmar).map((l) => l.id)); break; }
    case 'pagas-cartao': {
      const fs = A.C.faturas.filter((f) => f.cartao_id === ds.id && f.situacao === 'paga').reverse();
      abrirCamada(`<div class="lista" style="margin-top:10px">${fs.map((f) => `<button class="item" data-ver-fatura="${esc(ds.id)}|${f.ref}"><span class="tx"><b>${mesCurto(f.ref)}</b><small>venceu ${ddmmaa(f.vencimento)} · ${f.compras.length} compra(s)</small></span><span class="vl">${brl(f.total)}</span></button>`).join('')}</div>`, { titulo: 'faturas pagas' });
      break;
    }
    case 'lancar-diario': abrirForm({ tipo: 'diario' }); break;
    case 'nao-gastei': await alterar((E) => { const id = 'CK' + A.hoje; const r = { id, data: A.hoje }; E.checkins = (E.checkins || []).filter((c) => c.id !== id); E.checkins.push(r); delete E.excluidos[id]; return [r]; }, 'Diário de hoje marcado: sem gastos'); break;
    case 'atrapalha': verAtrapalha(); break;
    case 'guardar-respiro': guardarRespiro(); break;
    case 'serie-cat': trocarCatSerie(ds.id); break;
    case 'antecipar': abrirAntecipar({ cid: ds.id }); break;
    case 'socorro': programarSocorro(); break;
    case 'novo-pq': formPorquinho(); break;
    case 'nova-conta': formConta(); break;
    case 'novo-cartao': formCartao(); break;
    case 'nova-cat': { const v = await pedirTexto('nova categoria de gastos'); if (v && v.trim()) await alterar((E) => { E.config.categorias = { ...E.config.categorias, saida: [...new Set([...(E.config.categorias.saida || []), v.trim()])] }; return [E.config]; }, 'Categoria criada'); break; }
    case 'programar-salario': programarSalario(); break;
    case 'pagar-todos': { const ids = A.C.todos.filter((l) => l._atrasado && !l.virtual).map((l) => l.id);
      const q = await escolher(`marcar ${ids.length} como pagos`, [{ valor: 'data', rotulo: 'pagos na data prevista', dica: 'cada um no próprio dia' }, { valor: 'hoje', rotulo: 'pagos hoje', dica: ddmmaa(A.hoje) }], null);
      if (q) await alterar((E) => { const out = []; for (const l of E.lancamentos) if (ids.includes(l.id)) { l.pago = true; if (q === 'hoje') l.pago_em = A.hoje; out.push(l); } return out; }, 'Marcados como pagos'); break; }
    case 'orc-copiar': case 'orc-media': {
      const ym = A.ui.orcMes; let base = {};
      if (ds.a === 'orc-copiar') for (const o of A.E.orcamento.filter((x) => x.mes === somaMes(ym, -1) && !limiteDe(x.categoria, ym))) base[o.categoria] = o.valor;
      else for (const [c, v] of costumeCats(ym)) if (c !== SEM_CAT && !limiteDe(c, ym)) base[c] = Math.max(10, Math.ceil(v / 10) * 10); // quem já tem limite fica como está
      if (!Object.keys(base).length) { toast('Nada para copiar'); break; }
      await alterar((E) => { const out = []; for (const [cat, v] of Object.entries(base)) { let o = E.orcamento.find((x) => x.mes === ym && x.categoria === cat); if (!o) { o = { id: `O-${ym}-${norm(cat).replace(/ /g, '-')}`, mes: ym, categoria: cat }; E.orcamento.push(o); } o.valor = arred(v); out.push(o); } return out; }, 'Limites criados'); break; }
    case 'od-entrar': if (!Nuvem.podeUsar()) { toast('Abra o app pelo endereço da internet para usar o OneDrive'); break; } await Nuvem.entrar(); break;
    case 'od-sinc': await sincronizarNuvem(true); render(); break;
    case 'od-editar': await Nuvem.sair(); render(); break;
    case 'od-sair': if (await confirmar('Desconectar o OneDrive neste aparelho? Os dados continuam aqui e no arquivo.', 'Desconectar')) { await Nuvem.sair(); A.sinc.estado = 'sem'; render(); } break;
    case 'arq-existente': try { await Arquivo.escolherExistente(); await sincronizar(true); render(); } catch (er) { if (er.name !== 'AbortError') toast('Não foi possível abrir: ' + er.message); } break;
    case 'arq-novo': try { await Arquivo.criarNovo(); await Arquivo.gravar(A.E); await sincronizar(true); render(); toast('Arquivo criado e sincronizado'); } catch (er) { if (er.name !== 'AbortError') toast('Não foi possível criar: ' + er.message); } break;
    case 'reconectar': await sincronizar(true); render(); break;
    case 'sinc-agora': await sincronizar(true); break;
    case 'esquecer-arquivo': if (await confirmar('Desconectar o arquivo? Os dados continuam neste aparelho e no arquivo.', 'Desconectar')) { await Arquivo.esquecer(); A.sinc.estado = 'sem'; render(); } break;
    case 'salvar-arquivo': await salvarArquivoManual(); break;
    case 'importar': escolherImportacao(b.dataset.cartao ? { cartao: b.dataset.cartao, ref: b.dataset.ref } : null); break;
    case 'colchao': { const c = A.E.cartoes.find((x) => x.id === ds.id); const s = A.C.situacaoColchao(ds.id); abrirForm({ tipo: 'entrada', descricao: `Depósito ${s.nome}`, valor: s.falta > 0.004 ? s.falta : '', conta_id: c.conta_id || A.C.principal, pagador: c.id }); break; }
    case 'desfazer': await Historico.aplicar(false); break;
    case 'ver-lanc': { const l = A.E.lancamentos.find((x) => x.id === b.dataset.id); document.querySelectorAll('.toast').forEach((t) => t.remove()); if (l) abrirForm(l, { editar: true }); break; }
    case 'refazer': await Historico.aplicar(true); break;
    case 'ajuda-folha': { const el = b.closest('.veu'); const fechou = Date.now() - (b._fechou || 0) < 500; b._fechou = 0; if (el?._ajuda && !fechou) abrirAjuda(b, el._ajuda); break; } // tocar no "?" com o balão aberto só fecha
    case 'apagar-tudo': if (await confirmar('Apagar todos os dados deste aparelho? O arquivo de sincronização não é apagado.', 'Apagar tudo')) { A.E = vazio(); await Banco.gravar('estado', A.E); await Arquivo.esquecer(); recalcular(); render(); boasVindas(); } break;
    default: break;
  }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.closest && t.closest('.chip.chk')) { t.closest('.chip.chk').classList.toggle('on', t.checked); return; }
  if (t.matches('input[type=file][data-a=juntar-arquivo]') && t.files[0]) { await juntarArquivo(t.files[0]); t.value = ''; fecharTudo(); return; }
  if (t.matches('input[type=file][data-a=importar-csv], input[type=file][data-a=importar-print]') && t.files[0]) {
    const pre = t.dataset.cartao ? { cartao: t.dataset.cartao, ref: t.dataset.ref } : null; const fs = [...t.files]; const print = t.dataset.a === 'importar-print'; fecharCamada(); if (print) importarPrints(fs, pre); else await importarCsv(fs[0], pre);
  }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); const fd = new FormData(f);
  if (f.dataset.form === 'config') {
    const n = (k) => { const v = lerNumero(fd.get(k)); return Number.isNaN(v) ? 0 : v; };
    await alterar((E) => {
      Object.assign(E.config, { dia_adiantamento: Number(fd.get('dia_adiantamento')) || 15, dia_salario: Number(fd.get('dia_salario')) || 30, ajustar_dia_util: fd.get('ajustar_dia_util') === 'on',
        horizonte_meses: Math.max(3, Math.min(36, Number(fd.get('horizonte_meses')) || 12)),
        respiro: { ...E.config.respiro, ativo: fd.get('r_ativo') === 'on', minimo: n('r_minimo'), colchao: n('r_colchao'), meses: Math.max(1, Math.min(12, Number(fd.get('r_meses')) || 3)) },
        socorro: { ativo: fd.get('s_ativo') === 'on', folga: n('s_folga'), devolver: fd.get('s_devolver'), excluir: fd.getAll('s_excl'), auto: fd.get('s_auto') === 'on', dividir: fd.get('s_dividir') || 'proporcional' } });
      return [E.config];
    }, 'Configurações salvas', { semDesfazer: true });
    aplicarTema();
  }
  if (f.dataset.form === 'previsoes') {
    const fixo = {};
    for (const [k, v] of fd.entries()) if (k.startsWith('fx::')) { const n = lerNumero(v); if (n > 0) fixo[k.slice(4)] = arred(n); }
    await alterar((E) => { Object.assign(E.config, { previsao_diario: fd.get('previsao_diario') === 'on' ? 'media' : 'nenhuma', previsao_cartao: fd.get('previsao_cartao') === 'on', previsao_dias: fd.get('previsao_dias') === 'on',
      orcamento_na_projecao: fd.get('orcamento_na_projecao') === 'on', previsao_fixo: fixo, previsao_excluir: fd.getAll('excl') }); return [E.config]; }, 'Previsões salvas');
    return;
  }
  if (f.dataset.form === 'onedrive') {
    const id = String(fd.get('clientId') || '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(id)) { toast('O ID do aplicativo tem o formato 00000000-0000-0000-0000-000000000000'); return; }
    Nuvem.cfg = { ...(Nuvem.cfg || {}), clientId: id, caminho: String(fd.get('caminho') || 'financas-novo/financas.json').replace(/^\/+/, ''), autoridade: fd.get('autoridade') };
    await Nuvem.gravarCfg(); await guardarVersao('antes de conectar o OneDrive', true); await Nuvem.entrar(); return;
  }
});
// girou o tablet ou mudou a janela: redesenha só quando muda o número de colunas ou o tipo de tela
const formato = () => [pc(), colunas(), innerWidth >= 1440, innerWidth >= 1200, innerWidth >= 600].join(); let eraFormato = formato();
window.addEventListener('resize', () => { const f = formato(); if (f !== eraFormato) { eraFormato = f; if (A.C) render(); } });
window.addEventListener('hashchange', () => { A.navegou = true; A.ui.sel = null; const nova = history.state?.n === undefined; const y = Volta.trocou(); if (nova && location.hash.includes('?')) A.ui.filtro._q = null; fecharTudo(); render(); window.scrollTo(0, y); });
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') return;
  if (hojeISO() !== A.hoje) { materializar(A.E, hojeISO()); recalcular(); render(); }
  if (Nuvem.ativo()) sincronizarNuvem(false);
  else if (Arquivo.handle && (await Arquivo.permissao(false)) === 'granted') sincronizar(false);
  else desenharSinc();
});
setInterval(() => { if (document.visibilityState === 'visible' && Nuvem.ativo()) sincronizarNuvem(false); }, 180000);
window.addEventListener('hub:ajustes', () => { if (A.C) render(); });
window.addEventListener('online', () => { if (Nuvem.ativo()) sincronizarNuvem(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pilha.length) fecharCamada(); });

// ------------------------------------------------------------------ início
function aplicarTema() {
  window.Ajustes?.aplicar(); // tema e cor são do hub (módulo Configurações)
}
function boasVindas() {
  const fs = Arquivo.suportaGravar;
  const el = abrirCamada(`<p class="txt" style="padding:16px 20px 8px;font-size:15px;color:var(--txt)">Bem-vindo! Para começar, escolha uma opção:</p>
    <div class="lista">
      ${Nuvem.configurado() && Nuvem.podeUsar() ? `<button class="item" data-b="onedrive"><span class="bol" style="--c:var(--pri)">${ic('sync', 'branco')}</span><span class="tx"><b>Entrar no OneDrive</b><small>puxa seu financas.json e sincroniza sozinho neste aparelho</small></span></button>` : ''}
      ${fs && !(Nuvem.configurado() && Nuvem.podeUsar()) ? `<button class="item" data-b="arquivo"><span class="bol" style="--c:var(--t-entrada)">${ic('arquivo', 'branco')}</span><span class="tx"><b>Usar meu financas.json</b><small>do OneDrive: grava e lê sozinho neste computador</small></span></button>` : ''}
      <label class="item" style="cursor:pointer"><span class="bol" style="--c:var(--t-cartao)">${ic('upload', 'branco')}</span><span class="tx"><b>Abrir um arquivo</b><small>financas.json ou backup do app antigo</small></span><input type="file" accept=".json,application/json" hidden data-b="abrir"></label>
      <button class="item" data-b="zero"><span class="bol" style="--c:var(--pri)">${ic('mais', 'branco')}</span><span class="tx"><b>Começar do zero</b><small>cria a conta principal</small></span></button>
    </div><div style="height:10px"></div>`, { titulo: 'finanças' });
  el.querySelector('[data-b=onedrive]')?.addEventListener('click', () => Nuvem.entrar());
  el.querySelector('[data-b=arquivo]')?.addEventListener('click', async () => { try { await Arquivo.escolherExistente(); fecharCamada(); await sincronizar(true); render(); } catch (er) { if (er.name !== 'AbortError') toast(er.message); } });
  el.querySelector('[data-b=abrir]').addEventListener('change', async (ev) => { const f = ev.target.files[0]; if (f) { fecharCamada(); await juntarArquivo(f); } });
  el.querySelector('[data-b=zero]').addEventListener('click', async () => { fecharCamada(); await alterar((E) => { const c = { id: uid('C'), nome: 'Conta principal', saldo_inicial: 0, data_inicial: A.hoje, principal: true, ativo: true, cor: '#3E8E5A' }; E.contas.push(c); return [c]; }, null, { semDesfazer: true }); formConta(A.E.contas[0]); });
}
// ------------------------------------------------------------------ lançamento por texto livre
/** "mercado 45,90 nubank", "uber 23 ontem", "notebook 1200 12x itau", "recebi 1388 salário" → campos do formulário. */
function interpretarTexto(txt) {
  let s = ' ' + String(txt || '').trim() + ' ';
  const p = {};
  const tira = (re) => { s = s.replace(re, ' '); };
  const n = norm(s);
  // parcelas
  let m = /(\d{1,2})\s*x\s*(de\b)?/i.exec(s); if (m && +m[1] >= 2) { p.repete = 'parcelado'; p.parcelas = +m[1]; if (m[2]) p.modoParc = 'parcela'; tira(m[0]); }
  // datas
  const hj = A.hoje;
  if (/\bontem\b/i.test(s)) { p.data = addDias(hj, -1); tira(/\bontem\b/i); }
  else if (/\banteontem\b/i.test(s)) { p.data = addDias(hj, -2); tira(/\banteontem\b/i); }
  else if (/\bamanh[aã]\b/i.test(s)) { p.data = addDias(hj, 1); tira(/\bamanh[aã]\b/i); }
  else if (/\bhoje\b/i.test(s)) { p.data = hj; tira(/\bhoje\b/i); }
  m = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(s);
  if (m && +m[1] <= 31 && +m[2] <= 12) { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : hj.slice(0, 4); p.data = `${y}-${pad2(m[2])}-${pad2(m[1])}`; tira(m[0]); }
  // valor
  m = /(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/i.exec(s);
  if (m) { const v = lerNumero(m[1].includes(',') || /\.\d{3}$/.test(m[1]) ? m[1] : m[1].replace('.', ',')); if (v > 0) { p.valor = v; tira(m[0]); } }
  // tipo por palavra-chave
  const k = norm(s);
  const tem = (re) => re.test(k);
  if (tem(/\b(recebi|recebido|salario|adiantamento|entrada|reembolso|vale)\b/)) p.tipo = 'entrada';
  else if (tem(/\b(guardei|guardar|guardado|economia|apliquei|aplicacao)\b/)) p.tipo = 'economia';
  else if (tem(/\b(resgatei|resgate|resgatar)\b/)) p.tipo = 'resgate';
  else if (tem(/\b(fatura)\b/)) p.tipo = 'fatura';
  else if (tem(/\b(boleto|aluguel|fixo|mensalidade|condominio)\b/)) p.tipo = 'saida';
  tira(/\b(recebi|guardei|resgatei|apliquei|paguei|gastei|comprei)\b/gi);
  // cartão ou conta pelo nome (sem as palavras genéricas)
  const generico = new Set(['cartao', 'conta', 'corrente', 'credito', 'de', 'do', 'da']);
  const palavras = (nome) => norm(nome).split(' ').filter((w) => w.length > 2 && !generico.has(w));
  const querConta = /\b(pix|debito|conta)\b/.test(n); const querCartao = /\b(credito|cartao)\b/.test(n);
  const achaCartao = A.E.cartoes.filter((c) => c.ativo !== false).find((c) => palavras(c.nome).some((w) => k.includes(w)));
  const achaConta = A.E.contas.filter((c) => c.ativo !== false).find((c) => palavras(c.nome).some((w) => k.includes(w)));
  if (achaCartao && (!achaConta || querCartao || !querConta) && (!p.tipo || p.tipo === 'fatura')) { p.cartao_id = achaCartao.id; if (!p.tipo) p.tipo = 'cartao'; for (const w of palavras(achaCartao.nome)) tira(new RegExp(`\\b${w}\\b`, 'i')); }
  else if (achaConta) { p.conta_id = achaConta.id; for (const w of palavras(achaConta.nome)) tira(new RegExp(`\\b${w}\\b`, 'i')); }
  tira(/\b(no|na|em|pix|debito|débito|credito|crédito|cartao|cartão|conta|reais|r\$)\b/gi);
  const desc = s.replace(/\s+/g, ' ').trim();
  p.descricao = desc ? desc[0].toUpperCase() + desc.slice(1) : '';
  const sug = p.descricao ? sugestaoPorDescricao(A.E, p.descricao) : null;
  if (sug) {
    p.categoria = sug.categoria || null; p.subcategoria = sug.subcategoria || null;
    if (!p.tipo && ['saida', 'diario', 'cartao', 'entrada'].includes(sug.tipo)) { p.tipo = sug.tipo; if (sug.tipo === 'cartao' && !p.cartao_id) p.cartao_id = sug.cartao_id; }
    if (p.valor === undefined && sug.valor) p.valor = sug.valor;
  }
  p.tipo = p.tipo || 'diario';
  if (p.tipo === 'parcelado') p.tipo = 'cartao';
  return p;
}
/** A moldura leva um endereço para esta aba, já aberta. Devolve true se já tratou. */
window.abrirEndereco = (h) => { fecharTudo(); if (h === '#fechamento') setTimeout(limitesPedidos, 90); if (!/^#(ver=|antecipar$|novo=|abrir=|escrever$|ia$)/.test(h)) return false; setTimeout(() => { history.replaceState(history.state, '', location.pathname + h); abrirAtalho(); }, 30); return true; };
function abrirAtalho() {
  if (location.hash === '#fechamento' && limitesPedidos()) return;
  const v = /^#ver=(.+)$/.exec(location.hash); // um lançamento, vindo do Notas
  if (v) { let id = ''; try { id = decodeURIComponent(v[1]); } catch { /* */ } const l = A.E.lancamentos.find((x) => x.id === id); history.replaceState(history.state, '', location.pathname + '#lancamentos'); render(); if (l) abrirForm(l, { editar: true }); else toast('Este lançamento não está neste aparelho'); return; }
  if (location.hash === '#ia') { let i = null; try { i = JSON.parse(sessionStorage.getItem('hub:ia') || 'null'); sessionStorage.removeItem('hub:ia'); } catch { /* */ } history.replaceState(history.state, '', location.pathname + '#saldos'); render(); if (i) IaChat.juntar(i); else IaChat.abrir(); return; } // uma conversa, vinda do Notas
  if (location.hash === '#antecipar') { let p = null; try { p = JSON.parse(sessionStorage.getItem('hub:antecipar') || 'null'); sessionStorage.removeItem('hub:antecipar'); } catch { /* */ } history.replaceState(history.state, '', location.pathname + '#cartoes'); render(); abrirAntecipar(p || {}); return; } // vindo das parcelas a pagar, no Notas
  if (location.hash === '#escrever') { let f = ''; try { f = sessionStorage.getItem('hub:frase') || ''; sessionStorage.removeItem('hub:frase'); } catch { /* */ } history.replaceState(history.state, '', location.pathname + '#saldos'); render(); if (f) linhaEscrita(f); return; } // vindo da busca do Hub
  const ab = /^#abrir=(.+)$/.exec(location.hash); if (ab) { let r = ''; try { r = decodeURIComponent(ab[1]); } catch { /* */ } const id = r.slice(2); const tela = { k: 'cartoes', p: 'economias', c: 'totais' }[r[0]] || 'saldos'; if (r[0] === 'k' && A.E.cartoes.some((c) => c.id === id)) A.ui.cartao = id; if (r[0] === 'p' && A.E.porquinhos.some((p) => p.id === id)) A.ui.pq = id; history.replaceState(history.state, '', `${location.pathname}#${tela}`); render(); if (r[0] === 'c' && id) abrirGasto(id, ymDe(A.hoje)); return; }
  const m = /^#novo=(\w+)/.exec(location.hash);
  if (!m) return;
  history.replaceState(history.state, '', location.pathname + (['porquinho', 'reserva'].includes(m[1]) ? '#economias' : '#saldos')); render();
  if (m[1] === 'porquinho') formPorquinho(); else if (m[1] === 'print') receberCompartilhados().then((veio) => { if (!veio) escolherImportacao(); }); else if (m[1] === 'simular') abrirSimular(); else if (m[1] === 'reserva') abrirReserva(); else if (TIPOS[m[1]]) { let p = null; try { p = JSON.parse(sessionStorage.getItem('hub:novo') || 'null'); sessionStorage.removeItem('hub:novo'); } catch { /* */ } abrirForm({ tipo: m[1], ...(p?.descricao ? { descricao: String(p.descricao).slice(0, 80), data: '', pago: false } : {}) }); } else abrirAdicionar();
}
document.addEventListener('keydown', (e) => { // Ctrl+Z desfaz; Ctrl+Y ou Ctrl+Shift+Z refaz (dentro de um campo de texto, vale para o texto)
  const k = e.key.toLowerCase(); if (!(e.ctrlKey || e.metaKey) || e.altKey || (k !== 'z' && k !== 'y') || pilha.length || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
  e.preventDefault(); if (!e.repeat) Historico.aplicar(k === 'y' || e.shiftKey);
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || pilha.length) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); abrirAdicionar(); }
  else if (e.key === '/') { e.preventDefault(); irPara('#lancamentos'); setTimeout(() => document.querySelector('[data-lbusca]')?.focus(), 80); }
  else if (e.key === 's' || e.key === 'S') { e.preventDefault(); abrirSimular(); }
  else if (e.key === 'h' || e.key === 'H') { A.ui.mes = ymDe(A.hoje); A.ui.rolarHoje = true; irPara('#saldos'); }
});

/** Troca a categoria de nome em tudo; o ícone escolhido vai junto. */
const levarVisual = (de, para) => { const v = window.Ajustes?.cat(de); if (v) Ajustes.parte('cats', { [de]: null, [para]: v }); };

async function iniciar() {
  const salvo = await Banco.ler('estado');
  A.E = normalizar(salvo || vazio());
  A.ui.colTipo = (await Banco.ler('colTipo')) || 'diario';
  A.ui.contas = (await Banco.ler('contasSel')) || [];
  const us = await Banco.ler('ultimaSinc'); if (us) A.sinc.ultimo = new Date(us);
  try { Oculto.on = localStorage.getItem('fin:oculto') === '1'; A.ui.soReal = localStorage.getItem('fin:soReal') === '1'; A.ui.aGuardar = localStorage.getItem('fin:aGuardar') !== '0'; } catch { /* */ }
  const uj = await Banco.ler('ultimoJuntar'); if (uj) A.sinc.ultimoJuntar = new Date(uj);
  A.sinc.nPend = Number(await Banco.ler('nPend')) || 0; if (A.sinc.nPend) A.sinc.pendente = true;
  aplicarTema();
  if (materializar(A.E, A.hoje)) await gravarLocal();
  recalcular();
  render();
  await Nuvem.carregar();
  const voltouLogin = await Nuvem.retornoLogin();
  if (Nuvem.configurado()) render();
  if (Nuvem.ativo()) await sincronizarNuvem(false);
  else if (Nuvem.configurado() && Nuvem.podeUsar() && !voltouLogin && !Nuvem.cfg.saiu && !sessionStorage.getItem('od:tentou')) { try { sessionStorage.setItem('od:tentou', '1'); } catch { /* */ } Nuvem.entrar({ silencioso: true }); return; }
  else if (Arquivo.suportaGravar && await Arquivo.carregarHandle()) await sincronizar(false);
  else if (!salvo || (!A.E.contas.length && !A.E.lancamentos.length)) boasVindas();
  abrirAtalho();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => {});
}
iniciar();

// ------------------------------------------------------------------ menu do botão direito (no lugar do menu do navegador)
document.addEventListener('contextmenu', (e) => {
  const t = e.target;
  if (t.closest('input, textarea, [contenteditable="true"]')) return; // em campo de texto, o do proprio.js (copiar, colar…)
  e.preventDefault();
  if (A.previa) return; // na prévia só se olha: sem menu
  if (t.closest('.teclado, .leque, .lq-deck, .barra .mais, .barra [data-menu]')) return; // têm gesto próprio
  if (Date.now() - Gesto.menuEm < 800) return; // no celular o menu já abriu pelo toque longo
  if (Gesto.parar()) Gesto.menuEm = Date.now(); // toque longo do Android chegou antes do nosso: usa ele
  menuContexto(t, e.clientX, e.clientY);
});
function menuContexto(t, cx, cy) {
  const frEl = t.closest('[data-fr]'); if (frEl) { const { k } = frAtual[+frEl.dataset.fr]; fecharCamada(); setTimeout(() => organizarFrequentes(k), 60); return; }
  const e = { clientX: cx, clientY: cy };
  const itens = []; // [rótulo, ícone, ação] ou null (separador)
  const comValor = (() => { for (let x = t; x && x !== document.body; x = x.parentElement) { const vs = valoresEm(x); if (vs.length) return [...new Set(vs)].slice(0, 3); if (x.matches('.item, .dia, section, .lista')) break; } return []; })();
  for (const v of comValor) itens.push([`Copiar ${brl(v)}`, 'copiar', () => copiarValor(v)]); if (comValor.length) itens.push(null);
  const lancEl = t.closest('[data-editar]');
  const diaEl = t.closest('[data-dia]');
  const cardEl = t.closest('.ct-det');
  const contaEl = t.closest('[data-editar-conta]');
  const pqEl = t.closest('[data-pq], [data-pqm]');
  const serieEl = t.closest('[data-editar-serie]');
  if (serieEl) {
    const sr = A.E.series.find((x) => x.id === serieEl.dataset.editarSerie);
    if (sr) {
      itens.push(['Editar repetição', 'lapis', () => formSerie(sr)]);
      itens.push([sr.congelada ? 'Descongelar (voltar a contar)' : 'Congelar (não contar no saldo)', 'floco', () => alterar((E, t2) => {
        const x = E.series.find((y) => y.id === sr.id); x.congelada = !x.congelada; if (!x.congelada) delete x.congelada; x.v = (x.v || 0) + 1;
        for (const l of [...E.lancamentos]) if (l.serie_id === x.id && l.data >= A.hoje && !l.pago) excluirRegistro(E, 'lancamentos', l.id, t2);
        x.gerado_ate = addDias(A.hoje, -1) < x.inicio ? addDias(x.inicio, -1) : addDias(A.hoje, -1);
        return [x];
      }, sr.congelada ? 'Repetição descongelada' : 'Repetição congelada: não conta no saldo')]);
    }
  } else if (lancEl) {
    const l = A.C.todos.find((x) => x.id === lancEl.dataset.editar) || A.E.lancamentos.find((x) => x.id === lancEl.dataset.editar);
    const real = l && !l.virtual && !l.prevista ? A.E.lancamentos.find((x) => x.id === l.id) : null;
    if (real) {
      itens.push(['Editar', 'lapis', () => abrirForm(real, { editar: true })]);
      itens.push(['Duplicar', 'mais', () => abrirForm({ ...real, id: null, serie_id: null, parcela: null, grupo: null, tags: [...(real.tags || [])], data: A.hoje, pago: undefined })]);
      if (COM_CAT.includes(real.tipo)) itens.push([real.categoria ? 'Trocar categoria' : 'Dar uma categoria', 'cat', () => categorizar([real.id])]);
      if (lancEl.closest('#lc-corpo')) itens.push(['Selecionar vários', 'check', () => entrarSel(real.id)]);
      if (real.tipo === 'cartao' && real.serie_id && (real._aConfirmar || real.confirmado)) itens.push([real.confirmado ? 'Voltar para previsto' : 'Confirmar: caiu na fatura', 'ok', () => confirmarNaFatura([real.id], !real.confirmado)]);
      if (real.tipo !== 'cartao' && real.pago !== undefined) itens.push([real.pago ? 'Marcar como não pago' : 'Marcar como pago', 'ok', () => alterar((E) => { const x = E.lancamentos.find((y) => y.id === real.id); x.pago = !x.pago; if (x.pago && x.data > A.hoje) x.pago_em = A.hoje; return [x]; }, real.pago ? 'Marcado como não pago' : 'Marcado como pago')]);
      itens.push([real.congelado ? 'Descongelar (voltar a contar)' : 'Congelar (não contar no saldo)', 'floco', () => alterar((E) => { const x = E.lancamentos.find((y) => y.id === real.id); if (x.congelado) delete x.congelado; else x.congelado = true; return [x]; }, real.congelado ? 'Descongelado: volta a contar no saldo' : 'Congelado: não conta no saldo')]);
      itens.push(null, ['Excluir', 'lixo', () => excluirLanc(real), 'perigo']);
    } else if (l) itens.push(['O que é isso?', 'ajuda', () => lancEl.click()]);
  } else if (cardEl) {
    const cid = cardEl.dataset.cid;
    const atual = A.C.faturas.find((f) => f.cartao_id === cid && f.situacao === 'aberta');
    itens.push(['Novo gasto neste cartão', 'mais', () => abrirForm({ tipo: 'cartao', cartao_id: cid })]);
    if (atual) itens.push(['Ver fatura atual', 'lista', () => verFatura(cid, atual.ref)], ['Acertar com o banco', 'ok', () => acertarFatura(cid, atual.ref)]);
    itens.push(null, ['Editar cartão', 'lapis', () => formCartao(A.E.cartoes.find((c) => c.id === cid))]);
  } else if (diaEl) {
    const d = diaEl.dataset.dia;
    itens.push([`Novo lançamento em ${ddmm(d)}`, 'mais', () => abrirForm({ data: d })], [`Novo diário em ${ddmm(d)}`, 'mais', () => abrirForm({ tipo: 'diario', data: d })], ['Ver o dia', 'lista', () => abrirDia(d)]);
  } else if (contaEl) {
    const c = A.E.contas.find((x) => x.id === contaEl.dataset.editarConta);
    itens.push(['Editar conta', 'lapis', () => formConta(c)], ['Ajustar saldo', 'ok', () => abrirForm({ tipo: 'ajuste', conta_id: c.id })], ['Transferir', 'fluxo', () => abrirForm({ tipo: 'transferencia', conta_id: c.id })]);
  } else if (pqEl) {
    const id = pqEl.dataset.pq || pqEl.dataset.pqm;
    itens.push(['Guardar', 'mais', () => abrirForm({ tipo: 'economia', porquinho_id: id })], ['Resgatar', 'fluxo', () => abrirForm({ tipo: 'resgate', porquinho_id: id })], ['Rendimento (pelo saldo atual)', 'totais', () => rendimentoPeloSaldo(id)], ['Ajustar saldo', 'ok', () => abrirForm({ tipo: 'ajuste', porquinho_id: id, alvoPq: true })], null, ['Editar porquinho', 'lapis', () => formPorquinho(A.E.porquinhos.find((p) => p.id === id))]);
  }
  const lg = window.Ligar?.de(t); if (lg) itens.push(null, ['Perguntar à IA', 'lampada', () => window.IaSolta.usar(lg)], ['Ligar a um quadro', 'liga', () => window.Ligar.escolher(lg)]);
  if (itens.length) itens.push(null);
  const volta = Historico.feitos.at(-1); const vai = Historico.desfeitos.at(-1); const curtoMsg = (m) => (m.length > 26 ? m.slice(0, 25) + '…' : m);
  if (volta) itens.push([`Desfazer: ${curtoMsg(volta.msg)}`, 'desfaz', () => Historico.aplicar(false), '', 'Ctrl+Z']); if (vai) itens.push([`Refazer: ${curtoMsg(vai.msg)}`, 'refaz', () => Historico.aplicar(true), '', 'Ctrl+Y']); if (volta || vai) itens.push(null);
  itens.push(['Novo lançamento', 'mais', () => abrirAdicionar(), '', 'N'], ['Posso comprar?', 'sacola', () => abrirSimular(), '', 'S'], [Oculto.on ? 'Mostrar valores' : 'Ocultar valores', Oculto.on ? 'olho' : 'olhoN', alternarOculto], ['Buscar lançamentos', 'busca', () => irPara('#lancamentos'), '', '/'], ['Ir para hoje', 'cal', () => { A.ui.mes = ymDe(A.hoje); irPara('#saldos'); }, '', 'H']);
  const ancora = { getBoundingClientRect: () => ({ left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY, width: 0, height: 0 }) };
  const el = abrirPop(ancora, `<div class="pop-lista menu-ctx" role="menu">${itens.map((x, i) => (x ? `<button type="button" role="menuitem" class="pop-op${x[3] ? ' ' + x[3] : ''}" data-i="${i}"><span class="mi">${ic(x[1])}${esc(x[0])}</span>${x[4] ? `<kbd>${x[4]}</kbd>` : ''}</button>` : '<hr>')).join('').replace(/^<hr>|<hr>$/g, '')}</div>`, 210);
  // abre no ponto do clique (e não alinhado à direita)
  const w = el.offsetWidth; const h = el.offsetHeight;
  Object.assign(el.style, { left: `${Math.min(e.clientX, window.innerWidth - w - 8)}px`, top: `${Math.min(e.clientY, window.innerHeight - h - 8)}px` });
  el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { fecharPop(); itens[+b.dataset.i][2](); }; });
}

// ------------------------------------------------------------------ gestos no celular
// lançamento: arrastar para a direita = pago / não pago (compra no cartão: trocar a categoria; repetição no cartão: confirmar); para a esquerda = excluir (com Desfazer).
// qualquer lugar: pressionar e segurar = menu de ações (o mesmo do botão direito do PC).
const Gesto = { menuEm: 0, soltouEm: 0, parar: () => false };
(() => {
  let g = null;
  const LIMIAR = 0.33;
  Gesto.parar = () => { if (!g || g.modo) return false; clearTimeout(g.timer); g.modo = 'menu'; return true; };
  const realDe = (el) => { const id = el && el.dataset.editar; const l = id && A.E.lancamentos.find((x) => x.id === id); return l && !l.virtual ? l : null; };
  const acaoDir = (l) => (l.tipo === 'cartao' ? (l.serie_id && (l._aConfirmar || l.confirmado) ? (l.confirmado ? ['previsto', 'ampulheta'] : ['confirmar', 'ok']) : ['categoria', 'tag']) : l.pago !== undefined ? (l.pago ? ['não pago', 'relogio'] : ['pago', 'ok']) : null);
  const limpar = (el, animar) => { if (!el) return; el.classList.remove('arr', 'arr-n', 'arr-d', 'arr-e', 'arr-pronto'); el.style.removeProperty('--dx'); el.style.removeProperty('--dxa'); if (animar) { el.classList.add('arr-volta'); setTimeout(() => el.classList.remove('arr-volta'), 220); } };
  document.addEventListener('touchstart', (e) => {
    Gesto.soltouEm = 0; if (e.touches.length !== 1 || A.previa) { g = null; return; } // prévia: nem menu nem arrastar
    const t = e.target; if (t.closest('input, textarea, select, [contenteditable="true"], .pop, .teclado, .leque, .barra .mais, .barra [data-menu]')) { g = null; return; }
    const p = e.touches[0]; const lin = t.closest('[data-editar]');
    g = { x: p.clientX, y: p.clientY, t, lin: realDe(lin) ? lin : null, l: realDe(lin), dx: 0, modo: null };
    g.timer = setTimeout(() => { if (!g || g.modo) return; g.modo = 'menu'; Gesto.menuEm = Date.now(); navigator.vibrate?.(12); menuContexto(g.t, g.x, g.y); }, 480);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!g) return; const p = e.touches[0]; const dx = p.clientX - g.x; const dy = p.clientY - g.y;
    if (g.modo === 'levar') { e.preventDefault(); window.Ligar.mover(p.clientX, p.clientY); return; } if (g.modo === 'menu' && Math.hypot(dx, dy) > 14 && window.Ligar?.comecar(g.t)) { e.preventDefault(); fecharPop(); g.modo = 'levar'; window.Ligar.mover(p.clientX, p.clientY); return; } // segurou e andou, com a tela dividida: leva para o outro lado
    if (!g.modo) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      clearTimeout(g.timer);
      if (g.lin && Math.abs(dx) > Math.abs(dy) * 1.4) { g.modo = 'arrastar'; g.lin.classList.add('arr'); } else { g.modo = 'rolar'; return; }
    }
    if (g.modo !== 'arrastar') return;
    e.preventDefault();
    if (dx > 0 && !acaoDir(g.l)) { g.dx = Math.min(dx, 40) * 0.4; } else g.dx = dx; // sem ação para a direita: só resiste
    const w = g.lin.offsetWidth;
    g.lin.style.setProperty('--dx', `${g.dx}px`); g.lin.style.setProperty('--dxa', `${Math.abs(g.dx)}px`);
    g.lin.classList.toggle('arr-d', g.dx > 0); g.lin.classList.toggle('arr-e', g.dx < 0);
    const pronto = Math.abs(g.dx) > w * LIMIAR;
    if (pronto !== g.lin.classList.contains('arr-pronto')) { g.lin.classList.toggle('arr-pronto', pronto); if (pronto) navigator.vibrate?.(8); }
    const ad = acaoDir(g.l);
    g.lin.dataset.arrRot = g.dx > 0 ? (ad ? ad[0] : '') : 'excluir'; g.lin.classList.toggle('arr-n', g.dx > 0 && ad?.[0] === 'categoria');
  }, { passive: false });
  const fim = () => {
    if (!g) return; clearTimeout(g.timer);
    const { lin, l, dx, modo } = g; g = null; if (modo === 'menu') Gesto.soltouEm = Date.now(); if (modo === 'levar') { window.Ligar.soltar(true); return; }
    if (modo !== 'arrastar' || !lin) return;
    const pronto = Math.abs(dx) > lin.offsetWidth * LIMIAR;
    const engole = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    lin.addEventListener('click', engole, { capture: true, once: true }); setTimeout(() => lin.removeEventListener('click', engole, { capture: true }), 400); // não abre o lançamento ao soltar
    limpar(lin, true);
    if (!pronto) return;
    if (dx < 0) excluirLanc(l, true);
    else if (acaoDir(l)?.[0] === 'categoria') categorizar([l.id]);
    else if (l.tipo === 'cartao' && acaoDir(l)) confirmarNaFatura([l.id], !l.confirmado);
    else if (acaoDir(l)) alterar((E) => { const x = E.lancamentos.find((y) => y.id === l.id); x.pago = !x.pago; if (x.pago && x.data > A.hoje) x.pago_em = A.hoje; return [x]; }, l.pago ? 'Marcado como não pago' : 'Marcado como pago');
  };
  document.addEventListener('touchend', fim, { passive: true });
  document.addEventListener('touchcancel', () => { if (g) { clearTimeout(g.timer); limpar(g.lin, true); g = null; } }, { passive: true });
  // depois do toque longo, o "click" ao soltar não pode abrir o item que estava embaixo
  document.addEventListener('click', (e) => { if (Date.now() - Gesto.soltouEm < 350 || (Date.now() - Gesto.menuEm < 700 && !e.target.closest('.pop, .mhub'))) { e.stopPropagation(); e.preventDefault(); } }, true);
})();
