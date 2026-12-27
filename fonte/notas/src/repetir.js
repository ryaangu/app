// =====================================================================================
//  Notas: cartões que se repetem, regras dos quadros e capa
//  Repetição: item.rep = {f: 'dia' | 'sem' | 'mes' | 'ano', dias: [0 a 6] (semana), dia (mês), n: 2, 3 ou 6 (a cada n meses)}. Ao concluir, nasce o próximo com id "<raiz>~<data>": dois aparelhos criam o mesmo registro
//  Regra: quadro.regras = [{id, q: quando ('lista' | 'entra' | 'dia'), c (coluna do "entra"), f: faz ('mover' | 'concluir' | 'hoje' | 'semdata' | 'tag' | 'desmarcar' | 'arquivar'), v}]
//  Capa: item.capa = {foto} ou {cor}
// =====================================================================================
IC.guardar = '<rect x="3.500" y="4.500" width="17" height="4.500" rx="1.300"/><path d="M5 9v9.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V9M10 13h4"/>';
const REPETE = { dia: 'Todo dia', sem: 'Toda semana', mes: 'Todo mês', mes2: 'A cada 2 meses', mes3: 'A cada 3 meses', mes6: 'A cada 6 meses', ano: 'Todo ano' };
/** A chave de REPETE desta repetição: 'mes6' é {f: 'mes', n: 6}. */
const repK = (r) => (r ? `${r.f}${r.f === 'mes' && r.n > 1 ? r.n : ''}` : null);
const repDe = (f, d) => (f === 'sem' ? { f, dias: [diaSemana(d)] } : f.startsWith('mes') ? { f: 'mes', dia: +d.slice(8), ...(f.length > 3 ? { n: +f.slice(3) } : {}) } : { f });
/** Próxima data depois de d. */
function depoisDe(rep, d) {
  if (rep.f === 'dia') return addDias(d, 1); if (rep.f === 'sem') { const ds = rep.dias?.length ? rep.dias : [diaSemana(d)]; let x = addDias(d, 1); while (!ds.includes(diaSemana(x))) x = addDias(x, 1); return x; }
  const [y, m, dd] = d.split('-').map(Number); const t = y * 12 + m - 1 + (rep.f === 'ano' ? 12 : rep.n || 1); const a = Math.floor(t / 12); const mm = (t % 12) + 1; return `${a}-${pad2(mm)}-${pad2(Math.min(rep.dia || dd, new Date(a, mm, 0).getDate()))}`;
}
/** Data do próximo cartão: nunca no passado, mesmo que este tenha sido feito com atraso. */
function proximaRep(t, hoje = hojeISO()) { const base = !t.d || t.d < hoje ? hoje : t.d; if (t.rep.f === 'dia' || t.rep.f === 'sem') return depoisDe(t.rep, base); let x = depoisDe(t.rep, t.d || hoje); while (x <= base) x = depoisDe(t.rep, x); return x; }
const idRep = (t, d) => `${t.id.split('~')[0]}~${d}`;
function repetirCartao(E, t, coluna) {
  if (!t.rep) return; const d = proximaRep(t); const id = idRep(t, d); t.prox = id; if (E.itens.some((x) => x.id === id)) return; const q = quadroDe(E, t.q); const c = q ? (q.cols.find((k) => k.id === coluna && !k.fim) || q.cols.find((k) => !k.fim) || q.cols[0])?.id : null;
  const { upd, criado, prox, rd, ...r } = clone(t); if (r.dep) { r.dep = depsDe(E, t).map((x) => x.prox).filter(Boolean); if (!r.dep.length) delete r.dep; } E.itens.push({ ...r, id, d, ok: false, feito: null, c: t.q ? c : null, lista: (t.lista || []).map((l) => ({ ...l, ok: false })), ord: proxOrd(E.itens.filter((x) => x.q === t.q && x.c === c)) });
}
/** Reabriu: o próximo que tinha nascido sai, se ainda não foi feito. */
function desrepetir(E, t) { if (!t.prox) return; E.itens = E.itens.filter((x) => x.id !== t.prox || x.ok); delete t.prox; }
const txtRep = (r) => (r.f === 'sem' && r.dias?.length ? (r.dias.length === 7 ? 'todo dia' : `toda ${SEMANA_ORD.filter((d) => r.dias.includes(d)).map((d) => SEMANA[d]).join(', ')}`) : (REPETE[repK(r)] || `a cada ${r.n} meses`).toLowerCase());
const campoRep = (ed) => (ed.d ? `${chipsDe('Repetir', [[null, 'Não'], ...Object.entries(REPETE)], repK(ed.rep), 'rep')}${ed.rep?.f === 'sem' ? botoesDias(ed.rep.dias || [], 'repdia') : ''}${ed.rep ? '<p class="dica">Ao concluir, o próximo aparece sozinho, com a lista desmarcada.</p>' : ''}` : '');
const mudarRep = (ed) => ({ rep: (v) => { ed.rep = v ? repDe(v, ed.d) : null; }, repdia: (v) => { const xs = trocarDia(ed.rep.dias || [], +v); if (xs.length) ed.rep.dias = xs; } });

