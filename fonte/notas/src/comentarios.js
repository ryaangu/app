// =====================================================================================
//  Notas: comentários em cartões, blocos do vision board, quadros, exercícios e hábitos
//  Cada um é um registro próprio {id, de (id de quem recebeu), t, ed (editado)}, com a data em "criado": dois aparelhos comentando juntos não se sobrescrevem
// =====================================================================================
const comentariosDe = (E, id) => E.comentarios.filter((c) => c.de === id).sort((a, b) => ((a.criado || '') < (b.criado || '') ? 1 : -1));
/** Quem recebeu o comentário: [coleção, registro, nome]. */
function donoDe(E, id) { for (const c of COM_COMENTARIO) { const r = E[c].find((x) => x.id === id); if (r) return [c, r, r.nome || (c === 'blocos' ? (r.ref && verRef(r.ref)?.nome) || { foto: 'Foto', frase: 'Frase', meta: 'Meta', lig: 'Ligação', txt: 'Texto', kpi: 'KPI', lista: 'Lista', quadro: 'Quadro' }[r.t] : 'Sem título')]; } return null; }
/** Balão com a quantidade, para as listas. */
const seloComent = (id) => { const n = A.E.comentarios.reduce((s, c) => s + (c.de === id), 0); return n ? `<span class="lgs" role="img" aria-label="${plural(n, 'comentário', 'comentários')}">${ic('idioma')} ${n}</span>` : ''; };
const quandoComent = (c) => { const d = new Date(c.criado || Date.now()); return `${diaCurto(isoDe(d))} às ${pad2(d.getHours())}:${pad2(d.getMinutes())}${c.ed ? ' · editado' : ''}`; };
const comLinks = (t) => esc(t).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
/** Parte de comentários de uma janela: html() entra no desenho dela, ligar(corpo) cuida dos toques e guardar(), ao fechar, não deixa perder o que foi escrito. */
function comentarios(id) {
  let txt = ''; let ed = null; let txtEd = ''; let corpo = null; let todos = false;
  const html = () => {
    const xs = comentariosDe(A.E, id); const v = todos ? xs : xs.slice(0, 3);
    return `<div class="gr coms" role="group" aria-label="Comentários"><span class="rot">Comentários${xs.length ? ` · ${xs.length}` : ''}</span>
      <textarea class="inp" data-cmt rows="1" placeholder="Escrever um comentário" aria-label="Escrever um comentário">${esc(txt)}</textarea><button type="button" class="btn cm-ok" data-cm="ok" ${txt.trim() ? '' : 'hidden'}>Comentar</button>
      ${v.map((c) => (ed === c.id ? `<div class="cm"><textarea class="inp" data-cme rows="2" aria-label="Editar comentário">${esc(txtEd)}</textarea><div class="lk"><button type="button" class="btn" data-cm="salvar">Salvar</button><button type="button" class="link" data-cm="desistir">Cancelar</button></div></div>`
    : `<div class="cm"><div class="cm-c"><small>${quandoComent(c)}</small><button type="button" class="ib" data-cm="editar" data-id="${esc(c.id)}" aria-label="Editar comentário">${ic('lapis')}</button><button type="button" class="ib" data-cm="excluir" data-id="${esc(c.id)}" aria-label="Excluir comentário">${ic('lixo')}</button></div><p>${comLinks(c.t)}</p></div>`)).join('')}${xs.length > v.length ? `<button type="button" class="link" data-cm="todos">Ver todos (${xs.length})</button>` : ''}</div>`;
  };
  const desenhar = () => { const x = corpo?.querySelector('.coms'); if (!x) return; x.outerHTML = html(); corpo.querySelectorAll('.coms textarea').forEach(crescer); };
  const gravar = (fn) => { alterar(fn, null); const p = Passos.feitos.at(-1); if (p) p.msg = 'comentário'; };
  const incluir = () => { const t = txt.trim(); txt = ''; if (t && donoDe(A.E, id)) gravar((E) => E.comentarios.push({ id: uid('M'), de: id, t })); };
  const mudar = () => { const t = txtEd.trim(); const c = ed; ed = null; const x = A.E.comentarios.find((y) => y.id === c); if (t && x && x.t !== t) gravar((E) => Object.assign(E.comentarios.find((y) => y.id === c), { t, ed: true })); };
  const guardar = () => { incluir(); if (ed) mudar(); };
  const AC_CM = { ok: incluir, salvar: mudar, todos: () => { todos = true; }, desistir: () => { ed = null; }, editar: (i) => { if (ed) mudar(); ed = i; txtEd = A.E.comentarios.find((c) => c.id === i)?.t || ''; }, excluir: (i) => alterar((E) => { E.comentarios = E.comentarios.filter((c) => c.id !== i); }, 'Comentário excluído') };
  const fazer = (b) => { AC_CM[b.dataset.cm](b.dataset.id); desenhar(); if (b.dataset.cm === 'editar') { const t = corpo.querySelector('[data-cme]'); t?.focus(); t?.setSelectionRange(t.value.length, t.value.length); } };
  const ligar = (c) => {
    corpo = c; A.coms = eu; corpo.querySelectorAll('.coms textarea').forEach(crescer);
    c.addEventListener('click', (e) => { const b = e.target.closest('[data-cm]'); if (b) fazer(b); });
    c.addEventListener('input', (e) => { if (e.target.matches('[data-cmt]')) { txt = e.target.value; c.querySelector('.cm-ok').hidden = !txt.trim(); } else if (e.target.matches('[data-cme]')) txtEd = e.target.value; });
    c.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || !e.target.closest('.coms')) return; e.preventDefault(); if (e.target.matches('[data-cme]')) mudar(); else incluir(); desenhar(); corpo.querySelector('[data-cmt]')?.focus(); });
    return eu;
  };
  const eu = { html, desenhar, ligar, guardar }; return eu;
}
/** Janela só de comentários. No quadro, mostra também os últimos feitos no que está dentro dele. */
function verComentarios(id) {
  const D = donoDe(A.E, id); if (!D) return; const C = comentarios(id);
  const dentro = D[0] !== 'quadros' ? [] : A.E.comentarios.map((c) => [c, donoDe(A.E, c.de)]).filter(([c, d]) => d && c.de !== id && d[1].q === id).sort((a, b) => ((a[0].criado || '') < (b[0].criado || '') ? 1 : -1)).slice(0, 15);
  const el = abrirCamada(`<div class="so-cm">${C.html()}</div>${dentro.length ? `<div class="gr"><span class="rot">Últimos em ${{ visao: 'blocos', pagina: 'blocos', treino: 'exercícios', checkins: 'hábitos' }[D[1].m] || 'cartões'}</span><div class="lg-l">${dentro.map(([c, d]) => `<button type="button" class="item sozinho" data-dono="${esc(c.de)}"><span class="tx"><b>${esc(d[2])}</b><small>${esc(c.t.slice(0, 140))}</small></span><span class="vl">${diaCurto(isoDe(new Date(c.criado)))}</span></button>`).join('')}</div></div>` : ''}`, { titulo: D[0] === 'quadros' ? `Comentários · ${D[2]}` : D[2], aoFechar: () => C.guardar() });
  const corpo = el.querySelector('.fcorpo'); C.ligar(corpo); if (!comentariosDe(A.E, id).length && !dentro.length) focar(corpo, '[data-cmt]');
  corpo.addEventListener('click', (e) => { const b = e.target.closest('[data-dono]'); if (!b) return; fecharCamada(); setTimeout(() => abrirDono(b.dataset.dono), 60); });
}
function abrirDono(id) { const D = donoDe(A.E, id); if (!D) return; ({ itens: () => AC.abrir({ id }), blocos: () => (D[1].t === 'foto' ? verFoto(D[1]) : editarBloco(D[1])), quadros: () => verComentarios(id), exercicios: () => verExercicio(id), habitos: () => verHabito(id) })[D[0]](); }
const botaoComent = (q) => { const n = comentariosDe(A.E, q.id).length; return `<button class="ib ib-n" data-a="comentar" data-id="${esc(q.id)}" aria-label="Comentários do quadro${n ? `: ${n}` : ''}">${ic('idioma')}${n ? `<i>${n}</i>` : ''}</button>`; };
