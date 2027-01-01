// =====================================================================================
//  Notas: citar com [[ no texto, "citado em" e sugestões de ligação
//  No dado: [[ref|Nome]], com ref = q: i: h: x: b:. O nome na tela é o de agora; o guardado só vale se aquilo não existir mais. A ligação é o próprio texto: não se copia para liga
//  aponta(t) = tudo para onde um cartão aponta (ligações e citações), usado no mapa, no caminho e no "citado em"
//  Sugestão recusada fica no cartão: item.naoLiga = [ref]
// =====================================================================================
const RE_MN = /\[\[([qihxb]:[^|\]\s]+)\|([^\]|\n]+)\]\]/g; const mencoes = (t) => (t && t.includes('[[') ? [...String(t).matchAll(RE_MN)].map((m) => noDe(m[1])) : []);
const aponta = (t) => [...(t.liga || []).map(noDe), ...mencoes(t.txt)].filter(Boolean);
const COL_MN = { q: 'quadros', i: 'itens', h: 'habitos', x: 'exercicios', b: 'blocos' }; const achaMn = (ref) => A.E[COL_MN[ref[0]]]?.find((x) => x.id === ref.slice(2).split(':')[0]); const limpoMn = (n) => String(n || '').replace(/[[\]|\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90); const nomeMn = (ref, n) => limpoMn(achaMn(ref)?.nome) || n;
const mnHtml = (ref, n) => `<span class="mn${achaMn(ref) ? '' : ' sem'}" data-mn="${esc(ref)}" contenteditable="false">${esc(nomeMn(ref, n))}</span>`;
/** Para a página, que já transforma [Nome](ref) em botão. */
const mnPagina = (t) => String(t || '').replace(RE_MN, (_, r, n) => (r[0] === 'b' ? nomeMn(r, n) : `[${nomeMn(r, n)}](${r})`));

/** A lista que aparece ao digitar [[. */
const Mencao = {
  e: null, xs: [], k: 0, txt: '',
  trecho() { const s = getSelection(); const n = s.anchorNode; if (!this.e || !s.isCollapsed || n?.nodeType !== 3 || !this.e.contains(n)) return null; const m = n.data.slice(0, s.anchorOffset).match(/\[\[([^[\]\n]{0,50})$/); return m && { n, fim: s.anchorOffset, ini: s.anchorOffset - m[0].length, t: m[1].replace(/\u00a0/g, ' ') }; },
  achar(t) { const E = A.E; const b = norm(t).trim(); const tudo = [...E.quadros.map((q) => ['q', q, iconeQuadro(q), MODELOS[q.m].nome]), ...E.itens.map((i) => ['i', i, i.ic || 'nota', i.ok ? 'Concluído' : quadroDe(E, i.q)?.nome || 'Nota solta']), ...E.habitos.map((h) => ['h', h, h.ic, 'Hábito']), ...E.blocos.filter((x) => x.t === 'meta' && x.nome).map((x) => ['b', x, 'alvo', 'Meta'])].filter(([, x]) => !b || norm(x.nome).includes(b));
    const peso = ([k, x]) => (b && norm(x.nome).startsWith(b) ? 0 : 2) + (x.ok ? 4 : 0) + (k === 'q' && !b ? 1 : 0); const xs = tudo.sort((p, q) => peso(p) - peso(q) || ((p[1].upd || '') < (q[1].upd || '') ? 1 : -1)).slice(0, 7).map(([k, x, i, sub]) => ({ ref: `${k}:${x.id}`, nome: x.nome, ic: i, sub })); if (b.length > 1 && !tudo.some(([, x]) => norm(x.nome) === b)) xs.push({ novo: t.trim(), nome: `Criar a nota "${t.trim()}"`, ic: 'mais', sub: '' }); return xs; },
  ver(e) {
    this.e = e; const r = this.trecho(); if (!r) { this.fechar(); return; } if (r.t !== this.txt || !this.el) this.k = 0; this.txt = r.t; this.xs = this.achar(r.t); if (!this.xs.length) { this.fechar(); return; }
    if (!this.el?.isConnected) { fecharPop(); const el = document.createElement('div'); el.className = 'pop mn-pop'; el.setAttribute('role', 'listbox'); el.setAttribute('aria-label', 'Citar'); el.addEventListener('pointerdown', (ev) => ev.preventDefault()); el.addEventListener('mousedown', (ev) => ev.preventDefault()); el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (b) this.escolher(+b.dataset.i); }); document.body.appendChild(el); this.el = el; popAberto = el; }
    this.pinta(); const g = document.createRange(); g.setStart(r.n, r.ini); g.setEnd(r.n, r.fim); const c = [...g.getClientRects()].pop() || e.getBoundingClientRect(); const L = Math.min(320, innerWidth - 16); const el = this.el; el.style.width = `${L}px`; el.style.left = `${Math.max(8, Math.min(innerWidth - L - 8, c.left))}px`; const H = el.offsetHeight; const base = window.visualViewport ? Math.min(innerHeight, visualViewport.offsetTop + visualViewport.height) : innerHeight; el.style.top = `${c.bottom + H + 8 <= base || c.top < H + 8 ? Math.min(c.bottom + 4, Math.max(8, base - H - 4)) : c.top - H - 4}px`;
  },
  pinta() { this.el.innerHTML = this.xs.map((x, i) => `<button type="button" class="pop-op${i === this.k ? ' on' : ''}" role="option" aria-selected="${i === this.k}" data-i="${i}">${ic(x.ic)}<span><b>${esc(x.nome)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></button>`).join(''); this.el.children[this.k]?.scrollIntoView({ block: 'nearest' }); },
  fechar() { if (this.el) { if (popAberto === this.el) fecharPop(); this.el.remove(); this.el = null; } },
  escolher(i) {
    const x = this.xs[i]; const r = this.trecho(); const e = this.e; this.fechar(); if (!x || !r) return; let ref = x.ref; let nome = x.nome;
    if (x.novo) { const id = uid('N'); nome = x.novo; ref = `i:${id}`; alterar((E) => { E.itens.push({ id, nome, txt: '', lista: [], tags: [], d: null, q: null, c: null, ok: false, feito: null, ord: 0 }); }, null, { semDesenhar: true }); }
    Fita.antes(e); const g = document.createRange(); g.setStart(r.n, r.ini); g.setEnd(r.n, r.fim); g.deleteContents(); const m = document.createElement('span'); m.innerHTML = mnHtml(ref, nome); const el = m.firstChild; g.insertNode(el); const esp = document.createTextNode('\u00a0'); el.after(esp); getSelection().collapse(esp, 1); Fita.guarda(e, 'citar'); Fita.avisa(e);
  },
  /** O botão da barra de formatação: põe o [[ no cursor e abre a lista. */
  botao(e) { e.focus(); const s = getSelection(); if (!s.rangeCount || !e.contains(s.anchorNode)) Fita.ir(e, null); document.execCommand('insertText', false, '[['); this.ver(e); },
};
document.addEventListener('input', (ev) => { const e = ev.target; if (e.matches?.('[data-rico]') && (ev.inputType || Mencao.el)) Mencao.ver(e); });
window.addEventListener('keydown', (ev) => { if (!Mencao.el?.isConnected || ev.isComposing) return; const k = ev.key; if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(k) || ev.ctrlKey || ev.altKey || ev.metaKey) return; ev.preventDefault(); ev.stopImmediatePropagation(); if (k === 'Escape') Mencao.fechar(); else if (k[0] === 'A') { const n = Mencao.xs.length; Mencao.k = (Mencao.k + (k === 'ArrowDown' ? 1 : n - 1)) % n; Mencao.pinta(); } else Mencao.escolher(Mencao.k); }, true);
document.addEventListener('focusout', (ev) => { if (ev.target.matches?.('[data-rico]')) setTimeout(() => { if (document.activeElement !== Mencao.e) Mencao.fechar(); }, 120); });
document.addEventListener('click', async (ev) => { const b = ev.target.closest?.('[data-citar]'); if (b) { ev.preventDefault(); Mencao.botao(b.closest('.rc').querySelector('[data-rico]')); return; } const m = ev.target.closest?.('[data-rico] [data-mn]'); if (!m) return; ev.preventDefault(); const ref = m.dataset.mn; if (!achaMn(ref)) { toast('Isso não existe mais'); return; } while (pilha.length) { fecharCamada(); await new Promise((ok) => setTimeout(ok, 50)); } setTimeout(() => abrirRef(ref), 60); });