// ------------------------------------------------------------------ regras
const QUANDO = { lista: 'A lista ficar completa', entra: 'O cartão entrar em', dia: 'Chegar o dia do cartão' };
const FAZ = { mover: 'Mover para', concluir: 'Concluir', hoje: 'Pôr a data de hoje', semdata: 'Tirar a data', tag: 'Pôr a tag', desmarcar: 'Desmarcar a lista', arquivar: 'Arquivar' };
const temRegras = (q) => q && !SEM_CARTAO.includes(q.m);
function txtRegra(q, r) { const n = (id) => q.cols.find((c) => c.id === id)?.nome || '(coluna que saiu)'; return [`${QUANDO[r.q]}${r.q === 'entra' ? ` ${n(r.c)}` : ''}`, `${FAZ[r.f]}${r.f === 'mover' ? ` ${n(r.v)}` : r.f === 'tag' ? ` ${r.v || ''}` : ''}`]; }
function fazerRegra(E, q, r, x) {
  if (r.f === 'mover') { if (!q.cols.some((c) => c.id === r.v) || x.c === r.v) return false; if (!moverCartao(E, x, q.id, r.v)) return false; x.ord = proxOrd(E.itens.filter((y) => y !== x && y.q === q.id && y.c === r.v)); return true; }
  if (r.f === 'concluir') { if (x.ok) return false; return concluir(E, x, true); } if (r.f === 'hoje') { if (x.d === hojeISO()) return false; x.d = hojeISO(); x.rd = x.d; return true; } if (r.f === 'semdata') { if (!x.d) return false; x.d = null; return true; }
  if (r.f === 'tag') { if (!r.v || x.tags?.includes(r.v)) return false; x.tags = [...(x.tags || []), r.v]; return true; } if (r.f === 'desmarcar') { if (!x.lista?.some((l) => l.ok)) return false; x.lista = x.lista.map((l) => ({ ...l, ok: false })); return true; } if (r.f === 'arquivar') { arquivarItens(E, [x.id]); return true; } return false;
}
/** Roda as regras nos cartões que mudaram. antes: Map id → [coleção, JSON]. Cada regra vale uma vez por cartão a cada mudança, para nunca entrar em círculo. Devolve quantas agiram. */
function aplicarRegras(E, antes, hoje = hojeISO()) {
  const qs = new Map(E.quadros.filter((q) => q.regras?.length).map((q) => [q.id, q])); if (!qs.size) return 0; const foi = new Set(); let n = 0; const cheia = (x) => !!x?.lista?.length && x.lista.every((l) => l.ok);
  for (let volta = 0, agiu = true; agiu && volta < 4; volta++) { agiu = false; for (const x of E.itens.slice()) {
    const q = qs.get(x.q); if (!q) continue; const j = antes.get(x.id)?.[1]; if (j && j === JSON.stringify(x)) continue; const a = j ? JSON.parse(j) : null;
    for (const r of q.regras) { const k = `${r.id}|${x.id}`; if (foi.has(k) || !E.itens.includes(x) || x.q !== q.id) continue; const vale = r.q === 'lista' ? cheia(x) && !cheia(a) : r.q === 'entra' ? colDe(q, x) === r.c && (!a || a.q !== x.q || a.c !== x.c) : r.q === 'dia' && !!x.d && x.d <= hoje && !x.ok && x.rd !== x.d; if (!vale) continue; foi.add(k); if (r.q === 'dia') x.rd = x.d; if (fazerRegra(E, q, r, x)) { n++; agiu = true; } }
  } } return n;
}
/** Regras de "chegar o dia": ao abrir, ao voltar para o app e quando o dia vira. */
function regrasDoDia() {
  if (A.previa || pilha.length || A.pegando) return; const h = hojeISO(); const vai = A.E.itens.filter((x) => x.d && x.d <= h && !x.ok && x.rd !== x.d && quadroDe(A.E, x.q)?.regras?.some((r) => r.q === 'dia')); if (!vai.length) return; const antes = fotografar(A.E); for (const x of vai) antes.delete(x.id);
  let n = 0; alterar((E) => { const S = new Set(vai.map((x) => x.id)); const so = new Map(E.quadros.map((q) => [q.id, q.regras])); for (const q of E.quadros) if (q.regras) q.regras = q.regras.filter((r) => r.q === 'dia'); for (const x of E.itens) if (!S.has(x.id)) antes.set(x.id, ['itens', JSON.stringify(x)]); n = aplicarRegras(E, antes, h); for (const q of E.quadros) if (so.get(q.id)) q.regras = so.get(q.id); }, null, { semRegras: true });
  if (n) { const u = Passos.feitos.at(-1); if (u) u.msg = 'regra do dia'; toast(n === 1 ? 'Uma regra agiu em um cartão que chegou no dia' : `Regras agiram em ${n} cartões que chegaram no dia`, () => Passos.ir(false)); }
}
function verRegras(id) {
  const q0 = quadroDe(A.E, id); if (!temRegras(q0)) return; const fim = colFim(q0) || q0.cols.at(-1); const ed = { rs: clone(q0.regras || []), nova: null }; const era = JSON.stringify(ed.rs); if (!ed.rs.length) ed.nova = { q: 'lista', c: q0.cols[0].id, f: 'mover', v: fim.id };
  const tags = () => todasTags(A.E); const juntar = () => { const n = ed.nova; if (!n) return true; if (n.f === 'tag') { n.v = (n.v || '').trim(); if (!n.v) { toast('Diga qual tag'); return false; } } if (n.q === 'entra' && n.f === 'mover' && n.c === n.v) { toast('A coluna de destino é a mesma'); return false; } const { q, c, f, v } = n; const r = { id: n.id || uid('R'), q, f, ...(q === 'entra' ? { c } : {}), ...(['mover', 'tag'].includes(f) ? { v } : {}) }; const i = ed.rs.findIndex((x) => x.id === r.id); if (i >= 0) ed.rs[i] = r; else ed.rs.push(r); ed.nova = null; return true; };
  const f = formulario('Regras', ed, () => { const n = ed.nova; return `${ed.rs.length ? `<div class="lg-l">${ed.rs.map((r) => { const [a, b] = txtRegra(q0, r); return `<div class="item rg"><button type="button" class="tx" data-f="abre" data-v="${esc(r.id)}"><small>Quando ${esc(a.charAt(0).toLowerCase() + a.slice(1))}</small><b>${esc(b)}</b></button><button type="button" class="ib" data-f="tira" data-v="${esc(r.id)}" aria-label="Excluir regra">${ic('lixo')}</button></div>`; }).join('')}</div>` : ''}
    ${n ? `<div class="rg-n">${chipsDe('Quando', Object.entries(QUANDO).map(([k, t]) => [k, k === 'entra' ? 'O cartão entrar em uma coluna' : t]), n.q, 'rq')}${n.q === 'entra' ? chipsDe('Coluna', q0.cols.map((c) => [c.id, c.nome]), n.c, 'rc') : ''}${chipsDe('Fazer', Object.entries(FAZ).map(([k, t]) => [k, { mover: 'Mover', tag: 'Pôr uma tag' }[k] || t]), n.f, 'rf')}${n.f === 'mover' ? chipsDe('Para', q0.cols.map((c) => [c.id, c.nome]), n.v, 'rv') : ''}${n.f === 'tag' ? `${tags().length ? chipsDe('Tag', tags().map((t) => [t, t]), n.v, 'rv') : ''}${campo('Nome da tag', 'nova.v', n.v, 'maxlength="30"')}` : ''}<div class="pe"><button type="button" class="btn pri largo" data-f="guarda">${n.id ? 'Salvar regra' : 'Criar regra'}</button>${ed.rs.length ? '<button type="button" class="link" data-f="desiste">Cancelar</button>' : ''}</div></div>`
    : `<button type="button" class="link" data-f="mais">${ic('mais')} Nova regra</button><div class="pe"><button type="button" class="btn pri largo" data-a="fechar">Pronto</button></div>`}`; }, { aoFechar: () => { if (JSON.stringify(ed.rs) !== era) alterar((E) => { const q = quadroDe(E, id); if (ed.rs.length) q.regras = ed.rs; else delete q.regras; }, 'Regras atualizadas', { semRegras: true }); }, mudar: {
    rq: (v) => { ed.nova.q = v; }, rc: (v) => { ed.nova.c = v; }, rf: (v) => { ed.nova.f = v; ed.nova.v = v === 'mover' ? fim.id : ''; }, rv: (v) => { ed.nova.v = v; }, guarda: () => { juntar(); }, desiste: () => { ed.nova = null; }, mais: () => { ed.nova = { q: 'entra', c: q0.cols[0].id, f: 'mover', v: fim.id }; }, abre: (v) => { ed.nova = { c: q0.cols[0].id, ...clone(ed.rs.find((r) => r.id === v)) }; }, tira: (v) => { ed.rs = ed.rs.filter((r) => r.id !== v); if (ed.nova?.id === v) ed.nova = null; } } });
}

