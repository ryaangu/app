// =====================================================================================
//  Notas: o que já existia no Finanças: botão de voltar com o mesmo ponto da tela, desfazer e refazer, atalhos de teclado e seleção de vários cartões
// =====================================================================================
const Caminho = (() => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; const passo = () => window.navigation?.currentEntry?.index; let trilha = []; let raiz = false; let aqui = { hash: location.hash || '#hoje', i: passo(), y: 0 }; const el = document.createElement('div'); el.className = 'volta-mod'; el.innerHTML = `<button type="button">${ic('voltar')}<span></span></button>`;
  const nome = (h) => { const r = h.slice(1); return (r.startsWith('q-') && quadroDe(A.E, r.slice(2))?.nome) || { hoje: 'Hoje', quadros: 'Quadros', notas: 'Notas', buscar: 'Buscar', calendario: 'Calendário', arquivo: 'Arquivo' }[r] || 'Hoje'; };
  const vale = () => { trilha = trilha.filter((t) => !t.hash.startsWith('#q-') || quadroDe(A.E, t.hash.slice(3))); return trilha.at(-1); };
  const desenhar = () => { const t = A.E && vale(); if (t && !A.sel) { el.querySelector('span').textContent = nome(t.hash); el.firstChild.setAttribute('aria-label', `Voltar para ${nome(t.hash)}`); if (!el.isConnected) document.body.appendChild(el); } else el.remove(); document.body.classList.toggle('com-volta-mod', !!t && !A.sel); };
  /** Troca de tela: andou para a frente guarda de onde veio; voltou, tira. Barra e lateral começam um caminho novo. */
  const trocou = () => {
    const hash = location.hash || '#hoje'; if (hash === aqui.hash) return null; const i = passo(); const t = trilha.at(-1); const voltou = i !== undefined && aqui.i !== undefined ? i < aqui.i : t?.hash === hash; let y = 0;
    if (voltou) { while (trilha.length) { const x = trilha.pop(); if (x.hash === hash) { y = x.y; break; } } } else if (raiz) trilha = []; else trilha.push(aqui); raiz = false; aqui = { hash, i, y }; return y;
  };
  const voltar = () => { const t = vale(); if (!t) { location.hash = 'quadros'; return; } if (passo() !== undefined && aqui.i - t.i === 1) history.back(); else if (passo() !== undefined && t.i !== undefined && t.i < aqui.i) history.go(t.i - aqui.i); else { trilha.pop(); raiz = false; const y = t.y; aqui = { hash: t.hash, i: undefined, y }; location.hash = t.hash.slice(1); render(); scrollTo(0, y); } };
  el.addEventListener('click', voltar); window.addEventListener('scroll', () => { if (!pilha.length && (location.hash || '#hoje') === aqui.hash) aqui.y = scrollY; }, { passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest?.('.barra a, .lateral a[href^="#"]')) { raiz = true; setTimeout(() => { raiz = false; }, 500); } }, true);
  return { trocou, desenhar, voltar, tem: () => !!vale() };
})();
// ------------------------------------------------------------------ desfazer e refazer (os últimos 40 passos deste aparelho)
const Passos = {
  feitos: [], desfeitos: [], anotar(dif, msg, refez) { if (refez === false) this.desfeitos.push({ dif, msg: this.msg || msg }); else { this.feitos.push({ dif, msg: this.msg || msg || 'mudança' }); if (refez === undefined) this.desfeitos = []; } if (this.feitos.length > 40) this.feitos.shift(); },
  ir(refazer) { const x = (refazer ? this.desfeitos : this.feitos).pop(); if (!x) { toast(refazer ? 'Nada para refazer' : 'Nada para desfazer'); return; } this.msg = x.msg; desfazer(x.dif, refazer); this.msg = null; },
};
const itensPassos = () => { const u = Passos.feitos.at(-1); const r = Passos.desfeitos.at(-1); const c = (m) => (m.length > 26 ? `${m.slice(0, 25)}…` : m); return [...(u ? [[`Desfazer: ${c(u.msg)}`, IC.desfaz, () => Passos.ir(false)]] : []), ...(r ? [[`Refazer: ${c(r.msg)}`, IC.refaz, () => Passos.ir(true)]] : [])]; };
document.addEventListener('keydown', (e) => {
  if (pilha.length || A.pegando || e.target.closest?.('input, textarea, [contenteditable="true"]')) return; const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); Passos.ir(e.shiftKey); } else if (k === 'y') { e.preventDefault(); Passos.ir(true); } return; } if (e.altKey) return;
  if (e.key === 'Escape' && A.sel) { Varios.sair(); return; } const f = { n: () => AC.adicionar({}), '/': () => { location.hash = 'buscar'; setTimeout(() => document.getElementById('busca')?.focus(), 80); }, h: () => { location.hash = 'hoje'; }, q: () => { location.hash = 'quadros'; }, c: () => { location.hash = 'calendario'; } }[k]; if (f) { e.preventDefault(); f(); }
});
// ------------------------------------------------------------------ vários cartões de uma vez
const Varios = {
  entrar(id) { document.querySelector('.toast')?.remove(); fecharPop(); A.sel = new Set(id ? [id] : []); if (!history.state?.camada) history.pushState({ camada: true }, ''); render(); },
  sair(peloVoltar) { if (!A.sel) return; A.sel = null; render(); if (peloVoltar !== true && !pilha.length && history.state?.camada) { ignorarPop++; history.back(); } },
  barra() {
    document.querySelector('.sel-barra')?.remove(); document.body.classList.toggle('com-sel', !!A.sel); if (!A.sel) return; const n = [...A.sel].filter((id) => A.E.itens.some((x) => x.id === id)).length; const b = (k, i, r, cls = '') => `<button type="button" data-s="${k}" class="${cls}" ${n ? '' : 'disabled'}>${ic(i)}<span>${r}</span></button>`; const el = document.createElement('div'); el.className = 'sel-barra'; el.setAttribute('role', 'toolbar');
    el.innerHTML = `<div class="sel-t"><b>${n ? `${n} ${n === 1 ? 'selecionado' : 'selecionados'}` : 'Toque nos cartões'}</b><button type="button" class="link" data-s="todos">Todos</button><button type="button" class="ib" data-s="sair" aria-label="Sair da seleção">${ic('fechar')}</button></div><div class="sel-a">${b('concluir', 'ok', 'concluir')}${b('mover', 'quadros', 'mover')}${b('data', 'cal', 'data')}${b('tag', 'etiqueta', 'tag')}${b('arquivar', 'guardar', 'arquivar')}${b('excluir', 'lixo', 'excluir', 'neg')}</div>`; document.body.appendChild(el);
    el.onclick = (e) => { const k = e.target.closest('[data-s]')?.dataset.s; if (k) this.fazer(k, e.target.closest('[data-s]')); };
  },
  fazer(k, bt) {
    const ids = [...A.sel]; const S = new Set(ids); const muda = (fn, msg) => { this.sair(); alterar((E) => { for (const x of E.itens) if (S.has(x.id)) fn(E, x); }, msg); }; const q = (n) => plural(n, 'cartão', 'cartões'); if (k === 'sair') { this.sair(); return; }
    if (k === 'todos') { const xs = [...document.querySelectorAll('#raiz [data-cartao], #raiz .nota[data-id], #raiz .item [data-a=abrir]')].map((x) => x.dataset.cartao || x.dataset.id); const tudo = xs.every((i) => A.sel.has(i)); A.sel = new Set(tudo ? [] : xs); render(); } else if (k === 'concluir') muda((E, x) => concluir(E, x, true), `${q(ids.length)} concluído${ids.length > 1 ? 's' : ''}`); else if (k === 'arquivar') { this.sair(); guardarCartoes(ids); } else if (k === 'excluir') { this.sair(); alterar((E) => { E.itens = E.itens.filter((x) => !S.has(x.id)); }, `${q(ids.length)} excluído${ids.length > 1 ? 's' : ''}`); } else if (k === 'data') abrirCalendario(bt, null, (d) => muda((_, x) => { x.d = d; }, `Data: ${diaCurto(d)}`)); else if (k === 'mover' || k === 'tag') {
      const ed = { q: null, tags: [] }; const f = formulario(k === 'mover' ? `Mover ${q(ids.length)}` : 'Pôr tag', ed, () => (k === 'mover' ? `<div class="lg-l">${[['', 'Nenhum quadro', 'nota'], ...A.E.quadros.filter((x) => !SEM_CARTAO.includes(x.m)).sort(porOrd).map((x) => [x.id, x.nome, iconeQuadro(x)])].map((o) => `<button type="button" class="item sozinho" data-f="vai" data-v="${esc(o[0])}"><span class="bol">${ic(o[2])}</span><span class="tx"><b>${esc(o[1])}</b></span></button>`).join('')}</div>` : `${campoTags(ed)}<div class="pe"><button type="button" class="btn pri largo" data-f="ok">Pôr em ${q(ids.length)}</button></div>`), { mudar: { ...mudarTags(ed, () => f),
        vai: (v) => { fecharCamada(); setTimeout(() => muda((E, x) => { const Q = quadroDe(E, v); if (x.q === (v || null)) return; moverCartao(E, x, v || null, Q?.cols[0]?.id || null); x.ord = proxOrd(E.itens.filter((y) => y !== x && y.q === x.q && y.c === x.c)); }, v ? `Movido para ${quadroDe(A.E, v).nome}` : 'Tirado do quadro'), 60); return false; }, ok: () => { juntarTag(ed); const ts = [...ed.tags]; fecharCamada(); if (ts.length) setTimeout(() => muda((_, x) => { x.tags = [...new Set([...(x.tags || []), ...ts])]; }, 'Tag adicionada'), 60); return false; } } });
    }
  },
};
document.addEventListener('click', (e) => { if (!A.sel || pilha.length) return; const x = e.target.closest?.('#raiz [data-cartao], #raiz .nota, #raiz .item'); if (!x) return; const id = x.dataset.cartao || (x.matches('.nota') ? x.dataset.id : x.querySelector('[data-a=abrir]')?.dataset.id); if (!id) return; e.preventDefault(); e.stopImmediatePropagation(); if (A.sel.has(id)) A.sel.delete(id); else A.sel.add(id); render(); }, true);
