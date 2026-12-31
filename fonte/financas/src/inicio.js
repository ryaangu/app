// =====================================================================================
//  Início (Saldos): saldo em destaque, atalhos, próximos dias, lista de dias curta no celular
//  Também aqui: a linha "visão / ocultar valores / sincronização" das telas de números e os lançamentos frequentes.
// =====================================================================================
Object.assign(IC, { olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', olhoN: '<path d="M4 4l16 16M9.8 6A9.6 9.6 0 0 1 12 5.7C18 5.7 21.5 12 21.5 12a17 17 0 0 1-3 3.7M6.3 7.7A17 17 0 0 0 2.5 12S6 18.3 12 18.3a9.7 9.7 0 0 0 4-.9M10 10a2.8 2.8 0 0 0 4 4"/>', ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' });

// ------------------------------------------------------------------ visão, ocultar valores e sincronização numa linha só
const COM_VISAO = ['saldos', 'horizonte', 'totais', 'economias', 'cartoes', 'dfc'];
const COM_GUARDAR = ['saldos', 'horizonte', 'economias']; // telas em que os valores a guardar mudam algum número
const botaoOlho = () => `<button class="ib vs-olho" data-a="ocultar" aria-pressed="${Oculto.on}" aria-label="${Oculto.on ? 'Mostrar valores' : 'Ocultar valores'}">${ic(Oculto.on ? 'olhoN' : 'olho')}</button>`;
function linhaVisao(r) {
  const conta = ['saldos', 'horizonte'].includes(r) && contasSel();
  const rot = [A.ui.soReal ? 'só o lançado' : 'com previsões', ...(COM_GUARDAR.includes(r) && A.ui.aGuardar && temAGuardar(A.E, A.hoje) ? ['a guardar'] : []), ...(A.ui.verSocorro && A.socorroAuto.length ? ['com o socorro'] : []), ...(conta ? [conta.length === 1 ? nomeConta(conta[0]) : `${conta.length} contas`] : [])];
  return `<div class="visao"><button class="vs-bt${A.ui.soReal || rot.filter((x) => x !== 'a guardar').length > 1 ? ' on' : ''}" data-a="visao" aria-haspopup="dialog">${ic('ajustes')}<span>${esc(rot.join(' · '))}</span>${ic('baixo', 'mini')}</button><span class="esp"></span>${botaoOlho()}<button class="ib vs-sinc" data-a="sinc-estado" aria-label="Sincronização"><i class="pt"></i></button></div>`;
}
function abrirVisao(b) {
  const r = rota(); const op = (k, v, on, t, extra = '') => `<button type="button" class="pop-op${on ? ' on' : ''}" data-k="${k}" data-v="${esc(v)}"><span>${t}${extra}</span>${on ? ic('ok') : ''}</button>`;
  const contas = A.E.contas.filter((c) => c.ativo !== false); const sel = contasSel();
  const el = abrirPop(b, `<div class="pop-lista"><small class="pop-t">mostrar</small>${op('prev', '', !A.ui.soReal, 'com previsões', '<em class="vs-leg">previsto</em>')}${op('prev', '1', A.ui.soReal, 'só o lançado')}${COM_GUARDAR.includes(r) && temAGuardar(A.E, A.hoje) ? `<hr>${op('ag', '', A.ui.aGuardar, 'com valores a guardar')}` : ''}${A.socorroAuto.length ? `<hr>${op('soc', '', A.ui.verSocorro, 'com o socorro')}` : ''}${['saldos', 'horizonte'].includes(r) && contas.length > 1 ? `<hr><small class="pop-t">contas</small>${op('conta', '*', !sel, 'todas as contas')}${contas.map((c) => op('conta', c.id, sel?.length === 1 && sel[0] === c.id, esc(c.nome))).join('')}` : ''}</div>`, 230);
  el.classList.add('lc-pop');
  el.addEventListener('click', (e) => {
    const x = e.target.closest('[data-k]'); if (!x) return; const { k, v } = x.dataset; fecharPop();
    if (k === 'prev') { A.ui.soReal = v === '1'; try { localStorage.setItem('fin:soReal', v); } catch { /* */ } } else if (k === 'ag') { A.ui.aGuardar = !A.ui.aGuardar; try { localStorage.setItem('fin:aGuardar', A.ui.aGuardar ? '1' : '0'); } catch { /* */ } } else if (k === 'soc') A.ui.verSocorro = !A.ui.verSocorro; else { A.ui.contas = v === '*' ? [] : [v]; Banco.gravar('contasSel', A.ui.contas); }
    recalcular(); render();
  });
}
function alternarOculto() { Oculto.on = !Oculto.on; try { localStorage.setItem('fin:oculto', Oculto.on ? '1' : ''); } catch { /* */ } render(); if (rota() === 'lancamentos') atualizarLanc(); }

