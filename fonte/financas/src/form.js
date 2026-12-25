// =====================================================================================
//  Formulários, ações e inicialização
// =====================================================================================
const VERSAO = '2.0';

// ------------------------------------------------------------------ adicionar (escolha do tipo)
function abrirAdicionar(preset = {}) {
  const item = (t) => `<button class="item" data-t="${t}">${bolinha(t)}<span class="tx"><b>${TIPOS[t].nome}</b><small>${TIPOS[t].dica}</small></span></button>`;
  const el = abrirCamada(`<div class="rapido"><input data-rapido placeholder="digite: mercado 45,90 nubank" enterkeyhint="go" autocomplete="off" aria-label="Lançamento rápido"><button class="btn pri" data-ok-rapido>${ic('seta')}</button></div>
    <p class="txt" style="padding-top:0">Valor, onde (cartão ou conta), "ontem", "12x"… o resto vira a descrição e a categoria vem de lançamentos parecidos.</p>
    <div class="lista">${PRINCIPAIS.map(item).join('')}</div><div class="sec">mais</div><div class="lista">${MAIS.map(item).join('')}</div>
    <div class="lista" style="margin-top:12px"><button class="item" data-simitem>${ic('sacola')}<span class="tx"><b>posso comprar?</b><small>simula uma compra no seu saldo antes de gastar</small></span></button>
      <label class="item">${ic('upload')}<span class="tx"><b>importar extrato ou fatura</b><small>CSV ou OFX do banco; o que já foi lançado é ignorado</small></span><input type="file" accept=".csv,.ofx,.txt,text/csv,application/x-ofx" data-a="importar-csv" hidden></label></div>`,
    { titulo: 'adicionar', ajuda: 'Entrada: dinheiro que entra na conta. Saída: gastos fixos e boletos. Diário: gastos do dia a dia (mercado, lanche). Economia: guardar num porquinho. Gasto com cartão: compra no crédito (entra na fatura). Em "mais": pagar fatura, resgatar de um porquinho, transferir entre contas, rendimento e ajuste de saldo.' });
  el.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { fecharCamada(); abrirForm({ tipo: b.dataset.t, ...preset }); }; });
  el.querySelector('[data-simitem]').onclick = () => { const v = el.querySelector('[data-rapido]').value; const p = v.trim() ? interpretarTexto(v) : {}; fecharCamada(); abrirSimular({ valor: p.valor, descricao: p.descricao, parcelas: p.parcelas, forma: p.tipo === 'cartao' && p.cartao_id ? 'k:' + p.cartao_id : undefined }); };
  const ir = () => { const v = el.querySelector('[data-rapido]').value; if (!v.trim()) return;
    if (/^\s*posso\b/i.test(v)) { const q = interpretarTexto(v.replace(/^\s*posso\s+(comprar\s+)?/i, '').replace(/\?/g, '')); fecharCamada(); abrirSimular({ valor: q.valor, descricao: q.descricao, parcelas: q.parcelas, forma: q.tipo === 'cartao' && q.cartao_id ? 'k:' + q.cartao_id : undefined }); return; }
    const p = interpretarTexto(v); fecharCamada(); abrirForm({ ...preset, ...p }); };
  el.querySelector('[data-ok-rapido]').onclick = ir;
  el.querySelector('[data-rapido]').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ir(); } });
  if (pc()) setTimeout(() => el.querySelector('[data-rapido]')?.focus(), 60);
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
function abrirForm(lanc, { editar } = {}) {
  const f = editar ? { ...lanc, tags: [...(lanc.tags || [])] } : novoLanc(lanc);
  if (editar && lanc.tipo === 'ajuste') f.alvo = lanc.porquinho_id ? 'p:' + lanc.porquinho_id : 'c:' + (lanc.conta_id || A.C.principal);
  else if (!editar && f.tipo === 'ajuste') f.alvo = lanc.alvoPq && f.porquinho_id ? 'p:' + f.porquinho_id : 'c:' + (f.conta_id || A.C.principal);
  f.repete = f.repete || 'nao'; f.parcelas = f.parcelas || 2;
  const el = abrirCamada('', { tipo: 'tela' });
  const desenhar = () => {
    const t = f.tipo; const T = TIPOS[t];
    const contas = A.E.contas.filter((c) => c.ativo !== false || c.id === f.conta_id);
    const cartoes = A.E.cartoes.filter((c) => c.ativo !== false || c.id === f.cartao_id);
    const pqs = A.E.porquinhos.filter((p) => !p.arquivado || p.id === f.porquinho_id);
    const sel = (nome, lista, atual, vazio) => `<select data-f="${nome}">${vazio ? `<option value="">${vazio}</option>` : ''}${lista.map(([v, r]) => `<option value="${esc(v)}"${String(atual ?? '') === String(v) ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>`;
    const linhaCampo = (ico, rot, conteudo) => `<label class="campo">${ic(ico)}<span class="rot">${rot}</span><span class="esp"></span>${conteudo}</label>`;
    let onde = '';
    if (t === 'cartao') {
      onde = linhaCampo('cartao', 'cartão', cartoes.length ? sel('cartao_id', cartoes.map((c) => [c.id, c.nome]), f.cartao_id) : '<a href="#cartoes" class="val">cadastrar cartão</a>');
      const card = A.E.cartoes.find((c) => c.id === f.cartao_id);
      if (card && f.data && !f.parcela) {
        const nat = refDaCompra(card, f.data);
        const refs = [...new Set([-1, 1, 2, 3].map((i) => somaMes(nat, i)).concat(f.fatura && f.fatura !== nat ? [f.fatura] : []))].sort();
        onde += linhaCampo('cal', 'fatura', sel('fatura', [['', `${mesCurto(nat)} · vence ${ddmm(datasDaFatura(card, nat).vencimento)}`], ...refs.map((r) => [r, mesCurto(r)])], f.fatura && f.fatura !== nat ? f.fatura : ''));
      }
    }
    else if (t === 'economia' || t === 'resgate') onde = linhaCampo('porco', 'porquinho', pqs.length ? sel('porquinho_id', pqs.map((p) => [p.id, p.nome]), f.porquinho_id) : '<span class="val">crie um em economias</span>')
      + linhaCampo('conta', t === 'economia' ? 'sai da conta' : 'cai na conta', sel('conta_id', [...contas.map((c) => [c.id, c.nome]), ['', 'nenhuma (não mexe no caixa)']], f.conta_id ?? ''));
    else if (t === 'rendimento') onde = linhaCampo('porco', 'onde rendeu', sel('alvoRend', [...pqs.map((p) => ['p:' + p.id, p.nome]), ...contas.map((c) => ['c:' + c.id, c.nome])], f.porquinho_id ? 'p:' + f.porquinho_id : 'c:' + (f.conta_id || '')));
    else if (t === 'ajuste') onde = linhaCampo('conta', 'saldo de', sel('alvo', [...contas.map((c) => ['c:' + c.id, c.nome]), ...pqs.map((p) => ['p:' + p.id, p.nome])], f.alvo));
    else if (t === 'transferencia') onde = linhaCampo('conta', 'de', sel('conta_id', contas.map((c) => [c.id, c.nome]), f.conta_id)) + linhaCampo('conta', 'para', sel('conta_destino_id', contas.map((c) => [c.id, c.nome]), f.conta_destino_id, 'escolha'));
    else if (t === 'fatura') {
      const fats = A.C.faturas.filter((x) => x.cartao_id === f.cartao_id && (x.devedor > 0.004 || x.ref === f.fatura));
      onde = linhaCampo('cartao', 'cartão', sel('cartao_id', cartoes.map((c) => [c.id, c.nome]), f.cartao_id))
        + linhaCampo('cal', 'fatura', sel('fatura', fats.map((x) => [x.ref, `${mesCurto(x.ref)} · ${brl(x.devedor)}`]), f.fatura, 'escolha'))
        + linhaCampo('conta', 'paga pela conta', sel('conta_id', contas.map((c) => [c.id, c.nome]), f.conta_id));
    } else if (contas.length > 1 || !contas.length) onde = linhaCampo('conta', 'conta', contas.length ? sel('conta_id', contas.map((c) => [c.id, c.nome]), f.conta_id) : '<a href="#contas" class="val">criar conta</a>');
    const temCat = ['entrada', 'saida', 'diario', 'cartao'].includes(t);
    const podeRepetir = !['ajuste'].includes(t) && !f.serie_id && !editar;
    const sug = f.descricao.length >= 1 && !editar ? descricoesConhecidas(A.E).filter((d) => norm(d).includes(norm(f.descricao)) && d !== f.descricao).slice(0, 8) : [];
    el.querySelector('.in').innerHTML = `
      <div class="fform"><h2>${bolinha(t, true)}${editar ? (lanc.virtual ? 'pagar fatura' : 'editar ' + T.nome) : 'nova ' .replace('nova', ['entrada', 'saida', 'economia', 'transferencia', 'fatura'].includes(t) ? 'nova' : 'novo') + T.nome}</h2><button class="ib" data-a="f-cancelar" aria-label="Fechar">${ic('x')}</button></div>
      <div class="valor"><span>R$</span><input data-f="valor" inputmode="decimal" placeholder="0,00" value="${f.valor === '' ? '' : esc(typeof f.valor === 'number' ? fmtNum.format(f.valor) : f.valor)}" aria-label="Valor"></div>
      ${t === 'ajuste' ? '<p class="txt" style="padding-top:10px">Informe o <b>saldo real</b> no fim do dia: o app calcula a diferença.</p>' : ''}
      <button class="campo" data-a="f-tipo">${bolinha(t, true)}<span class="rot">${T.nome}</span><span class="esp"></span><span class="chev">${ic('baixo')}</span></button>
      <label class="campo">${ic('lapis')}<input data-f="descricao" placeholder="descrição" value="${esc(f.descricao)}" autocomplete="off" enterkeyhint="done"></label>
      ${sug.length ? `<div class="sugest">${sug.map((d) => `<button type="button" data-sug="${esc(d)}">${esc(d)}</button>`).join('')}</div>` : ''}
      <label class="campo">${ic('cal')}<span class="rot">data</span><span class="esp"></span><input type="date" data-f="data" value="${f.data}" required></label>
      <div class="chips" style="padding-bottom:10px;border-bottom:1px solid var(--linha)">${[['hoje', A.hoje], ['ontem', addDias(A.hoje, -1)], ['amanhã', addDias(A.hoje, 1)]].map(([r, d]) => `<button type="button" class="chip${f.data === d ? ' on' : ''}" data-data="${d}">${r}</button>`).join('')}</div>
      ${onde}
      ${podeRepetir ? `<label class="campo">${ic('repete')}<span class="rot">repetição</span><span class="esp"></span>${sel('repete', [['nao', 'não repete'], ['mensal', 'mensalmente'], ['semanal', 'semanalmente'], ['diaria', 'diariamente'], ['anual', 'anualmente'], ['parcelado', 'parcelado']], f.repete)}</label>
        ${f.repete === 'parcelado' ? (() => { const pl = planoParcelas(f); return `<label class="campo"><span class="rot" style="padding-left:36px">parcelas</span><span class="esp"></span><input data-f="parcelas" type="number" min="2" max="72" value="${f.parcelas}" class="num-curto"></label>
          <label class="campo"><span class="rot" style="padding-left:36px">o valor digitado é</span><span class="esp"></span>${sel('modoParc', [['total', 'o total'], ['parcela', 'de cada parcela']], f.modoParc || 'total')}</label>
          <label class="campo"><span class="rot" style="padding-left:36px">1ª parcela</span><span class="esp"></span><input data-f="primeiraParc" inputmode="decimal" placeholder="igual às outras" value="${esc(f.primeiraParc || '')}" class="num-medio"></label>
          ${pl ? `<p class="parc-resumo">${pl.resumo} · total ${brl(pl.total)}</p>` : ''}`; })() : ''}
        ${['mensal', 'semanal', 'diaria', 'anual'].includes(f.repete) ? `<label class="campo"><span class="rot" style="padding-left:36px">até</span><span class="esp"></span><input type="date" data-f="ate" value="${f.ate || ''}"><span class="val">${f.ate ? '' : 'sem fim'}</span></label>` : ''}`
      : f.serie_id ? `<div class="campo">${ic('repete')}<span class="rot">repetição</span><span class="esp"></span><span class="val">faz parte de uma repetição</span></div>` : f.parcela ? `<div class="campo">${ic('repete')}<span class="rot">parcela</span><span class="esp"></span><span class="val">${esc(f.parcela)}</span></div>` : ''}
      ${temCat ? `<button class="campo" data-a="f-cat">${ic('cat')}<span class="rot">categoria</span><span class="esp"></span><span class="val">${esc(f.categoria || 'escolher')}${f.subcategoria ? ' · ' + esc(f.subcategoria) : ''}</span><span class="chev">${ic('baixo')}</span></button>` : ''}
      ${f._detalhes || f.tags.length || f.obs ? `<button class="campo" data-a="f-tags">${ic('tag')}<span class="rot">tags</span><span class="esp"></span><span class="val">${f.tags.length ? f.tags.map((x) => '#' + esc(x)).join(' ') : ''}</span><span class="chev">${ic('baixo')}</span></button>` : ''}
      ${t !== 'cartao' ? `<label class="campo">${ic('check')}<span class="rot">${t === 'entrada' || t === 'resgate' || t === 'rendimento' ? 'recebido' : t === 'ajuste' ? 'saldo conferido' : 'pago'}</span><span class="esp"></span><span class="alternar"><input type="checkbox" data-f="pago"${f.pago ? ' checked' : ''}><i></i></span></label>
        ${f.pago && t !== 'ajuste' ? (f._outroDia || (f.pago_em && f.pago_em !== f.data) ? `<label class="campo"><span class="rot" style="padding-left:36px">${t === 'entrada' || t === 'resgate' || t === 'rendimento' ? 'recebido em' : 'pago em'}</span><span class="esp"></span><input type="date" data-f="pago_em" value="${f.pago_em || (f.data <= A.hoje ? f.data : A.hoje)}"></label>`
          : `<button type="button" class="link sub" data-a="f-outrodia">${t === 'entrada' || t === 'resgate' || t === 'rendimento' ? 'recebido' : 'pago'} em outro dia?</button>`) : ''}` : ''}
      ${(f._detalhes || f.tags.length || f.obs || f.pontual) && ['diario', 'cartao'].includes(t) && !f.serie_id && !f.parcela && f.repete !== 'parcelado' ? `<label class="campo">${ic('fluxo')}<span class="rot">gasto pontual (fora da média)</span><span class="esp"></span><span class="alternar"><input type="checkbox" data-f="pontual"${f.pontual ? ' checked' : ''}><i></i></span></label>` : ''}
      ${f._detalhes || f.tags.length || f.obs || f.pontual || f.congelado ? `<label class="campo">${ic('floco')}<span class="rot">congelado (não conta no saldo)</span><span class="esp"></span><span class="alternar"><input type="checkbox" data-f="congelado"${f.congelado ? ' checked' : ''}><i></i></span></label>` : ''}
      ${f._detalhes || f.tags.length || f.obs || f.pontual || f.congelado ? `<label class="campo">${ic('nota')}<input data-f="obs" placeholder="observação" value="${esc(f.obs || '')}"></label>` : `<button type="button" class="link sub" data-a="f-detalhes">+ tags, observação, congelar${['diario', 'cartao'].includes(t) ? ', pontual' : ''}</button>`}
      <div class="form-pe">
        <button class="btn largo salvar" data-a="f-salvar">${editar ? 'salvar' : `adicionar ${T.nome}`}</button>
        ${editar && !lanc.virtual ? `<button class="link" data-a="f-duplicar">duplicar</button><button class="link" data-a="f-excluir" style="color:var(--neg)">excluir</button>` : ''}
        <button class="link" data-a="f-cancelar">cancelar</button></div>
      ${editar && lanc.criado ? `<p class="txt mut" style="text-align:center;font-size:12px">lançado em ${ddmmaa(lanc.criado.slice(0, 10))}${lanc.upd && lanc.upd.slice(0, 16) !== lanc.criado.slice(0, 16) ? ` · alterado em ${ddmmaa(lanc.upd.slice(0, 10))}` : ''}</p>` : ''}`;
    if (!editar && !f._focou) { f._focou = true; setTimeout(() => el.querySelector('[data-f=valor]')?.focus(), 60); }
  };
  const ler = (alvo) => {
    const k = alvo.dataset.f; if (!k) return;
    if (k === 'pago') f.pago = alvo.checked;
    else if (k === 'pontual') f.pontual = alvo.checked;
    else if (k === 'congelado') f.congelado = alvo.checked;
    else if (k === 'parcelas') f.parcelas = Math.max(2, Math.min(72, Number(alvo.value) || 2));
    else if (k === 'alvoRend') { const v = alvo.value; if (v.startsWith('p:')) { f.porquinho_id = v.slice(2); f.conta_id = null; } else { f.porquinho_id = null; f.conta_id = v.slice(2); } }
    else f[k] = alvo.value;
  };
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.f; ler(e.target);
    if (k === 'descricao') {
      const s = sugestaoPorDescricao(A.E, f.descricao);
      if (s && !editar) aplicarSugestao(f, s, false);
      // redesenha só a faixa de sugestões, sem perder o foco
      const box = el.querySelector('.sugest'); const sug = f.descricao ? descricoesConhecidas(A.E).filter((d) => norm(d).includes(norm(f.descricao)) && d !== f.descricao).slice(0, 8) : [];
      const html = sug.length ? `<div class="sugest">${sug.map((d) => `<button type="button" data-sug="${esc(d)}">${esc(d)}</button>`).join('')}</div>` : '';
      if (box) box.outerHTML = html || '<span hidden class="sugest-x"></span>'; else if (html) e.target.closest('.campo').insertAdjacentHTML('afterend', html);
      el.querySelector('.sugest-x')?.remove();
      const cv = el.querySelector('[data-a=f-cat] .val'); if (cv) cv.textContent = (f.categoria || 'escolher') + (f.subcategoria ? ' · ' + f.subcategoria : '');
    }
  });
  el.addEventListener('change', (e) => {
    const k = e.target.dataset.f; ler(e.target);
    if (['repete', 'cartao_id', 'data', 'parcelas', 'ate', 'pago', 'modoParc', 'primeiraParc'].includes(k) || (k === 'valor' && f.repete === 'parcelado')) { if (k === 'data' && !editar) { f.pago = f.data <= A.hoje; f.pago_em = null; } desenhar(); }
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button,[data-sug]'); if (!b) return;
    if (b.dataset.sug) { f.descricao = b.dataset.sug; const s = sugestaoPorDescricao(A.E, f.descricao); if (s) aplicarSugestao(f, s, true); desenhar(); return; }
    if (b.dataset.data) { f.data = b.dataset.data; if (!editar) f.pago = f.data <= A.hoje; desenhar(); return; }
    const a = b.dataset.a; if (!a) return;
    e.preventDefault();
    el.querySelectorAll('[data-f]').forEach((x) => { if (x.dataset.f !== 'pago' && x.type !== 'checkbox') ler(x); });
    if (a === 'f-cancelar') fecharCamada();
    else if (a === 'f-outrodia') { f._outroDia = true; desenhar(); el.querySelector('[data-f=pago_em]')?.focus(); }
    else if (a === 'f-detalhes') { f._detalhes = true; desenhar(); el.querySelector('[data-f=obs]')?.focus(); }
    else if (a === 'f-tipo') { const v = await escolher('tipo', [...PRINCIPAIS, ...MAIS].map((t) => ({ valor: t, rotulo: TIPOS[t].nome, dica: TIPOS[t].dica, icone: bolinha(t, true) })), f.tipo); if (v) { f.tipo = v; if (v === 'ajuste') f.alvo = 'c:' + (f.conta_id || A.C.principal); if (v === 'fatura' && !f.fatura) f.fatura = A.C.faturas.find((x) => x.cartao_id === f.cartao_id && x.devedor > 0.004 && x.situacao !== 'aberta')?.ref || null; desenhar(); } }
    else if (a === 'f-cat') { const v = await escolherCategoria(f); if (v) { f.categoria = v.categoria; f.subcategoria = null; desenhar(); } }
    else if (a === 'f-tags') { const v = await escolherTags(f.tags); if (v) { f.tags = v; desenhar(); } }
    else if (a === 'f-salvar') await salvarForm(f, lanc, editar);
    else if (a === 'f-excluir') { if (await excluirLanc(lanc)) fecharCamada(); }
    else if (a === 'f-duplicar') { fecharCamada(); abrirForm({ ...lanc, id: null, serie_id: null, parcela: null, grupo: null, tags: [...(lanc.tags || [])], data: A.hoje, pago: undefined }); }
  });
  desenhar();
}
function aplicarSugestao(f, s, forte) {
  if (forte || !f.categoria) f.categoria = s.categoria || f.categoria;
  if (s.fraca) return;
  if (forte && ['saida', 'diario', 'cartao', 'entrada'].includes(s.tipo) && ['saida', 'diario', 'cartao', 'entrada'].includes(f.tipo)) {
    f.tipo = s.tipo; if (s.cartao_id) f.cartao_id = s.cartao_id; if (s.conta_id) f.conta_id = s.conta_id;
  }
  if (forte && (f.valor === '' || f.valor == null) && s.valor) f.valor = s.valor;
  if (forte && !f.tags.length && s.tags?.length) f.tags = [...s.tags];
}
function escolherCategoria(f) {
  return new Promise((ok) => {
    const cats = categoriasDe(A.E, f.tipo);
    const el = abrirCamada(`<div class="chips" style="padding:14px 0 18px">${cats.map((c) => `<button class="chip${c === f.categoria ? ' on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}<button class="chip add" data-nova>+ nova</button></div>`,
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
  return null;
}
function registroDe(f) {
  const r = { tipo: f.tipo, valor: arred(lerNumero(f.valor)), descricao: (f.descricao || '').trim() || TIPOS[f.tipo].nome, data: f.data,
    conta_id: f.conta_id ?? null, conta_destino_id: f.tipo === 'transferencia' ? f.conta_destino_id : null,
    cartao_id: ['cartao', 'fatura'].includes(f.tipo) ? f.cartao_id : null, porquinho_id: ['economia', 'resgate'].includes(f.tipo) || (f.tipo === 'rendimento' && f.porquinho_id) ? f.porquinho_id : null,
    fatura: f.tipo === 'fatura' ? f.fatura : (f.tipo === 'cartao' ? f.fatura || null : null), categoria: f.categoria || (f.tipo === 'fatura' ? 'Cartão de crédito' : ['economia', 'resgate', 'rendimento'].includes(f.tipo) ? 'Investimentos' : null),
    subcategoria: f.subcategoria || null, tags: f.tags || [], obs: (f.obs || '').trim() || null, pontual: f.pontual && ['diario', 'cartao'].includes(f.tipo) ? true : undefined, congelado: f.congelado ? true : undefined, pago: f.tipo === 'cartao' ? undefined : !!f.pago };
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
      const n = pl.vals.length; const grupo = uid('G');
      await alterar((E) => { const out = []; for (let i = 0; i < n; i++) { const x = { ...r, id: uid('L'), grupo, parcela: `${i + 1}/${n}`, valor: pl.vals[i], data: addMeses(r.data, i), fatura: r.fatura ? somaMes(r.fatura, i) : null, pago: r.pago === undefined ? undefined : i === 0 ? r.pago : false, tags: [...r.tags] }; E.lancamentos.push(x); out.push(x); } return out; }, `${n} parcelas lançadas: ${pl.resumo}`);
    } else if (f.repete !== 'nao') {
      const sid = uid('S');
      await alterar((E, t) => {
        const s = { id: sid, v: 0, tipo: r.tipo, valor: r.valor, descricao: r.descricao, categoria: r.categoria, subcategoria: r.subcategoria, tags: r.tags,
          conta_id: r.conta_id, cartao_id: r.cartao_id, porquinho_id: r.porquinho_id, conta_destino_id: r.conta_destino_id,
          freq: f.repete, meses: 1, dia: +r.data.slice(8), dia_util: false, inicio: r.data, fim: f.ate || null, gerado_ate: null, upd: t };
        E.series.push(s); materializar(E, A.hoje);
        const primeira = E.lancamentos.find((l) => l.id === `${sid}.0@${r.data}`);
        if (primeira) { primeira.pago = r.pago; primeira.obs = r.obs; }
        return [s, primeira];
      }, `${TIPOS[r.tipo].nome} lançada, repetindo ${{ mensal: 'todo mês', semanal: 'toda semana', diaria: 'todo dia', anual: 'todo ano' }[f.repete]}`);
    } else {
      await alterar((E) => { const x = { ...r, id: uid('L') }; E.lancamentos.push(x); return [x]; }, `${TIPOS[r.tipo].nome} ${['entrada', 'saida', 'economia', 'transferencia'].includes(r.tipo) ? 'adicionada' : 'adicionado'}`);
    }
    fecharCamada(); return;
  }
  if (original.virtual) { // fatura prevista → vira pagamento real
    await alterar((E) => { const x = { ...r, id: uid('L') }; E.lancamentos.push(x); return [x]; }, 'Pagamento registrado'); fecharCamada(); return;
  }
  let escopo = 'este';
  if (original.serie_id && A.E.series.some((s) => s.id === original.serie_id)) {
    const mudouModelo = ['valor', 'descricao', 'categoria', 'conta_id', 'cartao_id', 'porquinho_id', 'tipo'].some((k) => String(original[k] ?? '') !== String(r[k] ?? '')) || original.data !== r.data;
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
      Object.assign(s, { tipo: r.tipo, valor: r.valor, descricao: r.descricao, categoria: r.categoria, subcategoria: r.subcategoria, tags: r.tags, conta_id: r.conta_id, cartao_id: r.cartao_id, porquinho_id: r.porquinho_id });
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
async function excluirLanc(l, rapido = false) {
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
    else excluirRegistro(E, 'lancamentos', l.id, t);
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
  return `<div class="resumo"><div class="kpi"><small>saldo no início</small><b>${brl(d.inicial)}</b></div><div class="kpi"><small>saldo no fim do dia</small><b class="${d.saldo < 0 ? 'neg' : ''}">${brl(d.saldo)}</b></div></div>
    ${(() => {
      if (!unicos.length) return `<div class="vazio"><div class="ic">${ic('calendario')}</div>Nada lançado neste dia.</div>`;
      // compras no cartão não saem da conta no dia: entram na fatura (que sai no vencimento)
      const conta = unicos.filter((l) => l.tipo !== 'cartao'); const cart = unicos.filter((l) => l.tipo === 'cartao');
      const efeito = arred(d.saldo - d.inicial);
      return `${conta.length ? `<div class="sec">mexem no saldo · ${efeito >= 0 ? '+' : '−'}${brl(Math.abs(efeito))}</div><div class="lista">${conta.map((l) => linhaLanc(l)).join('')}</div>` : ''}
        ${cart.length ? `<div class="sec">compras no cartão · vão para a fatura</div><div class="lista">${cart.map((l) => linhaLanc(l)).join('')}</div>` : ''}`;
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
    if (c.tipo === 'select') return `<label>${c.r}<select name="${c.k}">${c.opcoes.map(([o, r]) => `<option value="${esc(o)}"${String(v) === String(o) ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>`;
    return `<label>${c.r}<input name="${c.k}" ${c.tipo === 'num' ? 'inputmode="decimal"' : c.tipo ? `type="${c.tipo}"` : ''} value="${esc(c.tipo === 'num' && v !== '' ? fmtNum.format(Number(v) || 0) : v)}" ${c.obrig ? 'required' : ''} ${c.attrs || ''}>${c.dica ? `<small style="font-weight:400">${c.dica}</small>` : ''}</label>`;
  }).join('')}${extra}<button class="btn pri largo">Salvar</button>${aoExcluir ? '<button type="button" class="link" data-excl style="color:var(--neg)">Excluir</button>' : ''}</form>`;
  const el = abrirCamada(html, { titulo: esc(titulo) });
  el.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(e.target); const out = {};
    for (const c of campos) { const raw = fd.get(c.k); out[c.k] = c.tipo === 'check' ? raw === 'on' : c.tipo === 'num' ? (raw === '' || raw === null ? 0 : lerNumero(raw)) : c.tipo === 'number' ? Number(raw) : (raw || '').trim(); }
    const erro = await aoSalvar(out); if (erro) { toast(erro); return; }
    fecharCamada();
  };
  if (aoExcluir) el.querySelector('[data-excl]').onclick = async () => { if (await aoExcluir()) fecharCamada(); };
  return el;
}
function formConta(c = {}) {
  formSimples(c.id ? 'conta' : 'nova conta', [{ k: 'nome', r: 'Nome', obrig: true }, { k: 'saldo_inicial', r: 'Saldo inicial (R$)', tipo: 'num' }, { k: 'data_inicial', r: 'Data do saldo inicial', tipo: 'date', padrao: A.hoje },
    { k: 'limite', r: 'Limite da conta / cheque especial (R$)', tipo: 'num', dica: 'O saldo pode ficar negativo até esse valor; o socorro dos porquinhos só entra se passar dele.' },
    { k: 'cor', r: 'Cor', tipo: 'color', padrao: '#3E8E5A' }, { k: 'principal', r: 'Conta principal (salário e fixos caem aqui)', tipo: 'check', padrao: !A.E.contas.length }, { k: 'ativo', r: 'Ativa', tipo: 'check', padrao: true }], c,
  { aoSalvar: async (v) => { await alterar((E) => { let x = E.contas.find((y) => y.id === c.id); if (!x) { x = { id: uid('C') }; E.contas.push(x); } Object.assign(x, v); const out = [x]; if (v.principal) for (const y of E.contas) if (y.id !== x.id && y.principal) { y.principal = false; out.push(y); } return out; }, 'Conta salva'); },
    aoExcluir: c.id ? async () => { const n = A.E.lancamentos.filter((l) => l.conta_id === c.id || l.conta_destino_id === c.id).length; if (n) { toast(`A conta tem ${n} lançamento(s): desative em vez de excluir`); return false; } if (!(await confirmar('Excluir a conta?', 'Excluir'))) return false; await alterar((E, t) => { excluirRegistro(E, 'contas', c.id, t); }, 'Conta excluída'); return true; } : null });
}
function formCartao(c = {}) {
  formSimples(c.id ? 'cartão' : 'adicionar cartão', [{ k: 'nome', r: 'Nome', obrig: true }, { k: 'limite', r: 'Limite (R$)', tipo: 'num' }, { k: 'fechamento', r: 'Dia do fechamento', tipo: 'number', padrao: 1, attrs: 'min="1" max="31"' },
    { k: 'vencimento', r: 'Dia do vencimento', tipo: 'number', padrao: 10, attrs: 'min="1" max="31"' }, { k: 'conta_id', r: 'Fatura paga pela conta', tipo: 'select', opcoes: A.E.contas.map((x) => [x.id, x.nome]), padrao: A.C.principal },
    { k: 'cor', r: 'Cor', tipo: 'select', opcoes: [['', 'automática'], ...CORES_CARTAO.map(([h, n]) => [h, n])], padrao: '' },
    { k: 'ativo', r: 'Ativo', tipo: 'check', padrao: true }], c,
  { aoSalvar: async (v) => { if (!v.cor) v.cor = null; if (!(v.fechamento >= 1 && v.fechamento <= 31 && v.vencimento >= 1 && v.vencimento <= 31)) return 'Dias entre 1 e 31'; await alterar((E) => { let x = E.cartoes.find((y) => y.id === c.id); if (!x) { x = { id: uid('K') }; E.cartoes.push(x); } Object.assign(x, v); return [x]; }, 'Cartão salvo'); },
    aoExcluir: c.id ? async () => { const n = A.E.lancamentos.filter((l) => l.cartao_id === c.id).length; if (n) { toast(`O cartão tem ${n} lançamento(s): desative em vez de excluir`); return false; } if (!(await confirmar('Excluir o cartão?', 'Excluir'))) return false; await alterar((E, t) => { excluirRegistro(E, 'cartoes', c.id, t); }, 'Cartão excluído'); return true; } : null });
}
function formPorquinho(p = {}) {
  const saldo = p.id ? A.C.saldoPorquinho(p.id) : 0;
  const movs = p.id ? A.C.todos.filter((l) => l.porquinho_id === p.id).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 30) : [];
  formSimples(p.id ? p.nome : 'novo porquinho', [{ k: 'nome', r: 'Nome', obrig: true }, { k: 'meta', r: 'Meta (R$)', tipo: 'num' },
    { k: 'data_meta', r: 'Até quando', tipo: 'date' }, { k: 'rentabilidade', r: 'Onde/rentabilidade (ex.: 115% do CDI)' },
    ...(p.id ? [] : [{ k: 'saldo_existente', r: 'Já tem saldo? Saldo atual (R$)', tipo: 'num', dica: 'Para um cofrinho que já existe: entra só no porquinho, sem tirar das suas contas.' },
      { k: 'rend_existente', r: 'Quanto desse saldo é rendimento (R$)', tipo: 'num', dica: 'Opcional. Aparece em azul ao lado do saldo, como o quanto já rendeu.' }])], p,
  { extra: `<p class="mut">Reserva de emergência: o recomendado é 6 meses de custo de vida, hoje cerca de <b>${brl(faseFinanceira(A.C).custo * 6)}</b>.</p>` + (p.id ? `<p>Saldo hoje: <b>${brl(saldo)}</b></p>${movs.length ? `<div class="lista" style="margin:0 -16px">${movs.map((l) => linhaLanc(l, { mostrarData: true, doPq: true })).join('')}</div>` : ''}` : ''),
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
function formSerie(s) {
  formSimples(s.descricao, [{ k: 'descricao', r: 'Descrição', obrig: true }, { k: 'valor', r: 'Valor (R$)', tipo: 'num' },
    { k: 'freq', r: 'Repete', tipo: 'select', opcoes: [['mensal', 'mensalmente'], ['semanal', 'semanalmente'], ['diaria', 'diariamente'], ['anual', 'anualmente']] },
    { k: 'dia', r: 'Dia do mês', tipo: 'number', attrs: 'min="1" max="31"', padrao: +s.inicio.slice(8) }, { k: 'dia_util', r: 'Se cair no fim de semana, antecipar para sexta', tipo: 'check' },
    { k: 'fim', r: 'Termina em (vazio = sem fim)', tipo: 'date' }, { k: 'congelada', r: 'Congelada (fica na lista, mas não conta no saldo)', tipo: 'check' }], s,
  { extra: '<p>Alterar aqui muda os lançamentos ainda não pagos de hoje em diante.</p>',
    aoSalvar: async (v) => {
      await alterar((E, t) => {
        const x = E.series.find((y) => y.id === s.id); Object.assign(x, v, { fim: v.fim || null }); x.v = (x.v || 0) + 1;
        for (const l of [...E.lancamentos]) if (l.serie_id === x.id && l.data >= A.hoje && !l.pago) excluirRegistro(E, 'lancamentos', l.id, t);
        x.gerado_ate = addDias(A.hoje, -1) < x.inicio ? addDias(x.inicio, -1) : addDias(A.hoje, -1);
        return [x];
      }, 'Repetição atualizada');
    },
    aoExcluir: async () => { if (!(await confirmar('Excluir a repetição? Os lançamentos já pagos ficam; os futuros não pagos saem.', 'Excluir'))) return false;
      await alterar((E, t) => { for (const l of [...E.lancamentos]) if (l.serie_id === s.id && !l.pago && l.data >= A.hoje) excluirRegistro(E, 'lancamentos', l.id, t); excluirRegistro(E, 'series', s.id, t); }, 'Repetição excluída'); return true; } });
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
async function confirmarNaFatura(ids, sim = true) {
  await alterar((E) => { const out = []; for (const id of ids) { const x = E.lancamentos.find((y) => y.id === id); if (!x) continue; if (sim) x.confirmado = true; else delete x.confirmado; out.push(x); } return out; },
    sim ? (ids.length > 1 ? `${ids.length} confirmadas na fatura` : 'Confirmado na fatura') : 'Voltou para previsto');
}
function verFatura(cid, ref) {
  const achar = () => A.C.faturas.find((x) => x.cartao_id === cid && x.ref === ref);
  if (!achar()) return;
  let so = null; // categoria escolhida na faixa
  const el = abrirViva(() => { const f = achar() || { compras: [], pagamentos: [], real: 0, previsto: 0, aConfirmar: 0, total: 0, devedor: 0, situacao: 'sem compras', ...datasDaFatura(A.E.cartoes.find((c) => c.id === cid) || {}, ref) };
    const lanc = f.compras.filter((l) => !l.prevista && !l._aConfirmar); const cats = agruparCats(lanc); if (so && !cats.some((c) => c.categoria === so)) so = null;
    const vis = (so ? lanc.filter((l) => catDe(l) === so) : lanc).sort((a, b) => a.data.localeCompare(b.data));
    return `<div class="acoes" style="padding:14px 16px 2px;gap:8px;flex-wrap:wrap"><button class="btn pri" data-a="gasto-cartao" data-id="${esc(cid)}" data-ref="${ref}">${ic('mais')} adicionar compra</button><label class="btn">${ic('upload')} importar fatura (CSV/OFX)<input type="file" accept=".csv,.ofx,.txt,text/csv,application/x-ofx" data-a="importar-csv" data-cartao="${esc(cid)}" data-ref="${ref}" hidden></label></div><div class="resumo"><div class="kpi"><small>lançado</small><b>${brl(f.real)}</b><span>${f.compras.filter((l) => !l.prevista && !l._aConfirmar).length} compra(s)${f.previsto > 0.004 ? ` · + ${brl(f.previsto)} previsto = ${brl(f.total)}` : ''}</span></div><div class="kpi"><small>${f.situacao}</small><b>${brl(f.devedor)}</b><span>vence ${ddmm(f.vencimento)}</span></div></div>
    ${cats.length > 1 ? `<div class="faixa-fat">${faixaGastos(cats, (c) => `data-fcat="${esc(c.categoria)}"`, so)}</div>` : ''}
    <div class="sec">${so ? `${esc(so)} · ${vis.length} compra${vis.length === 1 ? '' : 's'} · ${brl(somaV(vis))}` : 'lançado'}</div><div class="lista">${vis.map((l) => linhaLanc(l, { mostrarData: true })).join('') || '<p class="txt">Nenhuma compra lançada ainda.</p>'}${so ? '' : f.pagamentos.map((l) => linhaLanc(l, { mostrarData: true })).join('')}</div>
    ${f.aConfirmar > 0.004 ? `<div class="sec">a confirmar · ${brl(f.aConfirmar)}</div><p class="txt">Repetições que devem cair nesta fatura. Quando aparecerem no app do banco, clique em "a confirmar" (no celular, arraste para a direita) e passam para lançado.</p><div class="acoes" style="padding:0 16px 10px"><button class="btn mini" data-a="confirmar-fatura" data-id="${esc(cid)}" data-ref="${ref}">${ic('ok')} confirmar todas</button></div><div class="lista prevs">${f.compras.filter((l) => l._aConfirmar).sort((a, b) => a.data.localeCompare(b.data)).map((l) => linhaLanc(l, { mostrarData: true })).join('')}</div>` : ''}
    ${f.previsto - f.aConfirmar > 0.004 ? `<div class="sec">previsto pela média · ${brl(f.previsto - f.aConfirmar)}</div><p class="txt">Estimativa pela média de gastos; some quando as compras de verdade forem lançadas. <a href="#previsoes">Ajustar</a></p><div class="lista prevs">${f.compras.filter((l) => l.prevista).sort((a, b) => a.data.localeCompare(b.data)).map((l) => linhaLanc(l, { mostrarData: true })).join('')}</div>` : ''}`; }, { titulo: `${esc(nomeCartao(cid))} · ${mesCurto(ref)}` });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-fcat]'); if (b) { so = so === b.dataset.fcat ? null : b.dataset.fcat; atualizarVivas(); } });
}

// ------------------------------------------------------------------ socorro / respiro / salário
async function programarSocorro() {
  const so = socorro(A.C); if (!so.precisa || !so.coberto) return;
  const conta = A.C.principal;
  const txt = `${so.etapas.map((e) => `${brl(e.coberto)} em ${ddmm(e.data)}`).join(' + ')}${so.devolucao ? `, devolvendo em ${ddmm(so.devolucao)}` : ''}`;
  if (!(await confirmar(`Programar o socorro: retirar ${txt}? Os resgates e a devolução entram como "a pagar"; dê baixa quando fizer no banco.`, 'Programar'))) return;
  await alterar((E) => {
    const out = []; const porPq = {}; const tag = 'socorro';
    for (const e of so.etapas) for (const it of e.itens) if (it.retirar > 0) {
      const x = { id: uid('L'), tipo: 'resgate', valor: it.retirar, descricao: `Socorro · retirada de ${nomePq(it.pid)}`, data: e.data, pago: false, conta_id: conta, porquinho_id: it.pid, categoria: 'Investimentos', tags: [tag], obs: so.devolucao ? `devolver em ${ddmmaa(so.devolucao)}` : null };
      E.lancamentos.push(x); out.push(x); porPq[it.pid] = (porPq[it.pid] || 0) + it.retirar;
    }
    if (so.devolucao) for (const [pid, v] of Object.entries(porPq)) { const x = { id: uid('L'), tipo: 'economia', valor: arred(v), descricao: `Socorro · devolução para ${nomePq(pid)}`, data: so.devolucao, pago: false, conta_id: conta, porquinho_id: pid, categoria: 'Investimentos', tags: [tag] }; E.lancamentos.push(x); out.push(x); }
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
function rendimentoPeloSaldo(pid) {
  const p = A.E.porquinhos.find((x) => x.id === pid); if (!p) return;
  const noApp = arred(A.C.saldoPorquinho(pid, A.hoje));
  formSimples(`rendimento · ${p.nome}`, [{ k: 'saldo', r: 'Quanto tem hoje no banco (R$)', tipo: 'num', obrig: true }], { saldo: '' }, {
    extra: `<p>No app: <b>${brl(noApp)}</b>. Informe o saldo que aparece no banco agora: a diferença vira o rendimento de hoje (não mexe nas contas).</p>`,
    aoSalvar: async (v) => {
      const real = arred(Number(v.saldo) || 0); const dif = arred(real - noApp);
      if (Math.abs(dif) < 0.01) { toast('Já estava igual ao banco'); return; }
      await alterar((E) => {
        // rendeu: lança o rendimento; diminuiu (IOF, taxa): ajusta o saldo para o valor do banco
        const l = dif > 0
          ? { id: uid('L'), tipo: 'rendimento', porquinho_id: pid, conta_id: null, valor: dif, data: A.hoje, pago: true, descricao: `Rendimento ${p.nome}`, tags: [] }
          : { id: uid('L'), tipo: 'ajuste', porquinho_id: pid, conta_id: null, valor: real, data: A.hoje, pago: true, descricao: `Saldo do banco (${p.nome})`, tags: [] };
        E.lancamentos.push(l); return [l];
      }, dif > 0 ? `Rendeu ${brl(dif)}` : `Saldo ajustado: ${brl(dif)}`);
    },
  });
}

// ------------------------------------------------------------------ redistribuir economias programadas
function abrirRedistribuir() {
  const r = redistribuirEconomias(A.C);
  if (!r.pend.length) { toast('Nenhuma economia programada'); return; }
  const mudam = r.movs.filter((m) => !m.igual);
  const pq = (id) => nomePq(id);
  const linhas = r.movs.map((m) => `<div class="item rd-item${m.igual ? ' rd-igual' : ''}"><span class="tx"><b>${esc(m.l.descricao)} <span class="mut" style="font-weight:500">· ${esc(pq(m.l.porquinho_id))}</span></b>
      <small>${m.igual ? `fica em ${ddmm(m.l.data)}` : `${ddmm(m.l.data)} → ${m.partes.map((p) => `<b>${ddmm(p.data)}</b>${m.partes.length > 1 || m.resta ? ` (${brl(p.valor)})` : ''}`).join(' + ') || '—'}${m.resta >= 0.01 ? ` · <span class="neg">${brl(m.resta)} não cabe nos próximos 12 meses</span>` : ''}`}</small></span><span class="vl">${brl(m.l.valor)}</span></div>`).join('');
  abrirCamada(`<p class="txt" style="padding-top:12px">Recoloca cada economia que ainda não foi feita na primeira data em que cabe sem o saldo das contas ficar abaixo de ${brl(r.colchao)}: a data original ou o próximo dia de entrada (salário, 13º). Se só cabe parte, guarda a parte e o resto vai para a entrada seguinte. A ordem e os porquinhos não mudam.</p>
    <div class="lista">
      <div class="item"><span class="tx"><b>pior saldo nos próximos 12 meses</b><small>antes → depois</small></span><span class="vl"><span class="neg">${brl(r.menorAntes.saldo)}</span> → <b class="${r.menorDepois.saldo < 0 ? 'neg' : 'pos'}">${brl(r.menorDepois.saldo)}</b></span></div>
    </div>
    <div class="sec">${mudam.length} de ${r.movs.length} mudam de data</div><div class="lista">${linhas}</div>
    <div class="form-pe"><button class="btn largo salvar" data-aplicar-rd${mudam.length ? '' : ' disabled'}>Aplicar</button></div>`, { titulo: 'redistribuir economias', ajuda: 'Nada muda até você tocar em Aplicar. Antes, o app guarda uma versão para dar para voltar.' });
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

// ------------------------------------------------------------------ posso comprar?
function abrirSimular(p = {}) {
  const cartoes = A.E.cartoes.filter((c) => c.ativo !== false);
  const contas = A.E.contas.filter((c) => c.ativo !== false);
  const s = { valor: p.valor || '', forma: p.forma || 'diario', parcelas: p.parcelas || 1, data: p.data || A.hoje, descricao: p.descricao || '' };
  const formas = [['diario', 'à vista (diário)'], ['saida', 'boleto ou Pix (saída)'], ...cartoes.map((c) => ['k:' + c.id, /cart/i.test(c.nome) ? c.nome : 'cartão ' + c.nome])];
  const el = abrirCamada(`<div class="sim">
    <div class="valor"><span>R$</span><input data-s="valor" inputmode="decimal" placeholder="0,00" value="${esc(s.valor)}" aria-label="Valor da compra"></div>
    <label class="campo">${ic('lapis')}<input data-s="descricao" placeholder="o que é (opcional)" value="${esc(s.descricao)}" autocomplete="off"></label>
    <label class="campo">${ic('conta')}<span class="rot">como</span><span class="esp"></span><select data-s="forma">${formas.map(([v, r]) => `<option value="${v}"${v === s.forma ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
    ${contas.length > 1 ? `<label class="campo sim-conta">${ic('banco')}<span class="rot">conta</span><span class="esp"></span><select data-s="conta_id">${contas.map((c) => `<option value="${c.id}"${c.id === A.C.principal ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>` : ''}
    <label class="campo">${ic('repete')}<span class="rot">parcelas</span><span class="esp"></span><input data-s="parcelas" type="number" min="1" max="72" value="${s.parcelas}" class="num-curto"></label>
    <label class="campo">${ic('cal')}<span class="rot">quando</span><span class="esp"></span><input type="date" data-s="data" value="${s.data}"></label>
    <div class="sim-res" aria-live="polite"></div>
    <div class="form-pe"><button class="btn largo salvar" data-lancar disabled>lançar de verdade</button></div></div>`, { titulo: 'posso comprar?', ajuda: 'Simula a compra no seu horizonte de saldos (com contas, faturas e previsões) e compara o menor saldo antes e depois. Nada é salvo até você tocar em "lançar de verdade".' });
  const res = el.querySelector('.sim-res'); const btn = el.querySelector('[data-lancar]');
  let tm = null;
  const ler = () => { el.querySelectorAll('[data-s]').forEach((i) => { s[i.dataset.s] = i.value; }); };
  const calc = () => {
    ler();
    const v = lerNumero(s.valor) || 0;
    const ehCartao = s.forma.startsWith('k:');
    const ct = el.querySelector('.sim-conta'); if (ct) ct.style.display = ehCartao ? 'none' : '';
    btn.disabled = !(v > 0);
    if (!(v > 0)) { res.innerHTML = '<p class="txt">Digite o valor para ver o impacto no seu saldo.</p>'; return; }
    const r = simular(A.C, { valor: v, tipo: ehCartao ? 'cartao' : s.forma, cartao_id: ehCartao ? s.forma.slice(2) : null, conta_id: s.conta_id, parcelas: s.parcelas, data: s.data || A.hoje });
    const V = { cabe: ['pos', 'ok', 'Cabe'], aperta: ['av', 'alerta', 'Cabe, mas aperta'], limite: ['av', 'banco', 'Cabe usando o limite'], nao: ['neg', 'alerta', 'Não cabe agora'], 'ja-negativo': ['neg', 'alerta', 'Não cabe agora'] }[r.nivel];
    const frase = {
      cabe: `O menor saldo dos próximos ${r.meses} meses fica em <b>${brl(r.depois.menor.saldo)}</b> (${ddmm(r.depois.menor.data)}), acima do colchão de ${brl(r.colchao)}.`,
      aperta: `O saldo não fica negativo, mas fica abaixo do colchão de ${brl(r.colchao)} a partir de ${ddmm(r.depois.abaixo.data)}. Menor saldo: <b>${brl(r.depois.menor.saldo)}</b> em ${ddmm(r.depois.menor.data)}.`,
      limite: `O saldo fica negativo em <b>${ddmm(r.depois.neg.data)}</b>, mas dentro do limite da conta: usa até <b>${brl(-r.depois.menor.saldo)}</b> de ${brl(r.limite)} (${ddmm(r.depois.menor.data)}). Com juros enquanto estiver negativo.`,
      nao: r.limite ? `O saldo passa do limite da conta em <b>${ddmm(r.depois.estoura.data)}</b> e chega a ${brl(r.depois.menor.saldo)} em ${ddmm(r.depois.menor.data)} (limite de ${brl(r.limite)}).` : `O saldo fica negativo em <b>${ddmm(r.depois.neg.data)}</b> e chega a ${brl(r.depois.menor.saldo)} em ${ddmm(r.depois.menor.data)}.`,
      'ja-negativo': `Mesmo sem essa compra o saldo já ${r.limite ? 'passa do limite da conta' : 'fica negativo'} em ${ddmm((r.antes.estoura || r.antes.neg).data)}. Com ela, o pior saldo vai de ${brl(r.antes.menor.saldo)} para <b>${brl(r.depois.menor.saldo)}</b>${r.depois.neg && r.depois.neg.data < r.antes.neg.data ? ` e o negativo chega antes, em ${ddmm(r.depois.neg.data)}` : ''}.`,
    }[r.nivel];
    res.innerHTML = `<div class="veredito ${V[0]}"><span class="ico">${ic(V[1])}</span><span><b>${V[2]}</b>${frase}</span></div>
      <div class="lista">
        ${r.n > 1 ? `<div class="item"><span class="tx"><b>${r.n}× de ${brl(r.parte)}</b><small>${ehCartao ? 'nas próximas faturas' : 'uma por mês'}</small></span><span class="vl">${brl(r.valor)}</span></div>` : ''}
        <div class="item"><span class="tx"><b>menor saldo</b><small>próximos ${r.meses} meses</small></span><span class="vl"><small class="mut">${brl(r.antes.menor.saldo)} →</small> <b class="${r.depois.menor.saldo < 0 ? 'neg' : ''}">${brl(r.depois.menor.saldo)}</b></span></div>
        <div class="item"><span class="tx"><b>respiro</b><small>quanto daria para guardar</small></span><span class="vl"><small class="mut">${brl(r.antes.respiro)} →</small> <b>${brl(r.depois.respiro)}</b></span></div>
        ${r.quando ? `<div class="item"><span class="tx"><b>quando cabe</b><small>à vista, sem ficar abaixo do colchão</small></span><span class="vl"><b class="pos">${ddmm(r.quando)}</b></span></div>` : ''}
      </div>
      <div class="grafico">${graficoSaldo(r.depois.serie.filter((d) => d.data <= addMeses(A.hoje, 6)), { altura: 120, largura: 360 })}</div>`;
  };
  el.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(calc, 250); });
  el.addEventListener('change', () => { clearTimeout(tm); calc(); });
  btn.onclick = () => {
    ler(); const v = lerNumero(s.valor) || 0; if (!(v > 0)) return;
    const ehCartao = s.forma.startsWith('k:'); const n = Math.max(1, Math.round(Number(s.parcelas) || 1));
    fecharCamada();
    abrirForm({ tipo: ehCartao ? 'cartao' : s.forma, valor: v, data: s.data || A.hoje, descricao: s.descricao, ...(ehCartao ? { cartao_id: s.forma.slice(2) } : { conta_id: s.conta_id || A.C.principal }), ...(n > 1 ? { repete: 'parcelado', parcelas: n } : {}) });
  };
  calc();
  setTimeout(() => el.querySelector('[data-s=valor]')?.focus(), 60);
}

function guardarRespiro() {
  const rs = respiro(A.C); if (!(rs.valor > 0)) { toast('Sem respiro no momento'); return; }
  const alvo = A.E.porquinhos.filter((p) => !p.arquivado).map((p) => [p, planoMeta(A.C, p)]).filter(([, m]) => m && m.falta > 0).sort((a, b) => (b[1].porMes || 0) - (a[1].porMes || 0))[0];
  abrirForm({ tipo: 'economia', valor: rs.valor, data: rs.data, descricao: 'Guardar (respiro)', ...(alvo ? { porquinho_id: alvo[0].id } : {}) });
}
function programarSalario() {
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

// ------------------------------------------------------------------ exportar / importar CSV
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
        l.tipo === 'ajuste' ? (l._efeito || 0) : (TIPOS[l.tipo].sinal || 0) * (Number(l.valor) || 0), l.conta_id ? nomeConta(l.conta_id) : '', l.cartao_id ? nomeCartao(l.cartao_id) : '', l._ref || l.fatura || '', l.porquinho_id ? nomePq(l.porquinho_id) : '',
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
function lerCsv(txt) {
  txt = txt.replace(/^﻿/, '');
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
/** Importa extrato da conta ou fatura do cartão (CSV ou OFX): mostra o que é novo e o que já estava lançado antes de gravar. */
async function importarCsv(file, pre = null) { // pre: { cartao, ref } quando vem de dentro de uma fatura
  const txt = await file.text();
  let regs; const dica = { tipo: null, banco: null, ref: null };
  const BANCOS = { '0260': 'nubank', '260': 'nubank', '0341': 'itau', '341': 'itau', '0323': 'mercado pago', '323': 'mercado pago', '0637': 'sofisa', '637': 'sofisa' };
  const nArq0 = norm(file.name);
  for (const b of ['nubank', 'itau', 'mercado pago', 'mercadopago', 'sofisa']) if (nArq0.includes(b.replace(' ', '')) || nArq0.includes(b)) dica.banco = b === 'mercadopago' ? 'mercado pago' : b;
  const dArq = /(\d{4})-(\d{2})-(\d{2})/.exec(file.name); // ex.: Nubank_2026-12-15.csv = fatura que vence em 15/12
  if (/<OFX>|<STMTTRN>/i.test(txt)) {
    regs = lerOfx(txt);
    dica.tipo = /<CCSTMTRS>/i.test(txt) ? 'k' : 'c';
    const bid = (/<BANKID>\s*(\d+)/i.exec(txt) || [])[1]; const org = norm((/<ORG>([^<\r\n]*)/i.exec(txt) || [])[1] || '');
    dica.banco = BANCOS[bid] || (org.includes('nu ') || org.startsWith('nu') ? 'nubank' : org.includes('itau') ? 'itau' : org.includes('mercado') ? 'mercado pago' : org.includes('sofisa') ? 'sofisa' : dica.banco);
  } else {
    const linhas = lerCsv(txt);
    if (linhas.length < 2) { toast('Arquivo vazio'); return; }
    const cab = linhas[0].map((c) => norm(c));
    const achar = (...nomes) => cab.findIndex((c) => nomes.some((n) => c === n || c.includes(n)));
    const iD = achar('data', 'date'); const iDesc = achar('descricao', 'description', 'historico', 'estabelecimento', 'title', 'lancamento', 'titulo');
    const iV = achar('valor', 'amount', 'value', 'quantia'); const iCat = achar('categoria', 'category');
    if (iD < 0 || iV < 0) { toast('Não achei as colunas de data e valor'); return; }
    if (cab.includes('title') && cab.includes('amount')) { dica.tipo = 'k'; dica.banco = dica.banco || 'nubank'; } // fatura do Nubank
    else if (cab.includes('identificador')) { dica.tipo = 'c'; dica.banco = dica.banco || 'nubank'; } // conta do Nubank
    regs = linhas.slice(1).map((l) => ({ data: dataCsv(l[iD]), descricao: (l[iDesc] ?? '').trim(), valor: lerNumero(l[iV]), categoria: iCat >= 0 ? (l[iCat] || '').trim() : '' })).filter((r) => r.data && !Number.isNaN(r.valor) && r.valor !== 0);
  }
  if (!regs.length) { toast('Nenhuma linha válida no arquivo'); return; }
  const destinos = [...A.E.cartoes.filter((c) => c.ativo !== false).map((c) => ['k:' + c.id, `Cartão · ${c.nome}`]), ...A.E.contas.filter((c) => c.ativo !== false).map((c) => ['c:' + c.id, `Conta · ${c.nome}`])];
  // destino automático: tipo (cartão/conta) pelo formato do arquivo e banco pelo código do OFX, cabeçalho ou nome do arquivo
  const casa = (v, r) => (!dica.tipo || v.startsWith(dica.tipo + ':')) && (!dica.banco || norm(r).includes(dica.banco));
  const palpite = (pre && destinos.some(([v]) => v === 'k:' + pre.cartao) ? 'k:' + pre.cartao : null) || destinos.find(([v, r]) => casa(v, r))?.[0] || destinos.find(([v]) => !dica.tipo || v.startsWith(dica.tipo + ':'))?.[0] || destinos[0]?.[0];
  if (dArq && palpite?.startsWith('k:')) dica.ref = `${dArq[1]}-${dArq[2]}`;
  if (pre?.ref && !dica.ref) dica.ref = pre.ref;
  const auto = !!(dica.tipo && dica.banco && destinos.some(([v, r]) => casa(v, r)));
  const reParc = /(?:parcela\s*)?(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\b/i;
  const palavras = (t) => new Set(norm(t).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((w) => w.length >= 4 && !/^\d+$/.test(w)));
  const parecido = (a, b) => { const A1 = palavras(a); for (const w of palavras(b)) if (A1.has(w)) return true; return norm(a).slice(0, 6) === norm(b).slice(0, 6); };
  const dias = (a, b) => Math.abs((dataDe(a) - dataDe(b)) / 864e5);
  /**
   * Casa cada linha do arquivo com no máximo um lançamento já existente (um para um):
   * mesmo valor e descrição parecida na mesma fatura (cartão) ou até 7 dias (conta); senão mesmo valor em até 3 dias; ou a mesma parcela.
   * O que casa não é lançado de novo; se a data for diferente, a do banco vale.
   */
  const analisar = (dest, inv, refFixa) => {
    const ehCartao = dest.startsWith('k:'); const id = dest.slice(2);
    const cartao = ehCartao ? A.E.cartoes.find((c) => c.id === id) : null;
    let sinal = inv ? -1 : 1;
    if (ehCartao && !inv) { const neg = regs.filter((r) => r.valor < 0).length; if (neg > regs.length / 2) sinal = -1; } // OFX de cartão: compras negativas
    const refDe = (l) => l.fatura || refDaCompra(cartao, l.data);
    const mesmos = A.E.lancamentos.filter((l) => !l.cancelado && l.tipo !== 'fatura' && (ehCartao ? l.cartao_id === id && l.tipo === 'cartao' : l.conta_id === id));
    const usados = new Set(); const novos = []; const ja = []; const fora = [];
    const linhas = regs.map((r) => ({ r, v: sinal * r.valor })).sort((x, y) => x.r.data.localeCompare(y.r.data));
    for (const { r, v } of linhas) {
      if (ehCartao && v < 0) { fora.push(r); continue; } // pagamento da fatura, estorno etc.
      const valor = arred(Math.abs(v)); const pm = reParc.exec(r.descricao);
      const parcela = pm && +pm[2] > 1 ? `${+pm[1]}/${+pm[2]}` : undefined;
      const rRef = ehCartao ? (refFixa || refDaCompra(cartao, r.data)) : null;
      const cands = mesmos.filter((l) => !usados.has(l.id) && Math.abs(arred(l.valor) - valor) < 0.01).sort((x, y) => dias(x.data, r.data) - dias(y.data, r.data));
      const dup = cands.find((l) => l.data === r.data && parecido(l.descricao, r.descricao))
        || cands.find((l) => parecido(l.descricao, r.descricao) && (ehCartao ? refDe(l) === rRef || dias(l.data, r.data) <= 10 : dias(l.data, r.data) <= 7))
        || cands.find((l) => dias(l.data, r.data) <= 3)
        || (parcela && cands.find((l) => l.parcela === parcela));
      const x = { ...r, valor, sinal: v >= 0 ? 1 : -1, parcela, ref: rRef };
      if (dup) { usados.add(dup.id); ja.push({ ...x, l: dup, mudaData: dup.data !== r.data && !dup.serie_id && !dup.parcela }); } else novos.push(x);
    }
    // o que está no app nas mesmas faturas (ou no mesmo período), até a última data do arquivo, e não veio no arquivo
    const dMin = linhas[0]?.r.data; const dMax = linhas[linhas.length - 1]?.r.data;
    const refsArq = new Set([...novos, ...ja].map((x) => x.ref).filter(Boolean));
    const sobra = mesmos.filter((l) => !usados.has(l.id) && !l.virtual && l.data <= dMax && (ehCartao ? refsArq.has(refDe(l)) : l.data >= dMin));
    return { novos, ja, fora, sobra, ehCartao, id };
  };
  const refs = (cid) => { const hoje = A.hoje; return [-2, -1, 0, 1, 2].map((i) => somaMes(ymDe(hoje), i)); };
  const el = abrirCamada(`<form class="fs" style="padding-top:12px"><p><b>${esc(file.name)}</b>: ${regs.length} linha(s) entre ${ddmmaa(regs.map((r) => r.data).sort()[0])} e ${ddmmaa(regs.map((r) => r.data).sort().pop())}.</p>
    <label>Lançar em<select name="dest">${destinos.map(([v, r]) => `<option value="${v}"${v === palpite ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
    ${auto ? `<p class="mut" style="margin:0">Reconhecido automaticamente: ${dica.tipo === 'k' ? 'fatura de cartão' : 'extrato de conta'} ${esc(dica.banco)}${dica.ref ? `, vencimento em ${mesCurto(dica.ref)}` : ''}. Confira e importe.</p>` : ''}
    <label class="so-cartao">Fatura<select name="ref"><option value="">pela data de cada compra</option>${[...new Set([...(dica.ref ? [dica.ref] : []), ...refs()])].sort().map((r) => `<option value="${r}"${r === dica.ref ? ' selected' : ''}>fatura de ${mesCurto(r)} (todas nela)</option>`).join('')}</select></label>
    <label class="so-conta">Gastos da conta entram como<select name="tipoConta"><option value="diario">diário</option><option value="saida">saída</option></select></label>
    <label class="check"><input type="checkbox" name="inv"> Inverter sinal dos valores</label>
    <div class="imp-resumo"></div>
    <button class="btn pri largo">Importar</button></form>`, { titulo: 'importar extrato ou fatura' });
  const form = el.querySelector('form');
  let an = null;
  const atualizar = () => {
    const fd = new FormData(form); an = analisar(fd.get('dest'), fd.get('inv') === 'on', fd.get('ref'));
    form.querySelector('.so-cartao').style.display = an.ehCartao ? '' : 'none';
    form.querySelector('.so-conta').style.display = an.ehCartao ? 'none' : '';
    const soma = (xs) => xs.reduce((a, x) => a + (Number(x.valor) || 0) * (an.ehCartao ? 1 : (x.sinal || 1)), 0);
    const nData = an.ja.filter((x) => x.mudaData).length;
    const marcarSobra = form.querySelector('[name=sobra]')?.checked;
    const linhaL = (x, extra = '') => `<div class="item"><span class="tx"><b>${esc(x.descricao)}</b><small>${ddmm(x.data)}${x.parcela ? ' · ' + x.parcela : ''}${extra}</small></span><span class="vl">${brl(x.valor)}</span></div>`;
    form.querySelector('.imp-resumo').innerHTML = `<div class="lista" style="margin:0">
      <div class="item"><span class="tx"><b>${an.novos.length} novo(s)</b><small>serão lançados</small></span><span class="vl">${brl(soma(an.novos))}</span></div>
      <div class="item"><span class="tx"><b>${an.ja.length} já lançado(s)</b><small>não duplicam${nData ? ` · ${nData} com a data acertada pela do banco` : ''}</small></span><span class="vl">${brl(soma(an.ja))}</span></div>
      ${an.fora.length ? `<div class="item"><span class="tx"><b>${an.fora.length} pagamento(s) ou crédito(s)</b><small>ignorados na fatura</small></span><span class="vl">${brl(an.fora.reduce((a, r) => a + Math.abs(r.valor), 0))}</span></div>` : ''}
      ${an.sobra.length ? `<label class="item check-item"><input type="checkbox" name="sobra"${marcarSobra ? ' checked' : ''}><span class="tx"><b>${an.sobra.length} no app que não estão no arquivo</b><small>${an.ehCartao ? 'nas mesmas faturas' : 'no mesmo período'}: marque para excluir e deixar igual ao banco</small></span><span class="vl">${brl(soma(an.sobra))}</span></label>` : ''}</div>
      <p class="mut" style="margin:6px 0 0">Total do arquivo: <b>${brl(soma(an.novos) + soma(an.ja))}</b>${an.ehCartao ? ` · no app depois de importar: <b>${brl(soma(an.novos) + soma(an.ja) + (marcarSobra ? 0 : soma(an.sobra)))}</b>` : ''}</p>
      ${an.novos.length ? `<details class="como"><summary>ver os novos</summary><div class="lista" style="margin:0">${an.novos.slice(0, 80).map((x) => linhaL(x)).join('')}</div></details>` : ''}
      ${an.sobra.length ? `<details class="como"><summary>ver os que não estão no arquivo</summary><div class="lista" style="margin:0">${an.sobra.map((x) => linhaL(x, x.serie_id ? ' · repetição' : x.origem === 'importado' ? ' · importado antes' : '')).join('')}</div></details>` : ''}`;
  };
  form.addEventListener('change', atualizar); atualizar();
  form.onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(form); atualizar();
    const tirar = fd.get('sobra') === 'on' ? an.sobra : [];
    const nData = an.ja.filter((x) => x.mudaData).length;
    if (!an.novos.length && !tirar.length && !nData) { toast('Tudo já está igual ao arquivo'); return; }
    await guardarVersao('antes de importar extrato', true);
    const ref = fd.get('ref');
    await alterar((E, t) => {
      const out = [];
      for (const r of an.novos) {
        const tipo = an.ehCartao ? 'cartao' : r.sinal > 0 ? 'entrada' : fd.get('tipoConta');
        const sg = sugestaoPorDescricao(E, r.descricao);
        const x = { id: uid('L'), tipo, valor: r.valor, descricao: r.descricao || TIPOS[tipo].nome, data: r.data, pago: tipo === 'cartao' ? undefined : r.data <= A.hoje,
          conta_id: an.ehCartao ? null : an.id, cartao_id: an.ehCartao ? an.id : null, fatura: an.ehCartao && ref ? ref : null, parcela: r.parcela,
          categoria: r.categoria || sg?.categoria || null, subcategoria: r.categoria ? null : sg?.subcategoria || null, tags: [], origem: 'importado' };
        E.lancamentos.push(x); out.push(x);
      }
      for (const x of an.ja) if (x.mudaData) { const l = E.lancamentos.find((y) => y.id === x.l.id); if (l) { l.data = x.data; if (an.ehCartao && ref && !l.fatura) l.fatura = ref; out.push(l); } }
      if (an.ehCartao) for (const x of an.ja) { const l = E.lancamentos.find((y) => y.id === x.l.id); if (l && l.serie_id && !l.confirmado) { l.confirmado = true; if (!out.includes(l)) out.push(l); } } // repetição que está no arquivo do banco: confirmada na fatura
      for (const l of tirar) excluirRegistro(E, 'lancamentos', l.id, t);
      return out;
    }, null);
    fecharCamada();
    toast([an.novos.length ? `${an.novos.length} importado(s)` : '', nData ? `${nData} data(s) acertada(s)` : '', tirar.length ? `${tirar.length} excluído(s)` : '', an.ja.length ? `${an.ja.length} já estavam lançados` : ''].filter(Boolean).join(', '), true);
  };
}

// ------------------------------------------------------------------ eventos
function irPara(h) { if (location.hash === h) render(); else location.hash = h; }
document.addEventListener('click', async (e) => {
  if (e.target.closest('.tela') && e.target.closest('.tela') !== pilha[pilha.length - 1]) return;
  const fechar = e.target.closest('[data-fechar]'); if (fechar) { fecharCamada(); return; }
  if (e.target.closest('.tela')) return; // a tela de formulário trata os próprios cliques
  const b = e.target.closest('[data-a],[data-ir],[data-voltar],[data-mes],[data-hz],[data-dia],[data-editar],[data-editar-conta],[data-editar-cartao],[data-editar-serie],[data-pq],[data-pagar-fatura],[data-acertar-fatura],[data-ver-fatura],[data-gasto],[data-cat],[data-div],[data-exportar],[data-versao],[data-conflito],[data-pontual],[data-fora-desc]');
  if (!b || b.matches('input[type=file]')) return;
  const ds = b.dataset;
  if (b.tagName === 'A' && !ds.pq) { if (pilha.length) { const h = b.getAttribute('href'); e.preventDefault(); fecharTudo(); setTimeout(() => irPara(h), 30); } return; }
  e.preventDefault();
  if (ds.ir) { fecharTudo(); irPara(ds.ir); return; }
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
  if (ds.cat) { const v = await pedirTexto('renomear categoria', { valor: ds.cat, dica: 'Vale para todos os lançamentos e repetições com essa categoria.' }); if (v && v.trim() && v.trim() !== ds.cat) await alterar((E) => { const out = []; for (const l of E.lancamentos) if (l.categoria === ds.cat) { l.categoria = v.trim(); out.push(l); } for (const s of E.series) if (s.categoria === ds.cat) { s.categoria = v.trim(); out.push(s); } return out; }, 'Categoria renomeada'); return; }
  if (ds.div !== undefined) { const d = divergencias(A.E)[+ds.div]; const [cat, sub] = d.cats[0][0].split(' · '); await alterar((E) => { const out = []; for (const l of E.lancamentos) if (d.ids.includes(l.id)) { l.categoria = cat === '—' ? null : cat; l.subcategoria = sub || null; out.push(l); } return out; }, `"${d.nome}" padronizado como ${d.cats[0][0]}`); return; }
  switch (ds.a) {
    case 'adicionar': abrirAdicionar(); break;
    case 'novo-tipo': abrirForm({ tipo: ds.tipo, alvoPq: !!ds.pq }); break;
    case 'pq-acao': if (ds.tipo === 'rendimento') { rendimentoPeloSaldo(ds.id); break; } abrirForm({ tipo: ds.tipo, porquinho_id: ds.id, ...(ds.tipo === 'ajuste' ? { alvoPq: true } : {}) }); break;
    case 'ir-hoje': A.ui.mes = ymDe(A.hoje); A.ui.rolarHoje = true; render(); break;
    case 'tot-hoje': A.ui.totMes = ymDe(A.hoje); render(); break;
    case 'contas-sel': { const v = await escolher('contas', [{ valor: '*', rotulo: 'todas as contas' }, ...A.E.contas.filter((c) => c.ativo !== false).map((c) => ({ valor: c.id, rotulo: c.nome }))], A.ui.contas?.length === 1 ? A.ui.contas[0] : '*'); if (v) { A.ui.contas = v === '*' ? [] : [v]; Banco.gravar('contasSel', A.ui.contas); render(); } break; }
    case 'col-tipo': { const v = await escolher('mostrar na coluna', Object.entries(COLS).map(([k, r]) => ({ valor: k, rotulo: r, icone: k === 'todos' ? '' : bolinha(k, true) })), A.ui.colTipo); if (v) { A.ui.colTipo = v; Banco.gravar('colTipo', v); render(); } break; }
    case 'explicar': explicarIndicador(ds.k); break;
    case 'simular': abrirSimular(); break;
    case 'socorro-feito': {
      // vira lançamento de verdade: as retiradas de hoje (pagas) e a devolução planejada (a pagar, na data)
      const hojeAuto = (A.socorroAuto || []).filter((l) => l.data <= A.hoje);
      const pids = new Set(hojeAuto.filter((l) => l.tipo === 'resgate').map((l) => l.porquinho_id));
      const devs = (A.socorroAuto || []).filter((l) => l.tipo === 'economia' && l.data > A.hoje && pids.has(l.porquinho_id));
      const devPorPq = {}; for (const d of devs) if (!devPorPq[d.porquinho_id]) devPorPq[d.porquinho_id] = d;
      await alterar((E) => {
        const out = [];
        for (const l of hojeAuto) { const x = { ...l, id: uid('L'), virtual: undefined, auto: undefined, pago: true, data: A.hoje, descricao: l.tipo === 'resgate' ? `Socorro · retirada de ${nomePq(l.porquinho_id)}` : `Socorro · devolução para ${nomePq(l.porquinho_id)}` }; delete x.virtual; delete x.auto; E.lancamentos.push(x); out.push(x); }
        for (const l of hojeAuto.filter((x) => x.tipo === 'resgate')) { const d = devPorPq[l.porquinho_id]; if (!d) continue; const x = { ...d, id: uid('L'), valor: l.valor, pago: false, descricao: `Socorro · devolução para ${nomePq(d.porquinho_id)}` }; delete x.virtual; delete x.auto; E.lancamentos.push(x); out.push(x); delete devPorPq[l.porquinho_id]; }
        return out;
      }, 'Socorro registrado');
      break;
    }
    case 'gastos-outras': A.ui.gastosOutras = !A.ui.gastosOutras; render(); break;
    case 'ver-gastos': A.ui.totMes = ds.ym; irPara('#totais'); break;
    case 'vista-soc': A.ui.verSocorro = !A.ui.verSocorro; recalcular(); render(); break;
    case 'vista-prev': A.ui.soReal = ds.v === '1'; try { localStorage.setItem('fin:soReal', A.ui.soReal ? '1' : ''); } catch { /* */ } recalcular(); render(); break;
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
    case 'guardar-respiro': guardarRespiro(); break;
    case 'socorro': programarSocorro(); break;
    case 'novo-pq': formPorquinho(); break;
    case 'nova-conta': formConta(); break;
    case 'novo-cartao': formCartao(); break;
    case 'nova-cat': { const v = await pedirTexto('nova categoria de gastos'); if (v && v.trim()) await alterar((E) => { E.config.categorias = { ...E.config.categorias, saida: [...new Set([...(E.config.categorias.saida || []), v.trim()])] }; return [E.config]; }, 'Categoria criada'); break; }
    case 'programar-salario': programarSalario(); break;
    case 'pagar-todos': { const ids = A.C.todos.filter((l) => l._atrasado && !l.virtual).map((l) => l.id);
      const q = await escolher(`marcar ${ids.length} como pagos`, [{ valor: 'data', rotulo: 'pagos na data prevista', dica: 'cada um no próprio dia' }, { valor: 'hoje', rotulo: 'pagos hoje', dica: ddmmaa(A.hoje) }], null);
      if (q) await alterar((E) => { const out = []; for (const l of E.lancamentos) if (ids.includes(l.id)) { l.pago = true; if (q === 'hoje') l.pago_em = A.hoje; out.push(l); } return out; }, 'Marcados como pagos'); break; }
    case 'mais-lanc': A.ui.filtro.limite = (A.ui.filtro.limite || 200) + 300; render(); break;
    case 'orc-copiar': case 'orc-media': {
      const ym = A.ui.orcMes; let base = {};
      if (ds.a === 'orc-copiar') for (const o of A.E.orcamento.filter((x) => x.mes === somaMes(ym, -1))) base[o.categoria] = o.valor;
      else { for (const i of [1, 2, 3]) for (const c of porCategoria(A.C, somaMes(ym, -i))) base[c.categoria] = (base[c.categoria] || 0) + c.valor / 3; for (const k of Object.keys(base)) base[k] = Math.ceil(base[k] / 10) * 10; }
      if (!Object.keys(base).length) { toast('Nada para copiar'); break; }
      await alterar((E) => { const out = []; for (const [cat, v] of Object.entries(base)) { let o = E.orcamento.find((x) => x.mes === ym && x.categoria === cat); if (!o) { o = { id: `O-${ym}-${norm(cat).replace(/ /g, '-')}`, mes: ym, categoria: cat }; E.orcamento.push(o); } o.valor = arred(v); out.push(o); } return out; }, 'Orçamento preenchido'); break; }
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
    case 'desfazer': await Historico.aplicar(false); break;
    case 'refazer': await Historico.aplicar(true); break;
    case 'ajuda-folha': { const el = b.closest('.veu'); if (el?._ajuda) toast(el._ajuda); break; }
    case 'apagar-tudo': if (await confirmar('Apagar todos os dados deste aparelho? O arquivo de sincronização não é apagado.', 'Apagar tudo')) { A.E = vazio(); await Banco.gravar('estado', A.E); await Arquivo.esquecer(); recalcular(); render(); boasVindas(); } break;
    default: break;
  }
});
let tBusca = null;
document.addEventListener('input', (e) => {
  const k = e.target.dataset?.filtro; if (!k || e.target.closest('.tela')) return;
  if (k === 'busca') { clearTimeout(tBusca); tBusca = setTimeout(() => { A.ui.filtro.busca = e.target.value; const pos = e.target.selectionStart; render(); const i = document.querySelector('[data-filtro=busca]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 250); }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset?.filtro && t.dataset.filtro !== 'busca') { A.ui.filtro[t.dataset.filtro] = t.value; A.ui.filtro._q = '__manual'; render(); return; }
  if (t.closest && t.closest('.chip.chk')) { t.closest('.chip.chk').classList.toggle('on', t.checked); return; }
  if (t.matches('input[type=file][data-a=juntar-arquivo]') && t.files[0]) { await juntarArquivo(t.files[0]); t.value = ''; fecharTudo(); return; }
  if (t.matches('input[type=file][data-a=importar-csv]') && t.files[0]) { await importarCsv(t.files[0], t.dataset.cartao ? { cartao: t.dataset.cartao, ref: t.dataset.ref } : null); t.value = ''; }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); const fd = new FormData(f);
  if (f.dataset.form === 'config') {
    const n = (k) => { const v = lerNumero(fd.get(k)); return Number.isNaN(v) ? 0 : v; };
    await alterar((E) => {
      Object.assign(E.config, { dia_adiantamento: Number(fd.get('dia_adiantamento')) || 15, dia_salario: Number(fd.get('dia_salario')) || 30, ajustar_dia_util: fd.get('ajustar_dia_util') === 'on',
        horizonte_meses: Math.max(3, Math.min(36, Number(fd.get('horizonte_meses')) || 12)),
        respiro: { ativo: fd.get('r_ativo') === 'on', minimo: n('r_minimo'), colchao: n('r_colchao'), meses: Math.max(1, Math.min(12, Number(fd.get('r_meses')) || 3)) },
        socorro: { ativo: fd.get('s_ativo') === 'on', folga: n('s_folga'), devolver: fd.get('s_devolver'), excluir: fd.getAll('s_excl'), auto: fd.get('s_auto') === 'on', dividir: fd.get('s_dividir') || 'proporcional' } });
      return [E.config];
    }, 'Configurações salvas', { semDesfazer: true });
    aplicarTema();
  }
  if (f.dataset.form === 'previsoes') {
    const fixo = {};
    for (const [k, v] of fd.entries()) if (k.startsWith('fx::')) { const n = lerNumero(v); if (n > 0) fixo[k.slice(4)] = arred(n); }
    await alterar((E) => { Object.assign(E.config, { previsao_diario: fd.get('previsao_diario') === 'on' ? 'media' : 'nenhuma', previsao_cartao: fd.get('previsao_cartao') === 'on',
      orcamento_na_projecao: fd.get('orcamento_na_projecao') === 'on', previsao_fixo: fixo, previsao_excluir: fd.getAll('excl') }); return [E.config]; }, 'Previsões salvas');
    return;
  }
  if (f.dataset.form === 'onedrive') {
    const id = String(fd.get('clientId') || '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(id)) { toast('O ID do aplicativo tem o formato 00000000-0000-0000-0000-000000000000'); return; }
    Nuvem.cfg = { ...(Nuvem.cfg || {}), clientId: id, caminho: String(fd.get('caminho') || 'financas-novo/financas.json').replace(/^\/+/, ''), autoridade: fd.get('autoridade') };
    await Nuvem.gravarCfg(); await guardarVersao('antes de conectar o OneDrive', true); await Nuvem.entrar(); return;
  }
  if (f.dataset.form === 'orcamento') {
    const ym = A.ui.orcMes;
    await alterar((E, t) => {
      const out = [];
      for (const [k, raw] of fd.entries()) {
        const cat = k.slice(3); const v = lerNumero(raw); const o = E.orcamento.find((x) => x.mes === ym && x.categoria === cat);
        if (!raw || Number.isNaN(v) || v <= 0) { if (o) excluirRegistro(E, 'orcamento', o.id, t); continue; }
        if (o) { if (o.valor !== arred(v)) { o.valor = arred(v); out.push(o); } } else { const x = { id: `O-${ym}-${norm(cat).replace(/ /g, '-')}`, mes: ym, categoria: cat, valor: arred(v) }; E.orcamento.push(x); out.push(x); }
      }
      return out;
    }, 'Orçamento salvo');
  }
});
let eraPc = null; window.addEventListener('resize', () => { const p = (pc() ? 1 : 0) + (window.innerWidth >= 1440 ? 1 : 0); if (eraPc !== null && p !== eraPc) render(); eraPc = p; });
window.addEventListener('hashchange', () => { A.navegou = true; fecharTudo(); render(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') return;
  if (hojeISO() !== A.hoje) { materializar(A.E, hojeISO()); recalcular(); render(); }
  if (Nuvem.ativo()) sincronizarNuvem(false);
  else if (Arquivo.handle && (await Arquivo.permissao(false)) === 'granted') sincronizar(false);
  else desenharSinc();
});
setInterval(() => { if (document.visibilityState === 'visible' && Nuvem.ativo()) sincronizarNuvem(false); }, 180000);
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
function abrirAtalho() {
  const m = /^#novo=(\w+)/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + '#saldos'); render();
  if (m[1] === 'simular') abrirSimular(); else if (TIPOS[m[1]]) abrirForm({ tipo: m[1] }); else abrirAdicionar();
}
document.addEventListener('keydown', (e) => { // Ctrl+Z desfaz; Ctrl+Y ou Ctrl+Shift+Z refaz (dentro de um campo de texto, vale para o texto)
  const k = e.key.toLowerCase(); if (!(e.ctrlKey || e.metaKey) || e.altKey || (k !== 'z' && k !== 'y') || pilha.length || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
  e.preventDefault(); if (!e.repeat) Historico.aplicar(k === 'y' || e.shiftKey);
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || pilha.length) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); abrirAdicionar(); }
  else if (e.key === '/') { e.preventDefault(); irPara('#lancamentos'); setTimeout(() => document.querySelector('[data-filtro=busca]')?.focus(), 80); }
  else if (e.key === 's' || e.key === 'S') { e.preventDefault(); abrirSimular(); }
  else if (e.key === 'h' || e.key === 'H') { A.ui.mes = ymDe(A.hoje); A.ui.rolarHoje = true; irPara('#saldos'); }
});

async function iniciar() {
  const salvo = await Banco.ler('estado');
  A.E = normalizar(salvo || vazio());
  A.ui.colTipo = (await Banco.ler('colTipo')) || 'diario';
  A.ui.contas = (await Banco.ler('contasSel')) || [];
  const us = await Banco.ler('ultimaSinc'); if (us) A.sinc.ultimo = new Date(us);
  try { A.ui.soReal = localStorage.getItem('fin:soReal') === '1'; } catch { /* */ }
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
  // em campos de texto e com texto selecionado o menu do navegador continua (copiar, colar…)
  if (t.closest('input, textarea, [contenteditable="true"]') || String(window.getSelection() || '').trim()) return;
  e.preventDefault();
  if (t.closest('.teclado, .leque, .lq-deck, .barra .mais')) return; // têm gesto próprio
  if (Date.now() - Gesto.menuEm < 800) return; // no celular o menu já abriu pelo toque longo
  if (Gesto.parar()) Gesto.menuEm = Date.now(); // toque longo do Android chegou antes do nosso: usa ele
  menuContexto(t, e.clientX, e.clientY);
});
function menuContexto(t, cx, cy) {
  const e = { clientX: cx, clientY: cy };
  const itens = []; // [rótulo, ícone, ação] ou null (separador)
  const lancEl = t.closest('[data-editar]');
  const diaEl = t.closest('[data-dia]');
  const cardEl = t.closest('.ccard');
  const contaEl = t.closest('[data-editar-conta]');
  const pqEl = t.closest('[data-pq]');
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
      if (real.tipo === 'cartao' && real.serie_id && (real._aConfirmar || real.confirmado)) itens.push([real.confirmado ? 'Voltar para previsto' : 'Confirmar: caiu na fatura', 'ok', () => confirmarNaFatura([real.id], !real.confirmado)]);
      if (real.tipo !== 'cartao' && real.pago !== undefined) itens.push([real.pago ? 'Marcar como não pago' : 'Marcar como pago', 'ok', () => alterar((E) => { const x = E.lancamentos.find((y) => y.id === real.id); x.pago = !x.pago; if (x.pago && x.data > A.hoje) x.pago_em = A.hoje; return [x]; }, real.pago ? 'Marcado como não pago' : 'Marcado como pago')]);
      itens.push([real.congelado ? 'Descongelar (voltar a contar)' : 'Congelar (não contar no saldo)', 'floco', () => alterar((E) => { const x = E.lancamentos.find((y) => y.id === real.id); if (x.congelado) delete x.congelado; else x.congelado = true; return [x]; }, real.congelado ? 'Descongelado: volta a contar no saldo' : 'Congelado: não conta no saldo')]);
      itens.push(null, ['Excluir', 'lixo', () => excluirLanc(real), 'perigo']);
    } else if (l) itens.push(['O que é isso?', 'ajuda', () => lancEl.click()]);
  } else if (cardEl) {
    const cid = cardEl.querySelector('[data-a=gasto-cartao]')?.dataset.id;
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
    const id = pqEl.dataset.pq;
    itens.push(['Guardar', 'mais', () => abrirForm({ tipo: 'economia', porquinho_id: id })], ['Resgatar', 'fluxo', () => abrirForm({ tipo: 'resgate', porquinho_id: id })], ['Rendimento (pelo saldo atual)', 'totais', () => rendimentoPeloSaldo(id)], ['Ajustar saldo', 'ok', () => abrirForm({ tipo: 'ajuste', porquinho_id: id, alvoPq: true })], null, ['Editar porquinho', 'lapis', () => formPorquinho(A.E.porquinhos.find((p) => p.id === id))]);
  }
  if (itens.length) itens.push(null);
  const volta = Historico.feitos.at(-1); const vai = Historico.desfeitos.at(-1); const curtoMsg = (m) => (m.length > 26 ? m.slice(0, 25) + '…' : m);
  if (volta) itens.push([`Desfazer: ${curtoMsg(volta.msg)}`, 'desfaz', () => Historico.aplicar(false), '', 'Ctrl+Z']); if (vai) itens.push([`Refazer: ${curtoMsg(vai.msg)}`, 'refaz', () => Historico.aplicar(true), '', 'Ctrl+Y']); if (volta || vai) itens.push(null);
  itens.push(['Novo lançamento', 'mais', () => abrirAdicionar(), '', 'N'], ['Posso comprar?', 'sacola', () => abrirSimular(), '', 'S'], ['Buscar lançamentos', 'busca', () => irPara('#lancamentos'), '', '/'], ['Ir para hoje', 'cal', () => { A.ui.mes = ymDe(A.hoje); irPara('#saldos'); }, '', 'H']);
  const ancora = { getBoundingClientRect: () => ({ left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY, width: 0, height: 0 }) };
  const el = abrirPop(ancora, `<div class="pop-lista menu-ctx" role="menu">${itens.map((x, i) => (x ? `<button type="button" role="menuitem" class="pop-op${x[3] ? ' ' + x[3] : ''}" data-i="${i}"><span class="mi">${ic(x[1])}${esc(x[0])}</span>${x[4] ? `<kbd>${x[4]}</kbd>` : ''}</button>` : '<hr>')).join('').replace(/^<hr>|<hr>$/g, '')}</div>`, 210);
  // abre no ponto do clique (e não alinhado à direita)
  const w = el.offsetWidth; const h = el.offsetHeight;
  Object.assign(el.style, { left: `${Math.min(e.clientX, window.innerWidth - w - 8)}px`, top: `${Math.min(e.clientY, window.innerHeight - h - 8)}px` });
  el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { fecharPop(); itens[+b.dataset.i][2](); }; });
}

// ------------------------------------------------------------------ gestos no celular
// lançamento: arrastar para a direita = pago / não pago; para a esquerda = excluir (com Desfazer).
// qualquer lugar: pressionar e segurar = menu de ações (o mesmo do botão direito do PC).
const Gesto = { menuEm: 0, parar: () => false };
(() => {
  let g = null;
  const LIMIAR = 0.33;
  Gesto.parar = () => { if (!g || g.modo) return false; clearTimeout(g.timer); g.modo = 'menu'; return true; };
  const realDe = (el) => { const id = el && el.dataset.editar; const l = id && A.E.lancamentos.find((x) => x.id === id); return l && !l.virtual ? l : null; };
  const acaoDir = (l) => (l.tipo === 'cartao' ? (l.serie_id && (l._aConfirmar || l.confirmado) ? (l.confirmado ? ['previsto', 'ampulheta'] : ['confirmar', 'ok']) : null) : l.pago !== undefined ? (l.pago ? ['não pago', 'relogio'] : ['pago', 'ok']) : null);
  const limpar = (el, animar) => { if (!el) return; el.classList.remove('arr', 'arr-d', 'arr-e', 'arr-pronto'); el.style.removeProperty('--dx'); el.style.removeProperty('--dxa'); if (animar) { el.classList.add('arr-volta'); setTimeout(() => el.classList.remove('arr-volta'), 220); } };
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { g = null; return; }
    const t = e.target; if (t.closest('input, textarea, select, [contenteditable="true"], .pop, .teclado, .leque, .barra .mais')) { g = null; return; }
    const p = e.touches[0]; const lin = t.closest('[data-editar]');
    g = { x: p.clientX, y: p.clientY, t, lin: realDe(lin) ? lin : null, l: realDe(lin), dx: 0, modo: null };
    g.timer = setTimeout(() => { if (!g || g.modo) return; g.modo = 'menu'; Gesto.menuEm = Date.now(); navigator.vibrate?.(12); menuContexto(g.t, g.x, g.y); }, 480);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!g) return; const p = e.touches[0]; const dx = p.clientX - g.x; const dy = p.clientY - g.y;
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
    g.lin.dataset.arrRot = g.dx > 0 ? (ad ? ad[0] : '') : 'excluir';
  }, { passive: false });
  const fim = () => {
    if (!g) return; clearTimeout(g.timer);
    const { lin, l, dx, modo } = g; g = null;
    if (modo !== 'arrastar' || !lin) return;
    const pronto = Math.abs(dx) > lin.offsetWidth * LIMIAR;
    const engole = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    lin.addEventListener('click', engole, { capture: true, once: true }); setTimeout(() => lin.removeEventListener('click', engole, { capture: true }), 400); // não abre o lançamento ao soltar
    limpar(lin, true);
    if (!pronto) return;
    if (dx < 0) excluirLanc(l, true);
    else if (l.tipo === 'cartao' && acaoDir(l)) confirmarNaFatura([l.id], !l.confirmado);
    else if (acaoDir(l)) alterar((E) => { const x = E.lancamentos.find((y) => y.id === l.id); x.pago = !x.pago; if (x.pago && x.data > A.hoje) x.pago_em = A.hoje; return [x]; }, l.pago ? 'Marcado como não pago' : 'Marcado como pago');
  };
  document.addEventListener('touchend', fim, { passive: true });
  document.addEventListener('touchcancel', () => { if (g) { clearTimeout(g.timer); limpar(g.lin, true); g = null; } }, { passive: true });
  // depois do toque longo, o "click" ao soltar não pode abrir o item que estava embaixo
  document.addEventListener('click', (e) => { if (Date.now() - Gesto.menuEm < 700 && !e.target.closest('.pop')) { e.stopPropagation(); e.preventDefault(); } }, true);
})();
