// Nada padrão do navegador (vale para a casa, o Finanças e o Notas): menu do botão direito em textos e módulos, avisos de campo obrigatório e dicas.
(() => {
  const I = { recortar: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5L20 17M8 16.5L20 7"/>', copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', colar: '<path d="M9 4h6v3H9z"/><path d="M9 5H6v15h12V5h-3"/>', tudo: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 12h8"/>', abrir: '<path d="M5 12h14M13 6l6 6-6 6"/>', aba: '<path d="M13 5h6v6M19 5l-8 8M10 6H5v13h13v-5"/>' };
  const seguro = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const avisar = (m) => { if (typeof toast === 'function') toast(m); };
  let menu = null; let dono = null; let abertoEm = 0;
  const fechar = (devolver) => { if (!menu) return; menu.remove(); menu = null; if (devolver) dono?.focus?.(); };
  /** Menu do app no ponto do clique. itens: [rótulo, desenho do ícone, ação, 'perigo'?] ou null (linha). */
  window.menuHub = (itens, x, y, { manterFoco } = {}) => {
    fechar(); const xs = itens.filter((v, i, a) => v || (i && i < a.length - 1 && a[i - 1])); if (!xs.some(Boolean)) return;
    dono = document.activeElement; const el = document.createElement('div'); el.className = 'mhub'; el.setAttribute('role', 'menu');
    el.innerHTML = xs.map((v, i) => (v ? `<button type="button" role="menuitem" data-i="${i}" class="${v[3] || ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${v[1] || ''}</svg><span>${seguro(v[0])}</span></button>` : '<hr>')).join('');
    document.body.appendChild(el); menu = el; abertoEm = Date.now();
    el.style.left = `${Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 8))}px`; el.style.top = `${Math.max(8, Math.min(y, innerHeight - el.offsetHeight - 8))}px`;
    if (manterFoco) el.addEventListener('mousedown', (e) => e.preventDefault()); else el.querySelector('button').focus({ preventScroll: true });
    el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-i]'); if (!b) return; fechar(); xs[+b.dataset.i][2](); });
  };
  document.addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target)) fechar(); }, true);
  document.addEventListener('scroll', (e) => { if (menu && !menu.contains(e.target) && Date.now() - abertoEm > 400) fechar(); }, true);
  window.addEventListener('blur', () => fechar()); window.addEventListener('resize', () => fechar());
  document.addEventListener('keydown', (e) => {
    if (!menu) return; const bs = [...menu.querySelectorAll('button')]; const i = bs.indexOf(document.activeElement);
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); fechar(true); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); bs[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + bs.length) % bs.length].focus(); }
  }, true);

  document.addEventListener('contextmenu', (e) => {
    const t = e.target; if (menu?.contains(t)) { e.preventDefault(); return; }
    const usar = () => { e.preventDefault(); e.stopImmediatePropagation(); esconder(); }; const cmd = (c, v) => document.execCommand(c, false, v);
    const campo = t.closest('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=date]), textarea, [contenteditable="true"]');
    if (campo) {
      if (e.pointerType === 'touch') { e.stopImmediatePropagation(); return; } // no celular, segurar no texto é o jeito de selecionar
      usar(); if (document.activeElement !== campo) campo.focus();
      let tem = true; try { if (campo.selectionStart !== null && campo.selectionStart === campo.selectionEnd) tem = false; } catch { /* tipo sem seleção */ }
      const colar = async () => { let v; try { v = await navigator.clipboard.readText(); } catch { avisar('Use Ctrl+V para colar'); return; } campo.focus(); if (v) cmd('insertText', v); };
      const trava = campo.readOnly || campo.disabled;
      window.menuHub([...(tem && !trava ? [['Recortar', I.recortar, () => { campo.focus(); cmd('cut'); }]] : []), ...(tem ? [['Copiar', I.copiar, () => { campo.focus(); cmd('copy'); }]] : []), ...(trava ? [] : [['Colar', I.colar, colar]]), ...(campo.value === '' ? [] : [['Selecionar tudo', I.tudo, () => { campo.focus(); if (campo.select) campo.select(); else cmd('selectAll'); }]])], e.clientX, e.clientY, { manterFoco: true });
      return;
    }
    const sel = getSelection(); if (e.pointerType !== 'touch' && String(sel).trim() && sel.containsNode(t, true)) { usar(); window.menuHub([['Copiar', I.copiar, () => cmd('copy')]], e.clientX, e.clientY, { manterFoco: true }); return; }
    const a = t.closest('.hub-deck a, .mod'); if (a) { usar(); window.menuHub([['Abrir', I.abrir, () => location.assign(a.href)], ['Abrir em outra aba', I.aba, () => open(a.href, '_blank', 'noopener')]], e.clientX, e.clientY); return; }
    if (t.closest('.hub')) usar();
  }, true);

  // campo obrigatório ou fora do limite: aviso do app no lugar do balão do navegador (só o primeiro campo com problema)
  let avisou = 0;
  document.addEventListener('invalid', (e) => {
    e.preventDefault(); if (Date.now() - avisou < 100) return; avisou = Date.now(); const c = e.target; const v = c.validity; c.focus();
    const l = c.closest('label'); const nome = (c.getAttribute('aria-label') || (l && ([...l.childNodes].find((n) => n.textContent.trim() && !n.contains(c))?.textContent)) || c.placeholder || '').trim().replace(/[:*]\s*$/, '');
    avisar(`${nome ? nome + ': ' : ''}${v.valueMissing ? 'preencha este campo' : v.rangeUnderflow ? `o mínimo é ${c.min}` : v.rangeOverflow ? `o máximo é ${c.max}` : 'valor inválido'}`);
  }, true);
  // sem sugestões do navegador (valores já digitados, cartões, endereços) em nenhum campo nem formulário
  const semSugestao = (r) => { for (const c of r.querySelectorAll('input:not([autocomplete="off"]), textarea:not([autocomplete="off"]), form:not([autocomplete="off"])')) c.setAttribute('autocomplete', 'off'); };
  semSugestao(document); new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) semSugestao(n.parentNode || n); }).observe(document.documentElement, { childList: true, subtree: true });
  // links e imagens não viram "fantasma" ao arrastar
  document.addEventListener('dragstart', (e) => { if (!e.target.closest?.('[draggable="true"]')) e.preventDefault(); });

  // dicas dos botões só com ícone (o Finanças já tem as dele)
  let dica = null; let de = null; let tm = null; const esconder = () => { clearTimeout(tm); dica?.remove(); dica = null; de = null; };
  document.addEventListener('mouseover', (e) => {
    if (typeof esconderDica === 'function') return; const b = e.target.closest?.('[title], .ib[aria-label], [data-dica]'); if (!b || b === de) return; esconder(); de = b;
    if (b.title) { b.dataset.dica = b.title; b.removeAttribute('title'); }
    tm = setTimeout(() => { if (!b.isConnected) return; dica = document.createElement('div'); dica.className = 'dica-pop'; dica.textContent = b.dataset.dica || b.getAttribute('aria-label'); document.body.appendChild(dica);
      const r = b.getBoundingClientRect(); let y = r.top - dica.offsetHeight - 8; if (y < 8) y = r.bottom + 8; dica.style.top = `${y}px`; dica.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - dica.offsetWidth / 2, innerWidth - dica.offsetWidth - 8))}px`; }, 350);
  });
  document.addEventListener('mouseout', (e) => { if (de && !de.contains(e.relatedTarget)) esconder(); });
  for (const t of ['scroll', 'mousedown', 'keydown']) document.addEventListener(t, esconder, true);
})();
