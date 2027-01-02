// =====================================================================================
//  Notas: a ordem das dependências nas datas. Nada muda sozinho: o app mostra, propõe e o dono confirma, num passo só de desfazer
//  foraDeOrdem: cartão com data que espera outro sem data ou marcado para depois · cadeia: quem atrasa junto quando um cartão é adiado
//  comecar: os que destravam mais · caminhoDe: tudo o que leva a uma meta (b:<bloco>), cartão ou quadro
//  item.ordOk = assinatura das datas que o dono mandou deixar assim; mudou alguma, o aviso volta
// =====================================================================================
const diasEntre = (a, b) => Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 864e5); const maisTarde = (a, b) => (a > b ? a : b);
const assOrdem = (E, t) => `${t.d}|${depsDe(E, t).map((p) => `${p.id}:${p.ok ? 'ok' : p.d || ''}`).sort().join()}`;
function foraDeOrdem(E, h = hojeISO()) {
  return E.itens.filter((t) => !t.ok && t.d && t.dep?.length).map((t) => { const ps = travas(E, t); const sem = t.d < h ? [] : ps.filter((p) => !p.d); const dep = ps.filter((p) => p.d && p.d > t.d); return (sem.length || dep.length) && t.ordOk !== assOrdem(E, t) ? { t, sem, dep } : null; }).filter(Boolean).sort((a, b) => (a.t.d < b.t.d ? -1 : 1));
}
/** Datas que põem tudo em ordem: [{id, de, para, porque}]. Quem espera um mais tarde vai para o dia seguinte; quem não tem data é repartido até o dia de quem espera por ele. */
function sugerirDatas(E, h = hojeISO()) {
  const D = new Map(E.itens.map((t) => [t.id, t.d || null])); const ab = E.itens.filter((t) => !t.ok && t.dep?.length && t.ordOk !== assOrdem(E, t)); const M = new Map(); const nome = (t) => `"${t.nome}"`; const poe = (id, d, pq) => { D.set(id, d); M.set(id, { para: d, porque: pq }); };
  const empurra = () => { for (let i = 0, m = true; m && i < 60; i++) { m = false; for (const t of ab) { const d = D.get(t.id); if (!d) continue; for (const p of travas(E, t)) { const e = D.get(p.id); if (e && e > D.get(t.id)) { poe(t.id, addDias(e, 1), `depois de ${nome(p)}`); m = true; } } } } };
  // quantos cartões sem data vêm um atrás do outro até este: o tempo é repartido pela fila inteira, não metade para cada um
  const fila = (p, v = new Set()) => (v.has(p.id) ? 0 : 1 + Math.max(0, ...travas(E, p).filter((x) => !D.get(x.id)).map((x) => fila(x, new Set([...v, p.id])))));
  empurra();
  for (let i = 0; i < 200; i++) {
    const t = ab.filter((x) => D.get(x.id) >= h && travas(E, x).some((p) => !D.get(p.id))).sort((a, b) => (D.get(a.id) < D.get(b.id) ? -1 : 1))[0]; if (!t) break; const xs = travas(E, t).filter((p) => !D.get(p.id)).sort(porOrd); const fim = D.get(t.id);
    xs.forEach((p, k) => { const base = travas(E, p).reduce((a, x) => maisTarde(a, D.get(x.id) || ''), h); const de = base > fim ? fim : base; const n = fila(p); poe(p.id, addDias(de, Math.round(diasEntre(de, fim) * (n > 1 ? n / (n + 1) : (k + 1) / (xs.length + 1)))), `antes de ${nome(t)}`); });
  }
  empurra(); return [...M].map(([id, x]) => ({ id, de: E.itens.find((t) => t.id === id).d || null, ...x })).filter((x) => x.de !== x.para).sort((a, b) => (a.para < b.para ? -1 : 1));
}
/** mov: Map(id → {de, para}) do que foi adiado. Devolve quem ficaria antes de quem espera, com a data empurrada pelos mesmos dias. Quem tem folga não se mexe. */
function cadeia(E, mov) {
  const M = new Map(mov); const out = new Map(); let fila = [...mov.keys()]; for (let i = 0; fila.length && i < 300; i++) { const id = fila.shift(); const m = M.get(id); for (const t of liberaDe(E, id)) { const era = M.get(t.id); const d = era?.para || t.d; if (t.ok || !d || d >= m.para || mov.has(t.id)) continue; const para = maisTarde(addDias(t.d, m.de ? Math.max(0, diasEntre(m.de, m.para)) : 0), m.para); const x = { de: t.d, para }; M.set(t.id, x); out.set(t.id, { id: t.id, ...x, porque: `espera "${E.itens.find((y) => y.id === id)?.nome || ''}"` }); fila.push(t.id); } }
  return [...out.values()].sort((a, b) => (a.para < b.para ? -1 : 1));
}
/** O que foi adiado nesta mudança: dif de alterar. */
const adiados = (E, dif) => { const m = new Map(); for (const [c, id, j] of dif) { if (c !== 'itens' || !j) continue; const de = JSON.parse(j).d || null; const t = E.itens.find((x) => x.id === id); if (t && !t.ok && t.d && t.d > (de || '')) m.set(id, { de, para: t.d }); } return m; };
const txtAtrasa = (xs) => `Atrasa ${plural(xs.length, 'cartão', 'cartões')} que ${xs.length === 1 ? 'espera' : 'esperam'} por ele`; const verAtraso = (xs) => Object.assign(() => verCadeia(xs), { rot: 'Ver' });
const verCadeia = (xs) => janelaDatas('Adiar junto', 'Estes cartões ficaram marcados para antes do que eles esperam. A proposta empurra cada um pelos mesmos dias.', xs, { bt: 'Adiar' });
function verOrdem() {
  const xs = sugerirDatas(A.E); const fs = foraDeOrdem(A.E); if (!fs.length) { toast('Todas as datas estão em ordem'); return; }
  janelaDatas('Datas fora de ordem', fs.slice(0, 4).map(({ t, sem, dep }) => `<b>${esc(t.nome)}</b> (${ddmm(t.d)}) espera ${[sem.length && plural(sem.length, 'cartão sem data', 'cartões sem data'), dep.length && plural(dep.length, 'cartão marcado para depois', 'cartões marcados para depois')].filter(Boolean).join(' e ')}.`).join('<br>') + (fs.length > 4 ? `<br>E mais ${fs.length - 4}.` : ''), xs, { bt: 'Aplicar', deixar: () => alterar((E) => { for (const { t } of fs) { const x = E.itens.find((y) => y.id === t.id); x.ordOk = assOrdem(E, x); } }, 'Tudo bem, as datas ficam assim') });
}
/** Uma janela para conferir datas propostas: desmarcar, trocar o dia e aplicar. */
function janelaDatas(titulo, intro, xs0, { bt, deixar }) {
  const xs = xs0.map((x) => ({ ...x, on: true })); const dia = (d) => `${SEMANA[diaSemana(d)]}, ${ddmm(d)}${d.slice(0, 4) === hojeISO().slice(0, 4) ? '' : `/${d.slice(2, 4)}`}`; const el = abrirCamada('', { titulo }); const c = el.querySelector('.fcorpo');
  const pinta = () => { const n = xs.filter((x) => x.on).length; c.innerHTML = `<p class="txt od-i">${intro}</p><div class="lista od-l">${xs.map((x, i) => `<div class="item"><button type="button" class="cx${x.on ? ' on' : ''}" data-o="liga" data-i="${i}" role="checkbox" aria-checked="${x.on}" aria-label="Mudar a data de ${esc(A.E.itens.find((t) => t.id === x.id)?.nome || '')}"><i>${ic('ok')}</i></button><span class="tx"><b>${esc(A.E.itens.find((t) => t.id === x.id)?.nome || '')}</b><small>${x.de ? `era ${dia(x.de)}` : 'sem data'} · ${esc(x.porque)}</small></span><button type="button" class="chip" data-o="dia" data-i="${i}" aria-label="Trocar o dia">${dia(x.para)}</button></div>`).join('')}</div><div class="pe"><button type="button" class="btn pri largo" data-o="ok"${n ? '' : ' disabled'}>${bt} ${plural(n, 'data', 'datas')}</button>${deixar ? '<button type="button" class="link" data-o="deixar">Deixar como está</button>' : ''}</div>`; }; pinta();
  c.addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (!b) return; const x = xs[+b.dataset.i]; const o = b.dataset.o; if (o === 'liga') { x.on = !x.on; pinta(); } else if (o === 'dia') abrirCalendario(b, x.para, (d) => { x.para = d; x.on = true; pinta(); }); else { fecharCamada(); if (o === 'deixar') deixar(); else { const vai = xs.filter((y) => y.on); alterar((E) => { for (const y of vai) { const t = E.itens.find((z) => z.id === y.id); if (t) t.d = y.para; } }, `${plural(vai.length, 'data acertada', 'datas acertadas')}`); } } });
}
const avisoOrdem = () => { const n = foraDeOrdem(A.E).filter((x) => naTag(x.t)).length; return n ? botaoFecho('ordem', '', 'saida', 'cal', `${plural(n, 'cartão', 'cartões')} com data fora de ordem`, 'Espera outro que vem depois ou não tem data') : ''; };
/** Cartões abertos, livres para fazer, que mais destravam outros. */
const comecar = (E, n = 3) => E.itens.filter((t) => !t.ok && liberaDe(E, t.id).length && !travas(E, t).length).map((t) => [t, segura(E, t.id)]).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1] || ((a[0].d || '9') < (b[0].d || '9') ? -1 : 1)).slice(0, n);
const blocoComecar = (fora = []) => { const xs = comecar(A.E, 12).filter(([t]) => naTag(t) && !fora.includes(t.id)).slice(0, 3); return xs.length ? `<h2 class="sec">Por onde começar</h2><div class="lista">${xs.map(([t, k]) => `<div class="item">${caixa(t)}<button class="tx" data-a="abrir" data-id="${esc(t.id)}"><b>${iconinho(t)}${esc(t.nome)}</b><small><span>destrava ${plural(k, 'cartão', 'cartões')}</span>${t.d ? ` · ${diaCurto(t.d)}` : ''}${t.q ? ` · ${esc(quadroDe(A.E, t.q)?.nome || '')}` : ''}</small></button></div>`).join('')}</div>` : ''; };

