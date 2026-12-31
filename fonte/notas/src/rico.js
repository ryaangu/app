// =====================================================================================
//  Notas: campo de texto com formatação (anotação do cartão e texto da página). Na tela aparece formatado; no dado fica texto simples com marcas:
//  **negrito**, *itálico*, "# " título, "- " lista e "1. " lista numerada, as mesmas que a IA, os modelos e a página já usam
//  O campo é data-k + data-rico: formulario() lê por valorCampo. Sem digitar nada, devolve o texto original, para abrir e fechar não contar como mudança
// =====================================================================================
const inlineMd = (t) => esc(t).replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '<b>$1</b>').replace(/(^|[\s(>])\*(?=[^\s*])([^*]*?[^\s*])\*(?=[\s.,;:!?)<]|$)/g, '$1<i>$2</i>');
function mdHtml(t) {
  const out = []; let lista = null; const fecha = () => { if (lista) { out.push(`</${lista}>`); lista = null; } };
  for (const l of String(t || '').replace(/\r/g, '').split('\n')) { let m; if ((m = l.match(/^\s*(?:[-•]|(\d+)[.)])\s+(.*)$/))) { const k = m[1] ? 'ol' : 'ul'; if (lista !== k) { fecha(); out.push(`<${k}>`); lista = k; } out.push(`<li>${inlineMd(m[2]) || '<br>'}</li>`); continue; } fecha(); if ((m = l.match(/^#{1,6}\s+(.*)$/))) out.push(`<h3>${inlineMd(m[1]) || '<br>'}</h3>`); else out.push(`<div>${inlineMd(l) || '<br>'}</div>`); }
  fecha(); return out.join('');
}
/** Uma ou duas linhas de amostra: sem as marcas de bloco e com o negrito. */
const mdCurto = (t) => inlineMd(String(t || '').replace(/^#{1,6}\s+/gm, '').replace(/^\s*-\s+/gm, '• ')); const semMarcas = (t) => String(t || '').replace(/^#{1,6}\s+/gm, '').replace(/^\s*-\s+/gm, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/(^|[\s(])\*([^\s*][^*]*?)\*(?=[\s.,;:!?)]|$)/g, '$1$2');
/** O que está no campo vira texto com marcas. */
function deRico(el) {
  const marca = (s, m) => { const a = s.match(/^(\s*)([\s\S]*?)(\s*)$/); return a[2] ? `${a[1]}${m}${a[2]}${m}${a[3]}` : s; };
  const linha = (n, b, i) => [...n.childNodes].map((x) => { if (x.nodeType === 3) return x.data.replace(/\u00a0/g, ' ').replace(/[\n\r]+/g, ' '); if (x.nodeType !== 1) return ''; if (x.tagName === 'BR') return '\n'; const nb = !b && (/^(B|STRONG)$/.test(x.tagName) || +x.style.fontWeight >= 600 || x.style.fontWeight === 'bold'); const ni = !i && (/^(I|EM)$/.test(x.tagName) || x.style.fontStyle === 'italic'); let s = linha(x, b || nb, i || ni); if (ni) s = s.split('\n').map((y) => marca(y, '*')).join('\n'); if (nb) s = s.split('\n').map((y) => marca(y, '**')).join('\n'); return s; }).join('');
  const out = []; let solto = null; const BL = /^(DIV|P|H[1-6]|UL|OL|LI|BLOCKQUOTE|PRE)$/; const limpa = (s) => s.replace(/\n$/, ''); const fecha = () => { if (solto) { out.push(...limpa(linha(solto)).split('\n')); solto = null; } };
  const anda = (n) => { for (const x of [...n.childNodes]) { if (x.nodeType === 1 && BL.test(x.tagName)) { fecha(); if (/^[UO]L$/.test(x.tagName)) { let k = 1; for (const li of x.children) { if (/^[UO]L$/.test(li.tagName)) { const d = document.createElement('div'); d.appendChild(li.cloneNode(true)); anda(d); continue; } const s = limpa(linha(li)).replace(/\n/g, ' ').trim(); if (s) out.push(`${x.tagName === 'OL' ? `${k++}.` : '-'} ${s}`); } } else if ([...x.children].some((y) => BL.test(y.tagName))) anda(x); else { const s = limpa(linha(x, /^H/.test(x.tagName))); if (/^H/.test(x.tagName)) { if (s.trim()) out.push(`# ${s.replace(/\n/g, ' ').trim()}`); } else out.push(...s.split('\n')); } } else { solto ||= document.createElement('div'); solto.appendChild(x.cloneNode(true)); } } fecha(); };
  anda(el); return out.map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const RICOS = new WeakMap(); const valorCampo = (i) => { if (i.dataset.rico === undefined) return i.value; const r = RICOS.get(i); return r && !r.sujo ? r.de : deRico(i); };
const BOTOES_RICO = [['bold', 'Negrito', '<b>N</b>'], ['italic', 'Itálico', '<i>I</i>'], ['h3', 'Título', '<b class="rc-t">T</b>'], ['insertUnorderedList', 'Lista', null, 'lista'], ['insertOrderedList', 'Lista numerada', '<span class="rc-n">1.</span>']];
const campoRico = (k, v, dica, rot) => `<div class="rc"><div class="inp rc-e${v ? '' : ' vz'}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(rot || dica)}" data-k="${k}" data-rico data-dica="${esc(dica)}" spellcheck="false">${v ? mdHtml(v) : ''}</div><button type="button" class="rc-x" data-escrever aria-label="Escrever em tela cheia">${ic('ampliar')}</button><div class="rc-b" role="toolbar" aria-label="Formatação">${BOTOES_RICO.map(([c, n, h, i]) => `<button type="button" data-rc="${c}" aria-label="${n}" aria-pressed="false">${h || ic(i)}</button>`).join('')}</div></div>`;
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