// ------------------------------------------------------------------ capa
const capaHtml = (t) => (t.capa ? `<span class="cp${t.capa.foto ? ' ft' : ''}"${t.capa.cor ? ` style="--c:${cor(t.capa.cor)}"` : ''}>${t.capa.foto ? `<img data-foto="${esc(t.capa.foto)}" alt="" draggable="false">` : ''}</span>` : '');
/** Janela da capa: uma cor ou uma foto. Devolve {cor}, {foto}, null (tirar) ou undefined (fechou). */
function escolherCapa(atual) {
  return new Promise((ok) => { let r; const el = abrirCamada(`<div class="gr"><span class="rot">Cor</span><div class="cores ic-cores">${CORES_CAT.map((c, i) => `<button type="button" class="${atual?.cor === c ? 'on' : ''}" aria-label="Cor ${i + 1}" data-tinta="${c}" style="--c:${c}"></button>`).join('')}</div></div><button type="button" class="btn largo" data-ft>${ic('foto')} ${atual?.foto ? 'Trocar a foto' : 'Escolher foto'}</button>${atual ? `<button type="button" class="link neg" data-sem>${ic('fechar')} Tirar a capa</button>` : ''}`, { titulo: 'Capa', aoFechar: () => setTimeout(() => ok(r), 0) });
    el.querySelector('.fcorpo').addEventListener('click', async (e) => { const c = e.target.closest('[data-tinta]'); if (c) r = { cor: c.dataset.tinta }; else if (e.target.closest('[data-sem]')) r = null; else if (e.target.closest('[data-ft]')) { const xs = await Fotos.escolher(); if (!xs.length) return; const [id] = await Fotos.varias(xs); if (!id || !el.isConnected) return; r = { foto: id }; } else return; fecharCamada(); }); });
}
/** Fotos que alguém usa: blocos, capas, modelos e o que está no arquivo. */
const fotosEmUso = (E) => new Set([...E.blocos.map((b) => b.foto), ...E.curriculo.map((r) => r.foto), ...E.itens.map((t) => t.capa?.foto), ...[...E.modelos.flatMap((m) => m.junto), ...E.arquivo.flatMap((a) => a.junto)].map(([, r]) => r.foto || r.capa?.foto)].filter(Boolean));
