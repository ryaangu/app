// =====================================================================================
//  Teclado de valores com calculadora (só em tela de toque). O campo mostra sempre o resultado; a conta aparece na faixa de cima.
//  "conta" alterna números e operações: ['120', '+', '45,90', '×', '2']. Um número pode terminar em %.
// =====================================================================================
const Teclado = (() => {
  const OPS = '+−×÷';
  const ehOp = (x) => typeof x === 'string' && x.length === 1 && OPS.includes(x);
  const num = (s) => Number(s.replace('%', '').replace(',', '.'));
  /** Multiplicação e divisão antes; "200 + 10%" soma 10% de 200, como nas calculadoras. null = vazio; NaN = conta impossível. */
  function calcular(conta) {
    const c = conta.slice(); while (c.length && (ehOp(c[c.length - 1]) || c[c.length - 1] === '-')) c.pop();
    if (!c.length) return null;
    let total = 0; let sinal = 1; let termo = null;
    for (let i = 0; i < c.length; i += 2) {
      const op = i ? c[i - 1] : null; let v = num(c[i]); const pct = c[i].endsWith('%');
      if (op === '×' || op === '÷') { if (pct) v /= 100; if (op === '÷' && v === 0) return NaN; termo = op === '×' ? termo * v : termo / v; continue; }
      if (op) { total += sinal * termo; sinal = op === '+' ? 1 : -1; }
      termo = pct ? (op && c[i + 1] !== '×' && c[i + 1] !== '÷' ? total * v / 100 : v / 100) : v;
    }
    const r = total + sinal * termo; return Math.sign(r) * Math.round((Math.abs(r) + 1e-9) * 100) / 100 || 0;
  }
  const mostrar = (s) => { const neg = s.startsWith('-'); const [int, dec] = s.replace(/[-%]/g, '').split(','); return (neg ? '−' : '') + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec !== undefined ? ',' + dec : '') + (s.endsWith('%') ? '%' : ''); };

  let el = null; let dono = null; let conta = []; let novo = false; let mudou = false; let meu = false; let rep = null; let fecha = null;
  const simples = () => dono?.type === 'number';
  const temConta = () => conta.length > 1 || (conta[0] || '').endsWith('%');
  const deValor = (v) => { const n = lerNumero(v); return Number.isFinite(n) && n !== 0 ? [String(Math.round(n * 100) / 100).replace('.', ',')] : []; };

  function escrever() {
    const r = calcular(conta); let v = '';
    if (temConta()) v = r === null || Number.isNaN(r) ? '' : fmtNum.format(r); else if (conta.length) v = simples() ? conta[0] : mascaraValor(conta[0]);
    const antes = dono;
    if (dono.value !== v) { mudou = true; meu = true; dono.value = v; dono.dispatchEvent(new Event('input', { bubbles: true })); meu = false; }
    if (!antes.isConnected) { fechar(); return; }
    try { dono.setSelectionRange(v.length, v.length); } catch { /* campo numérico */ }
    desenhar(r);
  }
  function desenhar(r = calcular(conta)) {
    dono.classList.toggle('calc-novo', novo && !!dono.value);
    const l = dono.closest('label'); const rot = dono.getAttribute('aria-label') || l?.querySelector('.rot, span')?.textContent || (l && [...l.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())?.textContent) || 'Valor';
    const f = el.querySelector('.tec-faixa');
    f.innerHTML = temConta() ? `<span class="tec-conta">${conta.map((x) => (ehOp(x) ? ` <i>${x}</i> ` : mostrar(x))).join('')}</span><b>${Number.isNaN(r) ? 'não dá para dividir por zero' : r === null ? '' : `= ${brl(r)}`}</b>` : `<span class="tec-rot">${esc(rot.trim())}</span>`;
    const c = f.querySelector('.tec-conta'); if (c) c.scrollLeft = c.scrollWidth;
  }
  function tecla(k) {
    if (!dono) return; const i = conta.length - 1; const at = conta[i]; const naConta = at !== undefined && !ehOp(at);
    if (k === 'ok') { fechar(); return; }
    if (k === 'c') conta = [];
    else if (k === 'apagar') { if (naConta && at.length > 1) conta[i] = at.slice(0, -1); else conta.pop(); }
    else if (OPS.includes(k)) {
      if (at === undefined) { if (k === '−') conta = ['-']; } else if (at === '-') return; else if (ehOp(at)) conta[i] = k; else { conta[i] = at.replace(/,$/, ''); conta.push(k); }
    } else if (k === '%') { if (!naConta || at === '-' || at.endsWith('%')) return; conta[i] = at.replace(/,$/, '') + '%'; }
    else {
      if (novo) conta = []; const j = conta.length - 1; let x = conta[j]; const vazio = x === undefined || ehOp(x); if (vazio) x = ''; if (x.endsWith('%')) return;
      const casas = conta.length > 1 && '×÷'.includes(conta[vazio ? j : j - 1]) ? 4 : 2; // "40 × 0,375"
      for (const d of k) {
        if (d === ',') { if (!x.includes(',')) x = (/\d/.test(x) ? x : x + '0') + ','; } else if (x.includes(',')) { if (x.split(',')[1].length < casas) x += d; } else if (x.replace('-', '').length < 9) x = x.replace(/^(-?)0$/, '$1') + d;
      }
      if (vazio) conta.push(x); else conta[j] = x;
    }
    novo = false; escrever();
  }
  function montar() {
    const t = (k, r, c = '', a = '') => `<button type="button" tabindex="-1" data-k="${k}" class="${c}"${a ? ` aria-label="${a}"` : ''}>${r}</button>`; const n = (ks) => [...ks].map((k) => t(k, k)).join('');
    const ap = t('apagar', ic('apagar'), 'fn', 'Apagar'); const ok = t('ok', ic('ok'), 'ok', 'Pronto');
    el.className = `teclado${simples() ? ' so-num' : ''}`;
    el.innerHTML = `<div class="tec-faixa" aria-live="polite"></div><div class="tec-teclas">${simples() ? n('789456123') + ap + t('0', '0') + ok
      : t('c', 'C', 'fn', 'Limpar') + t('%', '%', 'fn', 'Por cento') + t('÷', '÷', 'op', 'Dividir') + ap + n('789') + t('×', '×', 'op', 'Multiplicar') + n('456') + t('−', '−', 'op', 'Menos') + n('123') + t('+', '+', 'op', 'Mais') + t(',', ',', '', 'Vírgula') + t('0', '0') + t('00', '00') + ok}</div>`;
  }
  function abrir(inp) {
    clearTimeout(fecha); if (dono === inp) return; if (dono) soltar();
    dono = inp; conta = simples() ? (inp.value ? [inp.value] : []) : deValor(inp.value); novo = conta.length > 0; mudou = false;
    if (!el) {
      el = document.createElement('div'); document.body.appendChild(el);
      // responde ao encostar o dedo (mais rápido que o clique) e não tira o foco do campo
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; clearInterval(rep); if (k === 'ok') return; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); navigator.vibrate?.(6); tecla(k);
        if (k === 'apagar') rep = setTimeout(() => { rep = setInterval(() => tecla('apagar'), 70); }, 420); });
      for (const v of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(v, () => { clearTimeout(rep); clearInterval(rep); });
      el.addEventListener('mousedown', (e) => e.preventDefault());
      el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
      el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-k]'); if (b && (b.dataset.k === 'ok' || e.detail === 0)) tecla(b.dataset.k); }); // detail 0: leitor de tela
    }
    if (!pilha.length && !history.state?.teclado) history.pushState({ teclado: true }, ''); // numa tela sem janela, o "voltar" também fecha só o teclado
    montar(); desenhar(); document.documentElement.style.setProperty('--teclado', `${el.offsetHeight}px`); document.documentElement.classList.add('com-teclado');
    requestAnimationFrame(() => dono?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }
  /** Solta o campo e avisa a mudança, como o navegador faria ao sair dele. */
  function soltar() { const d = dono; dono = null; d.classList.remove('calc-novo'); if (mudou && d.isConnected) d.dispatchEvent(new Event('change', { bubbles: true })); mudou = false; }
  function fechar(peloVoltar = false) {
    clearTimeout(fecha); clearTimeout(rep); clearInterval(rep); if (!el) return; const d = dono; el.remove(); el = null; document.documentElement.classList.remove('com-teclado'); if (d) { soltar(); if (document.activeElement === d) d.blur(); }
    if (peloVoltar !== true && history.state?.teclado) { ignorarPop++; history.back(); }
  }

  if (window.matchMedia('(pointer: coarse)').matches) {
    const CAMPOS = 'input[inputmode="decimal"]:not([data-sem-mascara]), input[type="number"]';
    // o teclado do celular não abre: precisa estar marcado antes do toque
    const preparar = (raiz) => raiz.querySelectorAll?.(CAMPOS).forEach((i) => { i.dataset.calc = ''; i.inputMode = 'none'; });
    preparar(document);
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) preparar(n.parentNode || n); if (dono && !dono.isConnected) fechar(); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-calc]') && !e.target.readOnly) abrir(e.target); });
    document.addEventListener('focusout', (e) => { if (e.target !== dono) return; const ver = () => { if (!dono || document.activeElement === dono) return; if (popAberto) { fecha = setTimeout(ver, 150); return; } fechar(); }; clearTimeout(fecha); fecha = setTimeout(ver, 60); });
    // colou ou digitou num teclado físico: a conta recomeça do que ficou no campo
    document.addEventListener('input', (e) => { if (meu || e.target !== dono) return; mudou = false; novo = false; conta = simples() ? (dono.value ? [dono.value] : []) : deValor(dono.value); desenhar(); });
  }
  return { calcular, fechar, aberto: () => !!el };
})();