// ------------------------------------------------------------------ próximos dias
const FEITO = { entrada: 'recebi', rendimento: 'recebi', economia: 'guardei', resgate: 'resgatei', transferencia: 'transferi', fatura: 'pagar' };
function proximos(sel, dias = 7) {
  const ate = addDias(A.hoje, dias);
  return A.C.todos.filter((l) => !l._pago && l.tipo !== 'cartao' && l.tipo !== 'ajuste' && !l.prevista && !l.auto && l.data <= ate && daConta(l, sel) && (Number(l.valor) || 0) > 0.004)
    .sort((a, b) => a.data.localeCompare(b.data) || (TIPOS[b.tipo].sinal - TIPOS[a.tipo].sinal) || b.valor - a.valor);
}
function linhaProximo(l) {
    const d = diasAte(l.data); const fat = l.virtual && l.tipo === 'fatura'; const quando = d < 0 ? `<em class="neg">há ${-d} dia${d < -1 ? 's' : ''}</em>` : d === 0 ? '<em>hoje</em>' : d === 1 ? 'amanhã' : `em ${d} dias`; const chave = fat ? `${esc(l.cartao_id)}|${l.fatura}` : '';
    const nome = fat ? `Fatura ${nomeCurtoCartao(l.cartao_id)}` : l.descricao || TIPOS[l.tipo].nome; const rot = FEITO[l.tipo] || 'paguei';
    return `<button class="item px-i" ${fat ? `data-ver-fatura="${chave}"` : `data-editar="${esc(l.id)}"`}><span class="fq-dia"><b>${+l.data.slice(8)}</b><small>${MESES[+l.data.slice(5, 7) - 1]}</small></span><span class="tx"><b>${esc(nome)}</b><small><strong class="${TIPOS[l.tipo].sinal > 0 ? 'pos' : ''}">${brl(l.valor)}</strong> · ${quando}${l._deles ? ` · ${esc(nomePagador(l))}` : ''}${['economia', 'resgate'].includes(l.tipo) && textoVolta(l) ? ` · ${textoVolta(l)}` : ''}</small></span><span class="btn mini px-ok" role="button" tabindex="0" ${fat ? `data-pagar-fatura="${chave}"` : `data-a="px-ok" data-id="${esc(l.id)}"`} aria-label="${rot}: ${esc(nome)}">${fat ? '' : ic('ok')}${rot}</span></button>`;
}
function blocoProximos(sel) {
  const L = proximos(sel); const soma = (s) => arred(L.filter((l) => !l._deles && TIPOS[l.tipo].sinal === s && !(A.ui.aGuardar === false && ehAGuardar(A.E, l))).reduce((a, l) => a + (Number(l.valor) || 0), 0)); const sai = soma(-1); const entra = soma(1);
  if (!L.length) return `<div class="sec">Próximos 7 dias</div><div class="px-vazio">${ic('ok')} Nada para pagar ou receber.</div>`;
  const lim = A.ui.pxTudo ? L.length : colunas() > 1 ? 5 : 3; const vis = L.slice(0, L.length === lim + 1 ? lim + 1 : lim);
  return `<div class="sec px-sec"><span>próximos 7 dias</span><span>${[sai ? `saem ${brl(sai)}` : '', entra ? `entram ${brl(entra)}` : ''].filter(Boolean).join(' · ')}</span></div><div class="lista px">${vis.map(linhaProximo).join('')}
    ${L.length > vis.length ? `<button class="item lc-mais" data-a="px-tudo">ver mais ${L.length - vis.length}</button>` : ''}</div>`;
}
const marcarFeito = (id) => { const l = A.E.lancamentos.find((x) => x.id === id); if (!l) return null; return alterar((E) => { const x = E.lancamentos.find((y) => y.id === id); x.pago = true; if (x.data > A.hoje) x.pago_em = A.hoje; return [x]; }, `${l.descricao || TIPOS[l.tipo].nome}: ${{ entrada: 'recebido', economia: 'guardado', resgate: 'resgatado', transferencia: 'transferido', rendimento: 'recebido' }[l.tipo] || 'pago'}`); };