// ------------------------------------------------------------------ caminho até uma meta
/** ref: b:<meta>, i:<cartão> ou q:<quadro>. Junta quem aponta para a meta (ou para o mesmo valor, hábito ou quadro dela) e tudo o que vem antes. */
function caminhoDe(E, ref) {
  const k = ref[0]; const b = k === 'b' ? E.blocos.find((x) => x.id === ref.slice(2)) : null; const S = new Map(); const poe = (t) => { if (!t || S.has(t.id)) return; S.set(t.id, t); depsDe(E, t).forEach(poe); }; const item = (r) => E.itens.find((t) => t.id === r.slice(2));
  if (k === 'i') poe(item(ref)); else { const alvos = new Set([ref]); const r = b?.ref && noDe(b.ref); if (r) alvos.add(r); for (const a of alvos) if (a[0] === 'i') poe(item(a)); else if (a[0] === 'q') E.itens.filter((t) => t.q === a.slice(2) && ehTarefa(E, t)).forEach(poe); for (const t of E.itens) if (aponta(t).some((x) => alvos.has(x))) poe(t); }
  const xs = [...S.values()]; const ab = xs.filter((t) => !t.ok); const porDia = (x, y) => ((x.d || '9') < (y.d || '9') ? -1 : (x.d || '9') > (y.d || '9') ? 1 : porOrd(x, y)); const m = b?.t === 'meta' ? medida(b) : null;
  return { xs, feitos: xs.filter((t) => t.ok), fazer: ab.filter((t) => !travas(E, t).length).sort(porDia), espera: ab.filter((t) => travas(E, t).length).sort(porDia), fim: ab.reduce((a, t) => maisTarde(a, t.d || ''), ''), semData: ab.filter((t) => !t.d).length, prazo: m?.prazo || (k === 'i' ? item(ref)?.d : null) || null, m, b };
}
function verCaminho(ref) {
  const nome = () => (ref[0] === 'b' ? verRef(ref)?.nome : verRef(ref)?.nome) || 'Meta'; if (!verRef(ref)) { toast('Isso não existe mais'); return; } let mais = false; const el = abrirCamada('<div class="cm-w"></div>', { titulo: 'Caminho', larga: true, aoFechar: () => clearInterval(tm) }); const c = el.querySelector('.cm-w'); let era = '';
  const pinta = () => {
    const E = A.E; const C = caminhoDe(E, ref); const n = C.xs.length; const p = n ? C.feitos.length / n : 0; const h = hojeISO(); const v = verRef(ref); if (!v) { fecharCamada(); return; } const passa = C.prazo && C.fim > C.prazo && ref[0] === 'b' ? diasEntre(C.prazo, C.fim) : 0; const grupo = (t, xs) => (xs.length ? `<h2 class="sec">${t} · ${xs.length}</h2><div class="lista">${xs.map(linhaItem).join('')}</div>` : '');
    const frases = [n && `${C.feitos.length} de ${plural(n, 'passo feito', 'passos feitos')}`, C.fim && C.fim >= h && `último passo em ${ddmm(C.fim)}/${C.fim.slice(0, 4)}`, C.semData && `${C.semData} sem data`].filter(Boolean).join(' · ');
    c.innerHTML = `<div class="cm-t"><span class="bol">${ic(v.ic)}</span><span class="tx"><b>${esc(nome())}</b><small>${C.m && !C.m.falta ? `${valorCom(C.m.v, C.m.un)}${C.m.alvo === null ? '' : ` de ${valorCom(C.m.alvo, C.m.un)}`}${C.m.prazo ? ` · ${prazoTxt(C.m.prazo)}` : ''}` : esc(v.sub || '')}</small></span></div>${n ? `${barra(p, 'cm-p')}<p class="txt">${frases}</p>` : `<p class="txt">Nenhum passo ligado ainda. Ligue os cartões que levam até aqui: o que eles esperam entra junto.</p>`}${passa ? `<p class="mp-tr">${ic('cal')} O último passo fica ${plural(passa, 'dia', 'dias')} depois do prazo</p>` : ''}
      ${grupo('Dá para fazer agora', C.fazer)}${grupo('Depois', C.espera)}${C.feitos.length ? (mais ? grupo('Feitos', C.feitos) : `<button type="button" class="link" data-cm="feitos">Ver ${plural(C.feitos.length, 'feito', 'feitos')}</button>`) : ''}
      <div class="mp-b">${ref[0] === 'b' ? `<button type="button" class="btn${n ? '' : ' pri'}" data-cm="liga">${ic('liga')} Ligar um cartão</button>` : ''}${C.b?.ref ? `<button type="button" class="btn" data-cm="origem">De onde vem o valor</button>` : ''}${ref[0] === 'b' ? '<button type="button" class="btn" data-cm="edita">Editar a meta</button>' : ''}<button type="button" class="btn" data-cm="mapa">${ic('mapa')} Ver no mapa</button></div>`; era = assinatura(E);
  }; pinta(); const tm = setInterval(() => { if (pilha.at(-1) === el && assinatura(A.E) !== era) pinta(); }, 350); const depois = (fn) => { fecharCamada(); setTimeout(fn, 80); };
  c.addEventListener('click', (e) => { const k = e.target.closest('[data-cm]')?.dataset.cm; if (!k) return; const b = A.E.blocos.find((x) => x.id === ref.slice(2)); if (k === 'feitos') { mais = true; pinta(); } else if (k === 'origem') depois(() => abrirRef(b.ref)); else if (k === 'edita') depois(() => editarBloco(b)); else if (k === 'mapa') depois(() => Mapa.abrir(ref)); else escolherCartao('Leva até esta meta', { fora: (t) => t.liga?.includes(ref) }).then((id) => { if (id) alterar((E) => { const t = E.itens.find((x) => x.id === id); t.liga = [...(t.liga || []), ref]; }, 'Cartão ligado à meta'); }); });
}
const AC_ORDEM = { ordem: () => verOrdem(), caminho: (d) => verCaminho(d.v), sugestoes: () => verSugestoes() };