/** Quem aponta para isto: [{ref, nome, ic, sub}]. */
function citadoEm(E, ref) {
  const out = new Map(); for (const t of E.itens) if (`i:${t.id}` !== ref && aponta(t).includes(ref)) out.set(`i:${t.id}`, { ref: `i:${t.id}`, nome: t.nome, ic: t.ic || 'nota', sub: quadroDe(E, t.q)?.nome || 'Nota solta' });
  for (const b of E.blocos) { const q = quadroDe(E, b.q); if (!q || `q:${q.id}` === ref || !((b.ref && noDe(b.ref) === ref) || mencoes(b.txt).includes(ref))) continue; const r = b.t === 'meta' ? `b:${b.id}` : `q:${q.id}`; out.set(r, { ref: r, nome: b.t === 'meta' ? b.nome || q.nome : q.nome, ic: b.t === 'meta' ? 'alvo' : iconeQuadro(q), sub: b.t === 'meta' ? `Meta em ${q.nome}` : MODELOS[q.m].nome }); } return [...out.values()];
}
const campoCitado = (xs) => `<div class="gr" role="group" aria-label="Citado em"><span class="rot">Citado em</span>${xs.map((x) => `<div class="li-ed lg"><button type="button" class="lg-b" data-f="ctAbre" data-v="${esc(x.ref)}">${ic(x.ic)}<span>${esc(x.nome)}</span></button></div>`).join('')}</div>`;

