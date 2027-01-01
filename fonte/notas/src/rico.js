// =====================================================================================
//  Notas: campo de texto com formatação (anotação do cartão e texto da página). Na tela aparece formatado; no dado fica texto simples com marcas:
//  **negrito**, *itálico*, "# " título, "- " lista e "1. " lista numerada, as mesmas que a IA, os modelos e a página já usam
//  O campo é data-k + data-rico: formulario() lê por valorCampo. Sem digitar nada, devolve o texto original, para abrir e fechar não contar como mudança
// =====================================================================================
const inlineMd = (t) => { const ms = []; return negritoMd(esc(t).replace(RE_MN, (_, r, n) => `\u0001${ms.push(mnHtml(r, n.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))) - 1}\u0001`)).replace(/\u0001(\d+)\u0001/g, (_, i) => ms[+i]); };
const negritoMd = (h) => h.replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '<b>$1</b>').replace(/(^|[\s(>])\*(?=[^\s*])([^*]*?[^\s*])\*(?=[\s.,;:!?)<]|$)/g, '$1<i>$2</i>');
/** Dois espaços antes de "- " ou "1. " descem um nível (até 3). O sub-item fica numa lista dentro da lista, como o navegador faz no Tab. */
function mdHtml(t) {
  const out = []; const pilhaL = []; const fecha = (n = 0) => { while (pilhaL.length > n) out.push(`</${pilhaL.pop()}>`); };
  for (const l of String(t || '').replace(/\r/g, '').split('\n')) { let m; if ((m = l.match(/^(\s*)(?:[-•]|(\d+)[.)])\s+(.*)$/))) { const k = m[2] ? 'ol' : 'ul'; const n = Math.min(Math.floor(m[1].replace(/\t/g, '  ').length / 2), pilhaL.length, 3) + 1; fecha(n); if (pilhaL.length === n && pilhaL[n - 1] !== k) fecha(n - 1); if (pilhaL.length < n) { out.push(`<${k}>`); pilhaL.push(k); } out.push(`<li>${inlineMd(m[3]) || '<br>'}</li>`); continue; } fecha(); if ((m = l.match(/^#{1,6}\s+(.*)$/))) out.push(`<h3>${inlineMd(m[1]) || '<br>'}</h3>`); else out.push(`<div>${inlineMd(l) || '<br>'}</div>`); }
  fecha(); return out.join('');
}
/** Uma ou duas linhas de amostra: sem as marcas de bloco e com o negrito. */
const mdCurto = (t) => inlineMd(String(t || '').replace(/^#{1,6}\s+/gm, '').replace(/^\s*-\s+/gm, '• ')); const semMarcas = (t) => String(t || '').replace(RE_MN, (_, r, n) => nomeMn(r, n)).replace(/^#{1,6}\s+/gm, '').replace(/^\s*-\s+/gm, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/(^|[\s(])\*([^\s*][^*]*?)\*(?=[\s.,;:!?)]|$)/g, '$1$2');
/** O que está no campo vira texto com marcas. */
function deRico(el) {
  const marca = (s, m) => { const a = s.match(/^(\s*)([\s\S]*?)(\s*)$/); return a[2] ? `${a[1]}${m}${a[2]}${m}${a[3]}` : s; };
  const linha = (n, b, i) => [...n.childNodes].map((x) => { if (x.nodeType === 3) return x.data.replace(/\u00a0/g, ' ').replace(/[\n\r]+/g, ' '); if (x.nodeType !== 1) return ''; if (x.dataset.mn) return `[[${x.dataset.mn}|${limpoMn(x.textContent) || 'item'}]]`; if (x.tagName === 'BR') return '\n'; const nb = !b && (/^(B|STRONG)$/.test(x.tagName) || +x.style.fontWeight >= 600 || x.style.fontWeight === 'bold'); const ni = !i && (/^(I|EM)$/.test(x.tagName) || x.style.fontStyle === 'italic'); let s = linha(x, b || nb, i || ni); if (ni) s = s.split('\n').map((y) => marca(y, '*')).join('\n'); if (nb) s = s.split('\n').map((y) => marca(y, '**')).join('\n'); return s; }).join('');
  const out = []; let solto = null; const BL = /^(DIV|P|H[1-6]|UL|OL|LI|BLOCKQUOTE|PRE)$/; const limpa = (s) => s.replace(/\n$/, ''); const fecha = () => { if (solto) { out.push(...limpa(linha(solto)).split('\n')); solto = null; } };
  const lista = (ul, n) => { let k = 1; for (const li of ul.children) { if (/^[UO]L$/.test(li.tagName)) { lista(li, n + 1); continue; } const c = li.cloneNode(true); c.querySelectorAll('ul, ol').forEach((x) => x.remove()); const s = limpa(linha(c)).replace(/\n/g, ' ').trim(); if (s) out.push(`${'  '.repeat(Math.min(3, n))}${ul.tagName === 'OL' ? `${k++}.` : '-'} ${s}`); for (const x of li.children) if (/^[UO]L$/.test(x.tagName)) lista(x, n + 1); } };
  const anda = (n) => { for (const x of [...n.childNodes]) { if (x.nodeType === 1 && BL.test(x.tagName)) { fecha(); if (/^[UO]L$/.test(x.tagName)) lista(x, 0); else if ([...x.children].some((y) => BL.test(y.tagName))) anda(x); else { const s = limpa(linha(x, /^H/.test(x.tagName))); if (/^H/.test(x.tagName)) { if (s.trim()) out.push(`# ${s.replace(/\n/g, ' ').trim()}`); } else out.push(...s.split('\n')); } } else { solto ||= document.createElement('div'); solto.appendChild(x.cloneNode(true)); } } fecha(); };
  anda(el); return out.map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\s+$/g, '');
}
const RICOS = new WeakMap(); const valorCampo = (i) => { if (i.dataset.rico === undefined) return i.value; const r = RICOS.get(i); return r && !r.sujo ? r.de : deRico(i); };
const BOTOES_RICO = [['bold', 'Negrito', '<b>N</b>'], ['italic', 'Itálico', '<i>I</i>'], ['h3', 'Título', '<b class="rc-t">T</b>'], ['insertUnorderedList', 'Lista', null, 'lista'], ['insertOrderedList', 'Lista numerada', '<span class="rc-n">1.</span>']];
const campoRico = (k, v, dica, rot) => `<div class="rc"><div class="inp rc-e${v ? '' : ' vz'}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(rot || dica)}" data-k="${k}" data-rico data-dica="${esc(dica)}" spellcheck="false">${v ? mdHtml(v) : ''}</div><button type="button" class="rc-x" data-escrever aria-label="Escrever em tela cheia">${ic('ampliar')}</button><div class="rc-b" role="toolbar" aria-label="Formatação">${BOTOES_RICO.map(([c, n, h, i]) => `<button type="button" data-rc="${c}" aria-label="${n}" aria-pressed="false">${h || ic(i)}</button>`).join('')}<button type="button" data-citar aria-label="Citar um cartão ou quadro">${ic('liga')}</button></div></div>`;
/** Depois de desenhar: guarda o texto original de cada campo. */
const prepararRicos = (corpo, ed) => corpo.querySelectorAll('[data-rico]').forEach((e) => { const o = e.dataset.k.split('.').reduce((a, k) => a?.[k], ed); RICOS.set(e, { de: o || '', sujo: false }); });
const Rico = {
  bloco(e) { const s = getSelection(); let n = s.anchorNode; if (!n || !e.contains(n) || n === e) return null; while (n.parentNode !== e) n = n.parentNode; return n; },
  estado(e) { const cx = e.closest('.rc'); if (!cx) return; const q = (c) => { try { return document.queryCommandState(c); } catch { return false; } }; const b = this.bloco(e); const h = b?.nodeType === 1 && /^H\d$/.test(b.tagName); for (const x of cx.querySelectorAll('[data-rc]')) { const on = x.dataset.rc === 'h3' ? h : x.dataset.rc === 'bold' ? q('bold') && !h : q(x.dataset.rc); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); } },
  fazer(e, c) { e.focus(); if (c === 'h3') { const b = this.bloco(e); document.execCommand('formatBlock', false, b?.nodeType === 1 && /^H\d$/.test(b.tagName) ? 'div' : 'h3'); } else document.execCommand(c); this.mudou(e); this.estado(e); },
  mudou(e) { const r = RICOS.get(e); if (r) r.sujo = true; e.classList.toggle('vz', !e.textContent.trim() && !e.querySelector('li, h3, br + br, div + div')); },
  /** "- ", "1. " e "# " no começo da linha, e **assim** no meio, formatam enquanto se escreve. */
  atalho(e) {
    const s = getSelection(); const n = s.anchorNode; if (!s.isCollapsed || n?.nodeType !== 3 || !e.contains(n)) return; const ate = n.data.slice(0, s.anchorOffset).replace(/\u00a0/g, ' '); const b = this.bloco(e); const inicio = b && (b === n || (b.textContent.startsWith(n.data) && !/^(UL|OL|H\d)$/.test(b.tagName || '')));
    const m = inicio && ate.match(/^(-|\*|1[.)]|#{1,3}) $/); if (m) { const r = document.createRange(); r.setStart(n, 0); r.setEnd(n, s.anchorOffset); s.removeAllRanges(); s.addRange(r); document.execCommand('delete'); if (m[1][0] === '#') document.execCommand('formatBlock', false, 'h3'); else document.execCommand(m[1][0] === '1' ? 'insertOrderedList' : 'insertUnorderedList'); return; }
    const g = ate.match(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/); if (g) { const r = document.createRange(); r.setStart(n, s.anchorOffset - g[0].length); r.setEnd(n, s.anchorOffset); s.removeAllRanges(); s.addRange(r); document.execCommand('insertHTML', false, `<b>${esc(g[1])}</b>`); if (document.queryCommandState('bold')) document.execCommand('bold'); }
  },
};
document.addEventListener('input', (ev) => { const e = ev.target; if (!e.matches?.('[data-rico]')) return; if (ev.inputType === 'insertText' && !ev.isComposing) Rico.atalho(e); Rico.mudou(e); }, true);
document.addEventListener('pointerdown', (ev) => { if (ev.target.closest?.('.rc-b')) ev.preventDefault(); }, true); document.addEventListener('mousedown', (ev) => { if (ev.target.closest?.('.rc-b')) ev.preventDefault(); }, true);
document.addEventListener('click', (ev) => { const b = ev.target.closest?.('[data-rc]'); if (!b) return; ev.preventDefault(); const e = b.closest('.rc').querySelector('[data-rico]'); Rico.fazer(e, b.dataset.rc); e.dispatchEvent(new Event('input', { bubbles: true })); });
document.addEventListener('selectionchange', () => { const e = document.activeElement; if (e?.matches?.('[data-rico]')) Rico.estado(e); });
document.addEventListener('focusin', (ev) => { if (ev.target.matches?.('[data-rico]')) { try { document.execCommand('defaultParagraphSeparator', false, 'div'); document.execCommand('styleWithCSS', false, false); } catch { /* */ } } });
document.addEventListener('paste', (ev) => { const e = ev.target.closest?.('[data-rico]'); if (!e) return; ev.preventDefault(); const t = ev.clipboardData?.getData('text/plain') || ''; if (!t) return; if (/\n|\*\*|^#{1,3} |^- /.test(t)) document.execCommand('insertHTML', false, mdHtml(t.trim())); else document.execCommand('insertText', false, t); Rico.mudou(e); });
document.addEventListener('drop', (ev) => { if (ev.target.closest?.('[data-rico]')) ev.preventDefault(); });

// ------------------------------------------------------------------ desfazer próprio e atalhos de teclado, no campo da janela e em tela cheia
/** Fotos do campo: o desfazer do navegador se perde quando o app muda o texto (mover linha, formatar enquanto escreve). Quem escreve sem parar fica num passo só. */
const Fita = {
  de: new WeakMap(), limpo: (e) => e.innerHTML.replace(/ class="(?:aqui)?"/g, ''),
  onde(e) { const s = getSelection(); if (!s.rangeCount || !e.contains(s.focusNode)) return null; const c = []; for (let n = s.focusNode; n !== e; n = n.parentNode) c.unshift([...n.parentNode.childNodes].indexOf(n)); return [c, s.focusOffset]; },
  ir(e, p) { let n = e; for (const i of p?.[0] || []) { if (!n.childNodes[i]) break; n = n.childNodes[i]; } if (!p) { while (n.lastChild && n.lastChild.nodeName !== 'BR') n = n.lastChild; } getSelection().collapse(n, p ? Math.min(p[1], n.nodeType === 3 ? n.length : n.childNodes.length) : n.nodeType === 3 ? n.length : 0); },
  antes(e) { if (!this.de.has(e)) this.de.set(e, { xs: [{ h: this.limpo(e), p: this.onde(e) }], i: 0, em: 0, tipo: '' }); },
  guarda(e, tipo) { const f = this.de.get(e); if (!f) { this.antes(e); return; } const h = this.limpo(e); if (h === f.xs[f.i].h) return; const t = Date.now(); f.xs.length = f.i + 1; const x = { h, p: this.onde(e) }; if (tipo === 'escreve' && f.tipo === tipo && t - f.em < 900 && f.i) f.xs[f.i] = x; else { f.xs.push(x); if (f.xs.length > 150) f.xs.shift(); f.i = f.xs.length - 1; } f.em = t; f.tipo = tipo; },
  passo(e, n) { const f = this.de.get(e); if (!f) return; if (f.i === f.xs.length - 1) this.guarda(e, 'x'); if (!f.xs[f.i + n]) return; f.i += n; f.tipo = ''; e.innerHTML = f.xs[f.i].h; this.ir(e, f.xs[f.i].p); this.avisa(e); },
  avisa(e) { Rico.mudou(e); Rico.estado(e); e.dispatchEvent(new Event('input', { bubbles: true })); },
};
document.addEventListener('beforeinput', (ev) => { const e = ev.target.closest?.('[data-rico]'); if (!e) return; if (ev.inputType === 'historyUndo' || ev.inputType === 'historyRedo') { ev.preventDefault(); Fita.passo(e, ev.inputType === 'historyUndo' ? -1 : 1); } else if (ev.inputType === 'formatUnderline') ev.preventDefault(); else Fita.antes(e); }, true); // sublinhado não existe no texto guardado: sumiria
document.addEventListener('input', (ev) => { const e = ev.target; if (e.matches?.('[data-rico]') && ev.inputType) Fita.guarda(e, /^(insertText|insertCompositionText|deleteContentBackward)$/.test(ev.inputType) ? 'escreve' : ev.inputType); });
/** A linha do cursor: o item da lista ou o parágrafo. */
const linhaRica = (e) => { let n = getSelection().focusNode; if (!n || !e.contains(n)) return null; while (n && n !== e && !(n.nodeType === 1 && (n.tagName === 'LI' || n.parentNode === e))) n = n.parentNode; return n === e ? null : n; };
const RicoTecla = {
  /** O DOM muda por fora do navegador; o cursor fica no mesmo ponto da linha. */
  mexe(e, fn) { Fita.antes(e); const s = getSelection(); const [n, o] = [s.focusNode, s.focusOffset]; const r = fn(); if (r === false) return; if (r !== 'pus' && e.contains(n)) s.collapse(n, o); Fita.guarda(e, 'mexe'); Fita.avisa(e); linhaRica(e)?.scrollIntoView({ block: 'nearest' }); },
  mover(e, d) { const l = linhaRica(e); if (!l) return; this.mexe(e, () => { const v = d < 0 ? l.previousElementSibling : l.nextElementSibling; if (!v) return false; if (d < 0) v.before(l); else v.after(l); }); },
  duplicar(e) { const l = linhaRica(e); if (l) this.mexe(e, () => { const c = l.cloneNode(true); l.after(c); }); },
  apagar(e) { const l = linhaRica(e); if (!l) return; Fita.antes(e); const v = l.nextElementSibling || l.previousElementSibling; const ul = l.parentNode; l.remove(); if (ul !== e && !ul.children.length) ul.remove(); if (!e.children.length) e.innerHTML = '<div><br></div>'; let n = v?.isConnected ? v : e.lastElementChild; while (n.firstChild && n.firstChild.nodeName !== 'BR') n = n.firstChild; getSelection().collapse(n, 0); Fita.guarda(e, 'mexe'); Fita.avisa(e); },
  /** Tab: na lista desce ou sobe um nível; no parágrafo, em tela cheia, recua a linha. Devolve falso quando a tecla é do navegador. */
  recuo(e, volta) {
    const l = linhaRica(e); if (l?.tagName === 'LI') { let n = 0; for (let x = l.parentNode; x !== e; x = x.parentNode) if (/^[UO]L$/.test(x.tagName)) n++; if (volta) { document.execCommand('outdent'); return true; } if (n > 3 || !l.previousElementSibling) return true; document.execCommand('indent'); return true; }
    if (!e.closest('.escrita')) return false; if (!volta) { document.execCommand('insertText', false, '\u2003\u2003'); return true; }
    if (l) this.mexe(e, () => { const w = document.createTreeWalker(l, 4); const t = w.nextNode(); const k = t?.data.match(/^\u2003{1,2}/)?.[0].length; if (!k) return false; const s = getSelection(); const o = s.focusNode === t ? Math.max(0, s.focusOffset - k) : -1; t.data = t.data.slice(k); if (o >= 0) s.collapse(t, o); return 'pus'; }); return true;
  },
};
/** [teclas, o que faz], na ordem da janela de atalhos. */
const ATALHOS_RICO = [['Ctrl B', 'Negrito'], ['Ctrl I', 'Itálico'], ['Ctrl Alt 1', 'Título'], ['Ctrl Alt 0', 'Texto normal'], ['Ctrl Shift 8', 'Lista'], ['Ctrl Shift 7', 'Lista numerada'], ['Tab', 'Recuar ou virar sub-item'], ['Shift Tab', 'Voltar o recuo'], ['Alt ↑ ↓', 'Mover a linha'], ['Shift Alt ↓', 'Duplicar a linha'], ['Ctrl Shift K', 'Apagar a linha'], ['Ctrl Z', 'Desfazer'], ['Ctrl Y', 'Refazer'], ['Ctrl S', 'Gravar agora'], ['Ctrl Enter', 'Abrir ou fechar a tela cheia'], ['[[', 'Citar um cartão ou quadro'], ['Ctrl /', 'Ver os atalhos'], ['Esc', 'Sair']];
document.addEventListener('keydown', (ev) => {
  const e = ev.target.closest?.('[data-rico]'); if (!e || ev.isComposing || ev.getModifierState?.('AltGraph')) return; const c = ev.ctrlKey || ev.metaKey; const k = ev.code; const usa = (fn) => { ev.preventDefault(); ev.stopImmediatePropagation(); fn(); }; const cheia = !!e.closest('.escrita');
  if (k === 'Tab' && !c && !ev.altKey) { if (cheia || linhaRica(e)?.tagName === 'LI') usa(() => RicoTecla.recuo(e, ev.shiftKey)); return; }
  if (ev.altKey && !c && (k === 'ArrowUp' || k === 'ArrowDown')) { usa(() => (ev.shiftKey ? RicoTecla.duplicar(e) : RicoTecla.mover(e, k === 'ArrowUp' ? -1 : 1))); return; }
  if (!c) return; const h = Rico.bloco(e)?.tagName === 'H3';
  if (ev.altKey) { if (/^(Digit|Numpad)1$/.test(k)) usa(() => Rico.fazer(e, 'h3')); else if (/^(Digit|Numpad)0$/.test(k)) usa(() => { if (h) Rico.fazer(e, 'h3'); }); return; }
  const letra = ev.key.toLowerCase(); if (letra === 'z') usa(() => Fita.passo(e, ev.shiftKey ? 1 : -1)); else if (letra === 'y') usa(() => Fita.passo(e, 1)); else if (letra === 'u') usa(() => {});
  else if (ev.shiftKey && k === 'Digit8') usa(() => Rico.fazer(e, 'insertUnorderedList')); else if (ev.shiftKey && k === 'Digit7') usa(() => Rico.fazer(e, 'insertOrderedList')); else if (ev.shiftKey && letra === 'k') usa(() => RicoTecla.apagar(e));
  else if (letra === 's' && !ev.shiftKey) usa(() => { if (cheia) Escrita.gravar?.(); else A.salvarAberto?.(); toast('Gravado'); }); else if (ev.key === 'Enter') usa(() => { if (cheia) fecharCamada(); else if (e.closest('.rc').querySelector('[data-escrever]')) Escrita.abrir(e); });
}, true);
