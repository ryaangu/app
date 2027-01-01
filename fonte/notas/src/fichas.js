// =====================================================================================
//  Notas: fichas de treino (versões). coluna.ficha = nome da ficha; sem ele, "Ficha 1". quadro.ficha = a que está em uso
//  Só a ficha em uso decide o próximo treino, os dias e o check-in. As outras guardam os próprios dias e voltam como estavam.
//  Exercício copiado para outra ficha guarda raiz = id do original: a evolução da carga continua (historico, em dados.js)
// =====================================================================================
const fichaDe = (c) => c?.ficha || ''; const nomeFicha = (f) => f || 'Ficha 1'; A.fichaV = {};
const fichasDe = (q) => [...new Set(q.cols.map(fichaDe))];
function fichaAtiva(q) { const fs = fichasDe(q); const f = q.ficha || ''; return fs.includes(f) ? f : fs[0] || ''; }
const colsDe = (q, f = fichaAtiva(q)) => q.cols.filter((c) => fichaDe(c) === f);
/** A ficha que está na tela: a que o dono abriu ou a que está em uso. */
const fichaVista = (q) => (fichasDe(q).includes(A.fichaV[q.id]) ? A.fichaV[q.id] : fichaAtiva(q));
const verDivisao = (q, id) => { const c = q?.cols.find((x) => x.id === id); if (c) { A.div[q.id] = id; A.fichaV[q.id] = fichaDe(c); } };
const nomeColFicha = (q, c) => (fichasDe(q).length > 1 ? `${c.nome} (${nomeFicha(fichaDe(c))})` : c.nome);
/** O que aconteceu com uma ficha: {n treinos, feitos, de, ate}. */
function resumoFicha(E, q, f) { const cs = colsDe(q, f); const ids = new Set(cs.map((c) => c.id)); const ss = sessoesDe(E, q.id).filter((s) => ids.has(s.c)); return { n: cs.length, feitos: ss.length, de: ss.at(-1)?.d, ate: ss[0]?.d }; }
const txtFicha = (r) => `${plural(r.n, 'treino', 'treinos')} · ${r.feitos ? `${plural(r.feitos, 'feito', 'feitos')}, de ${ddmm(r.de)}/${r.de.slice(2, 4)} a ${ddmm(r.ate)}/${r.ate.slice(2, 4)}` : 'ainda não usada'}`;
const nomeLivre = (q, tira) => { const tem = fichasDe(q).filter((f) => f !== tira).map((f) => norm(nomeFicha(f))); return (n) => !tem.includes(norm(n)); };