// ------------------------------------------------------------------ destaque e atalhos
function blocoInicio(ym, dias, sel) {
  const C = A.C; const hoje = A.hoje; const real = C.contas.filter((c) => !sel || sel.includes(c.id)).reduce((a, c) => a + C.saldoConta(c.id, hoje, true), 0); const comPend = saldoDiario(C, hoje, hoje, sel)[0]?.saldo ?? 0;
  const uso = usoLimite(C, hoje, true, sel); const fim = dias[dias.length - 1]; const futuros = dias.filter((d) => d.data >= hoje); const menor = (futuros.length ? futuros : dias).reduce((m, d) => (!m || d.saldo < m.saldo ? d : m), null);
  const lv = livrePorDia(C, sel); const dd = diarioEmDia(A.E, hoje); const cor = (v) => (v < -0.004 ? 'neg' : '');
  const nota = uso.uso > 0.004 ? `usando ${brl(uso.uso)} do limite, restam ${brl(uso.resta)}` : Math.abs(comPend - real) > 0.01 ? `${brl(comPend)} contando o que está pendente` : 'nada pendente até hoje';
  const colch = arred(C.contas.filter((c) => !sel || sel.includes(c.id)).reduce((a, c) => a + C.guardadoConta(c.id), 0));
  const at = (a, i, r, cls = '') => `<button class="${cls}" ${a}><span>${ic(i)}</span><small>${r}</small></button>`;
  return `<section class="ini"><small class="ini-t">saldo hoje${dd.feitoHoje ? `<em>${ic('chama')}${dd.seq > 1 ? `${dd.seq} dias seguidos` : 'diário em dia'}</em>` : ''}</small><strong class="${cor(real)}">${brl(real)}${botaoCopiar('o saldo')}</strong><span class="ini-n">${nota}${colch > 0.004 ? `<br>${sobrio() ? 'Fora' : 'fora'} daqui: ${brl(colch)} de colchão` : ''}</span>
      <div class="ini-2"><button data-dia="${fim.data}"><small>fim de ${MESES_LONGOS[+ym.slice(5) - 1]}</small><b class="${cor(fim.saldo)}">${brl(fim.saldo)}</b><span data-dica="em ${ddmm(menor.data)}">menor: ${brl(menor.saldo)}</span></button>
        <button data-a="explicar" data-k="livre"><small>livre por dia</small><b class="${lv.valor <= 0 ? 'neg' : ''}">${brl(lv.valor)}</b><span>${lv.gastoHoje ? `hoje já gastou ${brl(lv.gastoHoje)}` : lv.valor > 0 ? 'até o fim do mês' : `aperto em ${ddmm(lv.menor.data)}`}</span></button></div></section>
    ${sobrio() ? `<div class="ini-at dois">${at('data-a="simular"', 'sacola', 'posso comprar?')}${dd.feitoHoje ? '' : at('data-a="nao-gastei"', 'ok', 'não gastei')}</div>` : `<div class="ini-at">${at('data-a="lancar-diario"', 'cesta', 'diário')}${at('data-a="simular"', 'sacola', 'posso comprar?')}${at('data-ir="#lancamentos"', 'lista', 'lançamentos')}${dd.feitoHoje ? at('data-ir="#cartoes"', 'cartao', 'cartões') : at('data-a="nao-gastei"', 'ok', 'não gastei')}</div>`}`;
}
/** No toque, o mês atual começa em ontem: mais 7 dias no celular, 13 no tablet. */
function recorteDias(dias, ym) {
  if (pc() || ym !== ymDe(A.hoje) || A.ui.mesTodo === ym) return [0, dias.length]; const i = dias.findIndex((d) => d.data === A.hoje); const de = Math.max(0, i - 1); const ate = Math.min(dias.length, i + (colunas() > 1 ? 14 : 8));
  return dias.length - (ate - de) <= 2 ? [0, dias.length] : [de, ate];
}

