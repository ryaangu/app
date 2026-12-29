// =====================================================================================
//  Uma frase vira cartão ("ligar pro dentista amanhã #saude"), usado pela busca do Hub; e o que vem de fora desta tela: endereços especiais e o que é solto aqui, vindo do Finanças, com a tela dividida
// =====================================================================================
/** Tira da frase a data, a repetição e as tags. O que sobra é o nome. */
function lerTarefa(frase, hoje = hojeISO()) {
  let s = ` ${String(frase || '').trim()} `; const r = { nome: '', d: null, rep: null, tags: [] }; const plano = () => norm(s); const tira = (m) => { const i = m.index; s = `${s.slice(0, i)} ${s.slice(i + m[0].length)}`; };
  const acha = (re) => { const m = re.exec(plano()); if (m && plano().length === s.length) { tira(m); return m; } return null; }; let m; const ano = +hoje.slice(0, 4); const futura = (dia, mes) => { for (let a = ano; a <= ano + 1; a++) { const d = `${a}-${pad2(mes)}-${pad2(dia)}`; if (isoDe(dataDe(d)) === d && d >= hoje) return d; } return null; };
  while ((m = /\s#([\p{L}\d][\p{L}\d_-]*)/u.exec(s))) { r.tags.push(m[1].replace(/_/g, ' ')); s = s.slice(0, m.index) + s.slice(m.index + m[0].length); }
  const DIA = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 }; const prox = (k) => { let d = addDias(hoje, 1); while (diaSemana(d) !== k) d = addDias(d, 1); return d; };
  if ((m = acha(/\stodo (?:mes )?dia (\d{1,2})(?=\s)/))) { r.rep = 'mes'; r.rd = +m[1]; } else if (acha(/\s(todo(s os)? dias?|diariamente)(?=\s)/)) r.rep = 'dia'; else if ((m = acha(/\stod[ao]s?( as| os)? (domingo|segunda|terca|quarta|quinta|sexta|sabado)s?(-feira)?(?=\s)/))) { r.rep = 'sem'; r.d = diaSemana(hoje) === DIA[m[2]] ? hoje : prox(DIA[m[2]]); } else if (acha(/\s(toda semana|semanalmente)(?=\s)/)) r.rep = 'sem'; else if (acha(/\s(todo mes|mensalmente)(?=\s)/)) r.rep = 'mes'; else if (acha(/\s(todo ano|anualmente)(?=\s)/)) r.rep = 'ano';
  if (!r.d) {
    if (acha(/\sdepois de amanha(?=\s)/)) r.d = addDias(hoje, 2); else if (acha(/\samanha(?=\s)/)) r.d = addDias(hoje, 1); else if (acha(/\shoje(?=\s)/)) r.d = hoje; else if ((m = acha(/\s(?:daqui a |em )(\d{1,3}) (dias?|semanas?)(?=\s)/))) r.d = addDias(hoje, +m[1] * (m[2][0] === 's' ? 7 : 1)); else if (acha(/\s(na )?(semana que vem|proxima semana)(?=\s)/)) r.d = prox(1); else if (acha(/\s(no )?(mes que vem|proximo mes)(?=\s)/)) { const x = dataDe(`${hoje.slice(0, 7)}-01`); x.setMonth(x.getMonth() + 1); r.d = isoDe(x); }
    else if ((m = acha(/\s(?:(?:na|no|em|dia) )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/)) && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) { const a = m[3] && (m[3].length === 2 ? `20${m[3]}` : m[3]); const d = a && `${a}-${pad2(+m[2])}-${pad2(+m[1])}`; r.d = d ? (isoDe(dataDe(d)) === d ? d : null) : futura(+m[1], +m[2]); }
    else if ((m = acha(/\s(?:(?:na|no) )?(?:proxim[ao] )?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(-feira)?(?=\s)/))) r.d = prox(DIA[m[1]]); else if ((m = r.rd ? [0, r.rd] : acha(/\s(?:no )?dia (\d{1,2})(?=\s)/)) && +m[1] >= 1 && +m[1] <= 31) { const [y, me] = hoje.split('-').map(Number); for (let k = 0; k < 3 && !r.d; k++) { const u = new Date(y, me + k, 0).getDate(); const x = isoDe(new Date(y, me - 1 + k, r.rep ? Math.min(+m[1], u) : +m[1])); if (x >= hoje && (r.rep || +x.slice(8) === +m[1])) r.d = x; } }
  }
  if (r.rep && !r.d) r.d = hoje; delete r.rd; r.nome = s.replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1').replace(/[\s,;-]+$/, '').replace(/\s(no|na|em|para|pra|ate|até|de)$/i, '').trim(); if (r.nome) r.nome = r.nome[0].toUpperCase() + r.nome.slice(1); return r;
}
/** "amanhã · toda semana · #saúde", para a busca mostrar antes de criar. */
const REP_FRASE = { dia: 'todo dia', sem: 'toda semana', mes: 'todo mês', ano: 'todo ano' };
function resumoTarefa(frase) { const t = lerTarefa(frase); return { nome: t.nome, d: t.d, sub: [t.d && diaCurto(t.d), t.rep && REP_FRASE[t.rep], ...t.tags.map((x) => `#${x}`)].filter(Boolean).join(' · ') }; }
function criarDaFrase(frase) { const t = lerTarefa(frase); if (!t.nome) return; const tags = t.tags.map((x) => todasTags(A.E).find((y) => norm(y) === norm(x)) || x); const i = sugerirIcone(t.nome); abrirCartao({ nome: t.nome, d: t.d, rep: t.rep ? repDe(t.rep, t.d) : null, tags, ...(i ? { ic: i.ic, icor: i.icor } : {}), jaGrava: true }); }

const deSessao = (k) => { try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v; } catch { return null; } };
/** Endereços que são uma ação, não uma tela: #novo, #fechar, #recebido, #criar (frase em hub:frase), #ligar (valor do Finanças em hub:ligar) e #abrir=<ligação>. Devolve true se tratou. */
function acaoDoEndereco(h) {
  if (h === '#ia') { let i = null; try { i = JSON.parse(deSessao('hub:ia')); } catch { /* */ } if (i) IaChat.juntar(i); else IaChat.abrir(); } else if (h === '#novo') abrirCartao({}); else if (h === '#fechar') verFecho(mesDoFecho()); else if (h === '#recebido') receberNoNotas(); else if (h === '#criar') { const f = deSessao('hub:frase'); if (f) criarDaFrase(f); } else if (h === '#ligar') { let d = null; try { d = JSON.parse(deSessao('hub:ligar')); } catch { /* */ } if (d) Receber.escolher(d); }
  else if (h.startsWith('#abrir=')) { let r = ''; try { r = decodeURIComponent(h.slice(7)); } catch { /* */ } if (/^[qihx]:/.test(r)) abrirRef(r); else if (r.startsWith('b:')) { const b = A.E.blocos.find((x) => x.id === r.slice(2)); if (b) { location.hash = `q-${b.q}`; setTimeout(() => document.querySelector(`[data-bloco="${CSS.escape(b.id)}"]`)?.scrollIntoView({ block: 'center' }), 200); } } } else return false; return true;
}
// ------------------------------------------------------------------ tela dividida: um lançamento, porquinho, categoria ou cartão do Finanças solto aqui vira ligação
const Receber = {
  em: null,
  /** O que existe embaixo do ponto: {el, txt, faz} ou null. d: {ref, nome}. */
  alvo(x, y, d) {
    const t = document.elementFromPoint(x, y); if (!t || pilha.length) return null; const E = A.E; const q = quadroAberto(); const r = (el, txt, faz) => ({ el, txt, faz }); const nq = (z) => esc(z.nome);
    const c = t.closest('[data-cartao]'); const it = c && E.itens.find((i) => i.id === c.dataset.cartao); if (it) return it.liga?.includes(d.ref) ? r(c, 'Já está ligado', null) : r(c, `Ligar a ${it.nome}`, () => this.aoCartao(it.id, d));
    const b = t.closest('.bl[data-bloco]'); const bl = b && E.blocos.find((i) => i.id === b.dataset.bloco); if (bl && ['kpi', 'meta'].includes(bl.t) && !bl.ref) return r(b, `Mostrar em ${bl.nome || 'este bloco'}`, () => ligarBloco(bl.id, d.ref, d.nome));
    const v = t.closest('.visao'); if (v && temBlocos(q)) return r(v, `Novo bloco em ${q.nome}`, () => this.aoQuadro(q, d));
    const col = t.closest('[data-col]'); const qc = col && (quadroDe(E, col.closest('[data-q]')?.dataset.q) || q); if (qc && !SEM_CARTAO.includes(qc.m)) return r(col, `Novo cartão em ${qc.cols.find((k) => k.id === col.dataset.col)?.nome || qc.nome}`, () => this.aoQuadro(qc, d, col.dataset.col));
    const dia = t.closest('[data-dia]'); if (dia) return r(dia, `Novo cartão em ${ddmm(dia.dataset.dia)}`, () => this.novo(d, { d: dia.dataset.dia }));
    const g = t.closest('[data-v^="q-"], a[href^="#q-"]'); const qg = g && quadroDe(E, (g.dataset.v || g.getAttribute('href').slice(1)).slice(2)); if (qg && (temBlocos(qg) || !SEM_CARTAO.includes(qg.m))) return r(g, `Pôr em ${qg.nome}`, () => this.aoQuadro(qg, d));
    if (temBlocos(q)) return r(document.getElementById('raiz'), `Novo bloco em ${q.nome}`, () => this.aoQuadro(q, d)); if (!q && ['hoje', 'notas'].includes(rota()) && t.closest('#raiz')) return r(document.getElementById('raiz'), rota() === 'hoje' ? 'Novo cartão para hoje' : 'Nova nota', () => this.novo(d, { d: rota() === 'hoje' ? hojeISO() : null })); return null;
  },
  marca(el) { if (this.em === el) return; this.em?.classList.remove('recebe'); this.em = el; el?.classList.add('recebe'); },
  sobre(x, y, d) { const m = 46; if (y < m + 40) scrollBy(0, -9); else if (y > innerHeight - m - 40) scrollBy(0, 9); const a = this.alvo(x, y, d); this.marca(a?.el || null); return a ? a.txt : ''; },
  soltar(x, y, d) { const a = this.alvo(x, y, d); this.marca(null); if (a?.faz) a.faz(); return !!a?.faz; }, sair() { this.marca(null); },
  aoCartao(id, d) { alterar((E) => { const t = E.itens.find((i) => i.id === id); t.liga = [...new Set([...(t.liga || []), d.ref])]; }, `${d.nome} ligado`); },
  novo(d, em) { alterar((E) => { E.itens.push({ id: uid('N'), nome: d.nome, txt: '', lista: [], d: null, q: null, c: null, tags: [], ok: false, feito: null, liga: [d.ref], ord: proxOrd(E.itens), ...em }); }, 'Cartão criado, com a ligação'); },
  aoQuadro(q, d, c) { if (temBlocos(q)) addBlocos(q.id, [{ t: 'lig', nome: '', ref: d.ref, tam: '2x1' }], `${d.nome} em ${q.nome}`); else this.novo(d, { q: q.id, c: c || q.cols[0]?.id || null, ord: proxOrd(A.E.itens.filter((t) => t.q === q.id)) }); },
  /** Sem arrastar: escolhe numa lista. */
  escolher(d) { escolherRef({ abre: 'q', titulo: `Ligar ${d.nome} a`, grupos: ['q', 'i'] }).then((r) => { if (!r) return; const id = r.slice(2); if (r[0] === 'i') this.aoCartao(id, d); else { const q = quadroDe(A.E, id); if (!temBlocos(q) && SEM_CARTAO.includes(q.m)) { toast('Esse quadro não recebe ligações'); return; } this.aoQuadro(q, d); location.hash = `q-${q.id}`; } }); },
};
window.Receber = Receber;