// ------------------------------------------------------------------ sugestões de ligação
const SEM_ASSUNTO = new Set('para pela pelo pelas pelos como mais menos meus minha minhas meu cada todo toda todos todas entre sobre sem com que dos das nos nas uma uns umas isso este esta esse essa ainda depois antes quando onde muito pouco novo nova novos novas fazer feito ver dia dias mes meses semana semanas ano anos hoje amanha vez vezes primeiro primeira escolher definir comprar pagar montar criar rever revisar conferir decidir testar começar comecar colocar pensar saber quero preciso coisa coisas lista quadro cartao nota projeto parte tempo valor plano fechar abrir tudo nada bem melhor maior menor sobra seja sera estar ter ser ate algo alguem fixo fixa horario limite inicial final profissional geral simples rapido completo completa importante sessao consulta tratamento esperado emergencia janela'.split(' '));
/** Palavras que dizem o assunto. Sigla (FGTS, PLR) vale mesmo curta. */
function assuntos(t) { const s = semMarcas(t); const out = new Map(); for (const w of s.match(/[\p{L}\p{N}]+/gu) || []) { const n = norm(w).replace(/(oes|aes)$/, 'ao').replace(/([aeiou])s$/, '$1'); const sigla = /^[A-Z]{2,6}s?$/.test(w) && s !== s.toUpperCase(); if ((n.length < 4 && !sigla) || /^\d+$/.test(n) || SEM_ASSUNTO.has(n) || SEM_ASSUNTO.has(norm(w)) || (n.length > 4 && /[aei]r$/.test(n) && !sigla)) continue; /* verbo não diz o assunto */ if (!out.has(n)) out.set(n, { w, sigla }); } return out; }
/** Pares que falam do mesmo assunto e ainda não têm ligação: [{a: cartão, ref, nome, ic, sub, w}]. Palavra rara vale mais; muito comum não conta. Mesmo quadro fica de fora: já estão juntos. */
function sugerirLigas(E, max = 12) {
  const ts = E.itens.filter((t) => !t.ok); const S = new Map(ts.map((t) => [t.id, { no: assuntos(t.nome), tx: assuntos(t.txt) }])); const df = new Map(); for (const s of S.values()) for (const w of new Set([...s.no.keys(), ...s.tx.keys()])) df.set(w, (df.get(w) || 0) + 1); const lig = new Map(ts.map((t) => [t.id, new Set([...aponta(t), ...(t.dep || []).map((d) => `i:${d}`), ...(t.naoLiga || [])])])); const out = [];
  const nota = (ws) => ws.reduce((a, [w, x, forte]) => a + (x.sigla ? 1.6 : 1) * (forte ? 1 : 0.45) * (4 / (1 + df.get(w))), 0);
  for (let i = 0; i < ts.length; i++) {
    const a = ts[i]; const A1 = S.get(a.id);
    for (const q of E.quadros) { if (q.id === a.q || lig.get(a.id).has(`q:${q.id}`) || temBlocos(q) || ['checkins', 'retro', 'cv'].includes(q.m)) continue; const ws = [...assuntos(q.nome)].filter(([w]) => A1.no.has(w)).map(([w, x]) => [w, x, true]); if (ws.length && ws.length === assuntos(q.nome).size) out.push({ a, ref: `q:${q.id}`, nome: q.nome, ic: iconeQuadro(q), sub: 'Quadro', w: ws[0][1].w, p: 2.2 }); }
    for (let j = i + 1; j < ts.length; j++) { const b = ts[j]; if ((a.q && a.q === b.q) || lig.get(a.id).has(`i:${b.id}`) || lig.get(b.id).has(`i:${a.id}`)) continue; const B1 = S.get(b.id); const ws = [...new Set([...A1.no.keys(), ...A1.tx.keys()])].filter((w) => (B1.no.has(w) || B1.tx.has(w)) && (A1.no.has(w) || B1.no.has(w)) && df.get(w) <= 6).map((w) => [w, A1.no.get(w) || B1.no.get(w), A1.no.has(w) && B1.no.has(w)]); if (!ws.length) continue; const p = nota(ws); if (p >= 0.8) out.push({ a, ref: `i:${b.id}`, nome: b.nome, ic: b.ic || 'nota', sub: quadroDe(E, b.q)?.nome || 'Nota solta', w: ws.sort((x, y) => nota([y]) - nota([x]))[0][1].w, p }); }
  }
  const vezes = new Map(); return out.sort((x, y) => y.p - x.p).filter((x) => { const ks = [`i:${x.a.id}`, x.ref]; if (ks.some((k) => (vezes.get(k) || 0) >= (k[0] === 'q' ? 4 : 2))) return false; ks.forEach((k) => vezes.set(k, (vezes.get(k) || 0) + 1)); return true; }).slice(0, max);
}
function verSugestoes() {
  const el = abrirCamada('', { titulo: 'Ligações sugeridas' }); const c = el.querySelector('.fcorpo'); let xs = [];
  const pinta = () => { xs = sugerirLigas(A.E); c.innerHTML = xs.length ? `<p class="txt od-i">Falam do mesmo assunto e ainda não estão ligados.</p><div class="lista sg-l">${xs.map((x, i) => `<div class="item"><span class="tx"><b>${esc(x.a.nome)}</b><b class="sg-b">${ic('liga')} ${esc(x.nome)}</b><small>${esc(x.w)} · ${esc([...new Set([quadroDe(A.E, x.a.q)?.nome || 'Nota solta', x.ref[0] === 'q' ? 'o quadro' : x.sub])].join(' e '))}</small></span><span class="sg-x"><button type="button" class="btn" data-s="sim" data-i="${i}">Ligar</button><button type="button" class="ib" data-s="nao" data-i="${i}" aria-label="Não sugerir mais">${ic('fechar')}</button></span></div>`).join('')}</div>` : vazioHtml('Nenhuma ligação para sugerir agora.', '', 'liga'); }; pinta();
  c.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; const x = xs[+b.dataset.i]; const k = b.dataset.s === 'sim' ? 'liga' : 'naoLiga'; alterar((E) => { const t = E.itens.find((y) => y.id === x.a.id); t[k] = [...(t[k] || []), x.ref]; }, k === 'liga' ? 'Ligação criada' : 'Não sugiro mais'); pinta(); });
  A.redesenharJanela = pinta; el._aoFechar = () => { A.redesenharJanela = null; };
}
