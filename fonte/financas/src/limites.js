// =====================================================================================
//  Limites do mês seguinte, propostos no fechamento (proporLimites, no core.js). Nada vale antes de confirmar: um passo só, que também fecha o mês aqui.
//  O Notas abre esta janela pelo passo Dinheiro do fechamento dele: sessionStorage hub:limites = mês que se fecha, hub:fecho = endereço para voltar.
//  E.config.limites_vistos: { 'aaaa-mm': dia em que os limites daquele mês foram confirmados }
// =====================================================================================
const limitesProntos = (mes) => !!(A.E.config.limites_vistos || {})[mes] || A.E.orcamento.some((o) => o.mes === mes && Number(o.valor) > 0);
const doFecho = (tirar) => { try { const u = sessionStorage.getItem('hub:fecho'); if (tirar) sessionStorage.removeItem('hub:fecho'); return u; } catch { return null; } };
/** Chegou do Notas para definir os limites. */
function limitesPedidos() { let m = null; try { m = sessionStorage.getItem('hub:limites'); sessionStorage.removeItem('hub:limites'); } catch { /* */ } if (!m || !/^\d{4}-\d{2}$/.test(m)) return false; A.ui.fecMes = m; render(); reverLimites(m); return true; }
function reverLimites(ym) {
  const nx = somaMes(ym, 1); const mes = mesNome(nx); const NOVOS = 5; let nv = 0; const L = proporLimites(A.C, ym).map((x) => ({ ...x, prop: x.v, on: x.k !== 'novo' || nv++ < NOVOS }));
  const porque = (x) => {
    if (x.ja) return `já tem ${brl(x.ja)} lançados em ${mes}`; const de = `em ${mesNome(ym)}`;
    return { tem: 'limite que você já definiu', sobe: `passou de ${brl(x.antes)} em 2 meses seguidos`, baixa: `era ${brl(x.antes)} e tem sobrado`, novo: `costuma dar ${brl(x.med)}`, mantem: x.g > x.antes + 0.004 ? `passou ${brl(x.g - x.antes)} ${de}${x.dois ? '' : ', só nesse mês'}` : `ficou dentro ${de}: ${brl(x.g)}` }[x.k];
  };
  const vis = { soReal: false, semGuardar: A.ui.aGuardar === false }; const fim = fimDoMes(nx);
  const conta = (orc) => { const C = calcular(comVisao({ ...A.E, orcamento: orc }, vis), A.hoje); const ds = saldoDiario(C, A.hoje, fim); return { fim: ds.at(-1)?.saldo || 0, ruim: ds.find((d) => d.saldo < -limiteContas(A.E) - 0.004) }; };
  const orcCom = () => [...A.E.orcamento.filter((o) => o.mes !== nx), ...L.filter((x) => x.on).map((x) => ({ id: `SIM-${norm(x.c)}`, mes: nx, categoria: x.c, valor: x.v }))];
  const linha = (x, i) => { const vi = visualCat(x.c); const nome = `<span class="cat-ic" style="--c:${vi.cor}">${ic(vi.ic)}</span><span class="tx"><b>${esc(x.c)}</b><small>${porque(x)}</small></span>`; if (!x.on) return `<div class="item pl-i or-i"><span class="or-a">${nome}</span><button type="button" class="btn mini" data-li="inclui" data-i="${i}">incluir</button></div>`;
    const troca = x.alt && x.k === 'sobe' ? `<button type="button" class="link-p li-alt" data-li="alt" data-i="${i}">${x.v === x.alt ? `Usar ${brl(x.prop)}, o que você tem gastado` : `Manter ${brl(x.alt)} e cortar`}</button>` : '';
    return `<div class="item pl-i or-i on"><span class="or-a">${nome}</span><span class="pl-p"><button type="button" data-li="menos" data-i="${i}" aria-label="Diminuir o limite de ${esc(x.c)}">−</button><button type="button" class="or-v" data-li="valor" data-i="${i}" aria-label="Digitar ou tirar o limite de ${esc(x.c)}">${brl(x.v)}</button><button type="button" data-li="mais" data-i="${i}" aria-label="Aumentar o limite de ${esc(x.c)}">+</button></span>${troca}</div>`; };
  const html = () => {
    if (!L.length) return `<p class="txt li-t">Ainda não há gastos suficientes para propor limites. Dá para definir à mão em Orçamento.</p><div class="pl-pe"><button type="button" class="btn pri largo" data-li="orc">Abrir o Orçamento</button></div>`;
    const on = L.filter((x) => x.on); const tot = arred(on.reduce((a, x) => a + x.v, 0)); const r = conta(orcCom()); const livra = arred(on.filter((x) => x.antes > x.v).reduce((a, x) => a + x.antes - x.v, 0)); const volta = !!doFecho();
    const grupo = (t, f) => { const xs = L.map((x, i) => [x, i]).filter(([x]) => f(x)); return xs.length ? `<div class="sec">${t}</div><div class="lista">${xs.map(([x, i]) => linha(x, i)).join('')}</div>` : ''; };
    return `<section class="pl-topo ${r.ruim ? 'mal' : 'neutro'} li-topo"><small>${mes} deve terminar com</small><strong>${brl(r.fim)}</strong><span>${on.length ? `Se você gastar os limites inteiros, que somam ${brl(tot)}` : 'Sem limites, pela média dos seus gastos'}</span>${r.ruim ? `<span>Mesmo assim, falta dinheiro em ${ddmm(r.ruim.data)}.</span>` : livra > 0 ? `<span>Os que baixaram liberam ${brl(livra)} em relação a ${mesNome(ym)}.</span>` : ''}</section>
      ${grupo('Limites propostos', (x) => x.on)}${grupo('Sem limite', (x) => !x.on)}<div class="pl-pe li-pe">${r.ruim ? '<button type="button" class="btn pri largo" data-li="plano">Confirmar e ver o plano</button>' : ''}<button type="button" class="btn${r.ruim ? '' : ' pri'} largo" data-li="ok">${volta ? 'Confirmar e voltar ao fechamento' : `Confirmar os limites de ${mes}`}</button></div>`;
  };
  const el = abrirViva(html, { titulo: `limites de ${mes}`, ajuda: '<p class="txt">São sugestões, pelo que aconteceu nos últimos meses. Nada vale antes de você confirmar.</p><p class="txt">Use − e + para ajustar, ou toque no valor para digitar ou tirar o limite.</p><p class="txt">O saldo é uma previsão: conta que cada limite será gasto inteiro.</p>' });
  const pinta = () => { if (el.isConnected) atualizarVivas(); };
  const gravar = () => alterar((E, t) => {
    const out = [E.config]; const tirar = L.filter((x) => !x.on).map((x) => x.c); for (const o of E.orcamento.filter((o) => o.mes === nx && tirar.includes(o.categoria))) excluirRegistro(E, 'orcamento', o.id, t);
    for (const x of L.filter((y) => y.on)) { let o = E.orcamento.find((y) => y.mes === nx && y.categoria === x.c); if (o) { if (Number(o.valor) === x.v) continue; o.valor = x.v; } else { o = { id: `O-${nx}-${norm(x.c).replace(/ /g, '-')}`, mes: nx, categoria: x.c, valor: x.v }; delete E.excluidos[o.id]; E.orcamento.push(o); } out.push(o); }
    E.config.limites_vistos = { ...(E.config.limites_vistos || {}), [nx]: A.hoje }; if (ym < ymDe(A.hoje) && !(E.config.fechados || {})[ym]) E.config.fechados = { ...(E.config.fechados || {}), [ym]: A.hoje }; return out;
  }, `Limites de ${mes} definidos`);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-li]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.li; const x = L[+b.dataset.i];
    if (k === 'ok' || k === 'plano') { if (b.disabled) return; b.disabled = true; const volta = doFecho(k === 'ok'); await gravar(); fecharCamada(); if (k === 'plano') irPara('#plano'); else if (volta) setTimeout(() => window.irModulo(volta), 60); return; }
    if (k === 'orc') { A.ui.orcMes = nx; fecharCamada(); irPara('#orcamento'); return; }
    if (k === 'inclui') x.on = true; else if (k === 'alt') x.v = x.v === x.alt ? x.prop : x.alt;
    else if (k === 'valor') { formSimples(`limite de ${mes}`, [{ k: 'valor', r: `Quanto quer gastar no máximo em ${esc(x.c)} (R$)`, tipo: 'num', obrig: true }], { valor: x.v }, { extra: x.med ? `<p class="mut">Costuma dar ${brl(x.med)} por mês.</p>` : '', aoSalvar: async (d) => { if (!(d.valor > 0)) return 'Informe um valor maior que zero'; x.v = arred(d.valor); setTimeout(pinta, 0); }, aoExcluir: async () => { x.on = false; setTimeout(pinta, 0); return true; } }); return; }
    else { const p = passoLim(x.v); x.v = Math.max(10, k === 'mais' ? Math.floor(x.v / p + 1.0001) * p : Math.ceil(x.v / p - 1.0001) * p); } pinta();
  });
  return el;
}
/** Em Saldos: o mês foi fechado, mas os limites do mês novo ainda não. */
function avisoLimites() { const h = ymDe(A.hoje); const ant = somaMes(h, -1); if (+A.hoje.slice(8) > Ajustes.prazo('fecha') || !(A.E.config.fechados || {})[ant] || limitesProntos(h)) return ''; return `<button class="aviso" data-fe="limites" data-v="${ant}"><span class="ico">${ic('cal')}</span><span><b>Limites de ${mesNome(h)}</b><br>Falta definir. Já estão propostos, é só conferir.</span></button>`; }