// ------------------------------------------------------------------ lançamentos frequentes (no "+")
/** Primeiro os fixos, na ordem que o dono deu; depois, os mais usados. todos: inclui os escondidos (oculto). */
function frequentes(n = 4, { todos = false } = {}) {
  const cfg = A.E.config.frequentes || {}; const apelido = new Map(Object.entries(cfg).filter(([, x]) => x.n).map(([k, x]) => [norm(x.n), k])); const de = addDias(A.hoje, -90); const deFixo = addDias(A.hoje, -365); const ds = diaSemana(A.hoje); const m = new Map();
  for (const l of A.E.lancamentos) {
    if (!['diario', 'saida', 'cartao'].includes(l.tipo) || l.serie_id || l.grupo || l.parcela || l.cancelado || l.congelado || l.data > A.hoje || l.data < deFixo) continue;
    let k = norm(l.descricao || ''); if (!k || Object.values(TIPOS).some((t) => norm(t.nome) === k)) continue; k = apelido.get(k) || k; if ((cfg[k]?.o && !todos) || (l.data < de && !cfg[k]?.f && !cfg[k]?.o)) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(l);
  }
  return [...m].filter(([k, ls]) => ls.length > 1 || cfg[k]?.f || cfg[k]?.o).map(([k, ls]) => {
    ls.sort((a, b) => b.data.localeCompare(a.data)); const usos = new Map(); for (const l of ls) { const c = `${l.tipo}|${l.cartao_id || ''}|${l.conta_id || ''}`; usos.set(c, (usos.get(c) || 0) + 1); }
    const [tipo, cartao, conta] = [...usos].sort((a, b) => b[1] - a[1])[0][0].split('|'); const u = ls[0]; const v3 = ls.slice(0, 3).map((l) => Number(l.valor)); const fixo = v3.length === 3 && v3.every((v) => v === v3[0]); const nome = cfg[k]?.n || u.descricao;
    // cada compra vale 1; dos últimos 30 dias, o dobro; no mesmo dia da semana de hoje, mais ainda
    return { k, fixo: !!cfg[k]?.f, oculto: !!cfg[k]?.o, original: u.descricao, peso: ls.reduce((a, l) => a + (diasAte(l.data) > -30 ? 2 : 1) * (diaSemana(l.data) === ds ? 2.5 : 1), 0) + (cfg[k]?.f ? 1e9 - cfg[k].f * 1e6 : 0), nome, categoria: u.categoria, preset: { tipo, descricao: nome, categoria: u.categoria || null, ...(tipo === 'cartao' ? { cartao_id: cartao } : { conta_id: conta || A.C.principal }), ...(fixo ? { valor: v3[0] } : {}) } };
  }).filter((x) => x.preset.tipo !== 'cartao' || cartoesAtivos().some((c) => c.id === x.preset.cartao_id)).sort((a, b) => b.peso - a.peso).slice(0, n);
}