/** Alto da tela de treino: a ficha e os treinos dela em blocos. No clássico, os botões de sempre. */
function topoTreino(q, sel) {
  const E = A.E; const f = fichaVista(q); const ativa = fichaAtiva(q); const fs = fichasDe(q); const cs = colsDe(q, f); const r = resumoFicha(E, q, f); const prox = f === ativa ? proximaDivisao(E, q) : null; const ult = (c) => sessoesDe(E, q.id).find((s) => s.c === c.id)?.d;
  const quando = (c) => (c.dias?.length ? txtDias(SEMANA_ORD.filter((d) => c.dias.includes(d))) : ((d) => (d ? `último ${ddmm(d)}` : 'ainda não feito'))(ult(c)));
  const blocos = sobrio() ? `<div class="tr-g" role="group" aria-label="Treinos da ficha">${cs.map((c) => `<button class="tr-t${c.id === sel ? ' on' : ''}" aria-pressed="${c.id === sel}" data-a="div" data-v="${esc(c.id)}">${corpo(focoDe(E, q, c), 'p')}<span class="tx"><b>${esc(c.nome)}</b><small>${c.id === prox ? '<i>próximo</i> · ' : ''}${quando(c)}</small></span></button>`).join('')}<button class="tr-t novo" data-a="div-nova">${ic('mais')}<span class="tx"><b>Treino</b></span></button></div>`
    : `<div class="chips" role="group" aria-label="Divisão">${cs.map((x) => `<button class="chip${x.id === sel ? ' on' : ''}" aria-pressed="${x.id === sel}" data-a="div" data-v="${esc(x.id)}">${corpo(focoDe(E, q, x), 'm')}${esc(x.nome)}</button>`).join('')}<button class="chip" data-a="div-nova">${ic('mais')} Treino</button></div>`;
  return `<button class="ag-b fi-b" data-a="fichas" aria-haspopup="dialog">${ic('pasta')}<span><b>${esc(nomeFicha(f))}</b><i>${plural(r.n, 'treino', 'treinos')} · ${r.feitos ? plural(r.feitos, 'feito', 'feitos') : 'ainda não usada'}</i></span>${fs.length > 1 ? (f === ativa ? `<em>${ic('ok')} em uso</em>` : '') : '<em class="mut">Nova ficha</em>'}${ic('baixo')}</button>${f === ativa ? '' : `<div class="fi-u"><span>Esta ficha não está em uso.</span><button class="btn" data-a="ficha-usar" data-v="${esc(f)}">Usar esta</button></div>`}${blocos}`;
}
const usarFicha = (q, f) => { A.fichaV[q.id] = f; delete A.div[q.id]; return alterar((E) => { const x = quadroDe(E, q.id); if (f) x.ficha = f; else delete x.ficha; }, `${nomeFicha(f)} em uso`); };
function verFichas(q0) {
  const el = abrirCamada('', { titulo: 'Fichas de treino', ajuda: '<p class="txt">Cada ficha é uma versão do seu treino, com os próprios dias.</p><p class="txt">Só a que está em uso aparece no Hoje e marca o check-in.</p><p class="txt">Ao copiar uma ficha, a evolução das cargas continua.</p>' }); const c = el.querySelector('.fcorpo'); const Q = () => quadroDe(A.E, q0.id); const depois = (fn) => { fecharCamada(); setTimeout(fn, 70); };
  const q = Q(); const at = fichaAtiva(q); c.innerHTML = `<div class="lista fi-l">${fichasDe(q).map((f) => `<div class="item"><button type="button" class="fi-v" data-v="${esc(f)}"><span class="tx"><b>${esc(nomeFicha(f))}</b><small>${f === at ? 'em uso · ' : ''}${txtFicha(resumoFicha(A.E, q, f))}</small></span></button>${f === at ? `<span class="fi-ok" aria-hidden="true">${ic('ok')}</span>` : ''}<button type="button" class="ib" data-m="${esc(f)}" aria-label="Opções de ${esc(nomeFicha(f))}" aria-haspopup="menu">${ic('pontos')}</button></div>`).join('')}</div><div class="pe"><button type="button" class="btn pri largo" data-n>${ic('mais')} Nova ficha</button></div>`;
  c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v !== undefined) { const f = b.dataset.v; fecharCamada(); A.fichaV[q.id] = f; delete A.div[q.id]; render(); } else if (b.dataset.n !== undefined) depois(() => novaFicha(Q(), fichaVista(Q()))); else if (b.dataset.m !== undefined) { const r = b.getBoundingClientRect(); menuHub(menuFicha(Q(), b.dataset.m).map((x) => x && [x[0], x[1], () => depois(x[2]), ...x.slice(3)]), r.right, r.bottom + 4); } });
}
const menuFicha = (q, f) => [...(f === fichaAtiva(q) ? [] : [['Usar esta', IC.ok, () => usarFicha(q, f)]]), ['Dias de treino', IC.cal, () => programarTreino(q, f)], ['Copiar para uma nova', IC.quadros, () => novaFicha(q, f)], ['Renomear', IC.lapis, () => renomearFicha(q, f)], ...(fichasDe(q).length > 1 ? [null, ['Excluir ficha', IC.lixo, () => excluirFicha(q, f), 'perigo']] : [])];
function novaFicha(q, de) {
  const livre = nomeLivre(q); let n = fichasDe(q).length + 1; while (!livre(`Ficha ${n}`)) n++; const ed = { nome: `Ficha ${n}`, com: 'copia', usa: 'sim' };
  const ok = () => { const nome = ed.nome.trim(); if (!nome) { toast('Dê um nome à ficha'); return; } if (!livre(nome)) { toast('Já existe uma ficha com esse nome'); return; } fecharCamada(); A.fichaV[q.id] = nome; delete A.div[q.id]; alterar((E) => criarFicha(E, q.id, nome, ed.com === 'copia' ? de : null, ed.usa === 'sim'), `${nome} criada`); };
  formulario('Nova ficha', ed, () => `${campo('Nome', 'nome', ed.nome)}${chipsDe('Começar com', [['copia', `Cópia de ${nomeFicha(de)}`], ['zero', 'Vazia']], ed.com, 'com')}<p class="dica">${ed.com === 'copia' ? 'Traz os treinos, exercícios, cargas e dias. Troque o que mudou: a evolução de cada exercício continua.' : 'Começa com um Treino A para você preencher.'}</p>${chipsDe('Quando usar', [['sim', 'A partir de agora'], ['nao', 'Só montar por enquanto']], ed.usa, 'usa')}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Criar ficha</button></div>`, { salvar: ok, mudar: { ok: () => { ok(); return false; } } });
}
/** Cria a ficha no quadro; de = ficha copiada (null = vazia, com um Treino A). */
function criarFicha(E, qid, nome, de, usar) {
  const q = quadroDe(E, qid); if (de === null) q.cols.push({ id: uid('c'), nome: 'Treino A', ficha: nome });
  else for (const c of colsDe(q, de)) { const id = uid('c'); q.cols.push({ ...clone(c), id, ficha: nome }); for (const x of E.exercicios.filter((y) => y.q === qid && y.c === c.id)) { const { upd, ...r } = clone(x); E.exercicios.push({ ...r, id: uid('X'), c: id, raiz: x.raiz || x.id }); } }
  if (usar) q.ficha = nome;
}
function renomearFicha(q, f) {
  const ed = { nome: nomeFicha(f) }; const ok = () => { const nome = ed.nome.trim(); if (!nome) { toast('Dê um nome à ficha'); return; } if (!nomeLivre(q, f)(nome)) { toast('Já existe uma ficha com esse nome'); return; } fecharCamada(); if (nome === nomeFicha(f)) return; A.fichaV[q.id] = nome; alterar((E) => { const x = quadroDe(E, q.id); const era = fichaAtiva(x) === f; for (const c of x.cols) if (fichaDe(c) === f) c.ficha = nome; if (era) x.ficha = nome; }, 'Ficha renomeada'); };
  const F = formulario('Renomear ficha', ed, () => `${campo('Nome', 'nome', ed.nome)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button></div>`, { salvar: ok, mudar: { ok: () => { ok(); return false; } } }); focar(F.corpo, 'input');
}
async function excluirFicha(q, f) {
  const r = resumoFicha(A.E, q, f); if (!(await confirmar('Excluir ficha', `${nomeFicha(f)} sai com ${plural(r.n, 'treino', 'treinos')} e os exercícios deles.${r.feitos ? ' Os treinos já feitos continuam no histórico.' : ''}`, 'Excluir'))) return;
  delete A.fichaV[q.id]; delete A.div[q.id]; alterar((E) => { const x = quadroDe(E, q.id); const ids = new Set(colsDe(x, f).map((c) => c.id)); x.cols = x.cols.filter((c) => !ids.has(c.id)); E.exercicios = E.exercicios.filter((y) => y.q !== q.id || !ids.has(y.c)); if ((x.ficha || '') === f) { const g = fichaAtiva(x); if (g) x.ficha = g; else delete x.ficha; } }, `${nomeFicha(f)} excluída`);
}
const AC_FICHAS = { fichas: () => verFichas(quadroAberto()), 'ficha-usar': (d) => usarFicha(quadroAberto(), d.v) };
