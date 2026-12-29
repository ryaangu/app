// =====================================================================================
//  Leque do "+": lançar direto, sem passar pela janela completa.
//  Celular: abre ao encostar no "+"; toque numa opção, ou arraste o dedo até ela e solte (um gesto só).
//  PC: abre ao passar o mouse em "Adicionar"; o clique continua abrindo a janela completa.
// =====================================================================================
const Leque = (() => {
  const TIPO = [['entrada', 'entrada', 'entrada'], ['saida', 'saída', 'saida'], ['diario', 'diário', 'cesta'], ['cartao', 'cartão', 'cartao'], ['economia', 'economia', 'porco']]; // tipo, rótulo, ícone
  const FAZ = { freq: () => organizarFrequentes(), simular: () => abrirSimular(), print: () => pedirPrints(), voz: () => Voz.ouvir(), mais: () => resto(document.querySelector('.barra .mais'), [['escrever', 'escrever numa linha', 'lapis', '#6C7FD0'], ...MENOS_USADOS, DO_BANCO[1]], (k) => fazerMais(k)) };
  const azulejo = (cor, icone) => `<span class="lq-ic" style="--c:${cor}">${ic(icone)}</span>`;
  let freq = []; // os gastos que mais se repetem, já preenchidos (falta o valor)
  const chipFr = (x, i) => `<button type="button" data-k="f:${i}" style="--c:${visualCat(x.categoria || SEM_CAT).cor}">${ic(visualCat(x.categoria || SEM_CAT).ic)}<span>${esc(x.nome)}</span></button>`;
  const escolher = (k) => (k.startsWith('f:') ? () => abrirForm(freq[+k.slice(2)].preset) : k[0] === '~' ? () => setTimeout(() => Volta.ir(+k.slice(1)), 60) : k[0] === '#' ? () => setTimeout(() => irPara(k), 40) : FAZ[k] || (() => abrirForm({ tipo: k })))();

  // ---------------------------------------------------------------- celular
  let el = null; let gesto = null; let engole = 0;
  let refaz = null; // a altura mudou com ele aberto (tela dividida): monta de novo no mesmo lugar da pilha
  const vivo = (b, sel) => (b.isConnected ? b : document.querySelector(sel) || b);
  window.addEventListener('resize', () => { if (el && refaz) refaz(); });
  function abrir(mais) {
    mais = vivo(mais, '.barra .mais'); const r = mais.getBoundingClientRect(); if (r.top < 270) { abrirMenu(mais, [...TIPO.map(([k, n, i]) => [k, n, i, TIPOS[k].cor]), ['simular', 'posso comprar?', 'sacola', '#7D92B5'], ['print', 'print do banco', 'foto', '#7D92B5'], ...(Voz.tem ? [['voz', 'falar', 'mic', '#7D92B5']] : []), ['mais', 'mais', 'menu', '#7D92B5']], 'Adicionar'); return; } // tela dividida: o arco não cabe
    const cx = r.left + r.width / 2; const cy = r.top + r.height / 2; const rx = Math.min(142, innerWidth / 2 - 40); const ry = 152;
    freq = innerHeight > 600 ? frequentes(4) : [];
    const era = el; el ||= document.createElement('div'); el.className = `leque${era ? ' parado' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Adicionar'); el.style.cssText = `--cx:${cx}px;--cy:${cy}px;z-index:${el.style.zIndex || 60}`;
    el.innerHTML = TIPO.map(([k, n, i], j) => { const a = (162 - j * 36) * Math.PI / 180; return `<button type="button" class="lq" data-k="${k}" style="--x:${(rx * Math.cos(a)).toFixed(1)}px;--y:${(-ry * Math.sin(a) - 18).toFixed(1)}px;--g:${(j - 2) * 14}deg;--d:${j * 22}ms">${azulejo(TIPOS[k].cor, i)}<b>${n}</b></button>`; }).join('')
      + (freq.length ? `<div class="lq-fr" style="bottom:${(innerHeight - cy + ry + 134).toFixed(0)}px"><div class="lq-frt"><small>repetir</small><button type="button" data-k="freq">${ic('lapis')} editar</button></div>${freq.map(chipFr).join('')}</div>` : '') + `<div class="lq-pe" style="bottom:${(innerHeight - cy + ry + 78).toFixed(0)}px"><button type="button" data-k="simular">${ic('sacola')} posso comprar?</button><button type="button" data-k="print">${ic('foto')} print</button>${Voz.tem ? `<button type="button" data-k="voz">${ic('mic')} falar</button>` : ''}<button type="button" data-k="mais">${ic('menu')} mais</button></div><button type="button" class="lq-x" data-k="x" aria-label="Fechar">${ic('mais')}</button>`;
    if (!era) armar(); faz = null; refaz = () => abrir(mais);
  }
  function armar() {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    for (const t of ['touchmove', 'wheel']) el.addEventListener(t, (e) => { if (!e.target.closest?.('.rola')) e.preventDefault(); }, { passive: false });
    el.addEventListener('click', (e) => { e.stopPropagation(); if (Date.now() < engole) return; const k = e.target.closest('[data-k]')?.dataset.k; sair(k === 'x' ? null : k); });
    el.style.zIndex = String(60 + pilha.length * 2); document.body.appendChild(el); pilha.push(el); el._aoFechar = () => { el = null; gesto = null; refaz = null; };
    if (!history.state?.camada) marcarCamada(); navigator.vibrate?.(8);
  }
  // "menu" da barra: as telas num deck que sobe do canto, com o mesmo gesto do "+"
  let faz = null; // o que fazer com a escolha, quando o deck não é de telas
  function abrirMenu(b, telas = deckFin().map((t) => [`#${t[0]}`, ...t.slice(1)]), rotulo = 'Menu', aoEscolher = null) {
    if (rotulo === 'Menu') b = vivo(b, '.barra [data-menu]'); const r = b.getBoundingClientRect(); const atual = `#${rota()}`; const n = telas.length;
    const era = el; el ||= document.createElement('div'); el.className = `leque${era ? ' parado' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', rotulo);
    el.innerHTML = `<div class="lq-telas">${telas.map(([k, nome, i, cor], j) => `<button type="button" class="lq-op${k === atual ? ' atual' : ''}" data-k="${k}" style="--c:${cor};--d:${(n - 1 - j) * 16}ms;--g:${(n - 1 - j) * 1.6}deg;--y:${(n - 1 - j) * 34}px">${azulejo(cor, i)}<b>${nome}</b></button>`).join('')}</div>${aoEscolher ? '' : `<button type="button" class="lq-fecha" data-k="x" aria-label="Fechar" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px">${ic('fechar')}<span>fechar</span></button>`}`;
    if (!era) armar(); faz = aoEscolher; refaz = rotulo === 'Adicionar' ? () => abrir(b) : () => abrirMenu(b, telas, rotulo, aoEscolher);
    // sobe do botão ou, se faltar espaço em cima, desce; de lado, encosta onde couber
    const d = el.querySelector('.lq-telas'); const w = d.offsetWidth; const h = d.offsetHeight; const embaixo = innerHeight - r.bottom; let desce = r.top - 16 < h && embaixo > r.top;
    // não coube (tela dividida ou deitada): linhas mais baixas; se ainda faltar, a lista rola
    const cabe = Math.max(r.top, embaixo) - 18; if (h > cabe) { d.classList.add('justo'); desce = r.top - 16 < d.offsetHeight && embaixo > r.top; if (d.offsetHeight > cabe) { d.classList.add('rola'); d.style.maxHeight = `${cabe}px`; } }
    d.style.left = `${Math.max(10, Math.min(r.right - 2 - w, innerWidth - w - 10)).toFixed(0)}px`; if (!desce) d.style.bottom = `${(innerHeight - r.top + 8).toFixed(0)}px`; else { d.classList.add('desce'); d.style.top = `${Math.max(8, Math.min(r.bottom + 8, innerHeight - d.offsetHeight - 8)).toFixed(0)}px`; d.querySelectorAll('.lq-op').forEach((o, j) => { o.style.setProperty('--d', `${j * 16}ms`); o.style.setProperty('--y', `${-j * 34}px`); }); }
  }
  /** O que é menos usado: no toque, um deck saindo do botão; no PC, um menu. itens: [chave, nome, ícone, cor]. */
  function resto(b, itens, aoEscolher) { if (pc()) { const r = b.getBoundingClientRect(); menuHub(itens.map(([k, nome, i]) => [nome, IC[i], () => aoEscolher(k)]), r.left, r.bottom + 6); } else abrirMenu(b, itens, 'Mais', aoEscolher); }
  function sair(k) { if (!el) return; const f = faz; faz = null; fecharCamada(); if (k) (f || escolher)(k); }
  /** Opção embaixo do dedo, com folga de alguns milímetros. */
  function sob(x, y) { let m = null; let d = 34; el.querySelectorAll('.lq, .lq-op, .lq-pe button, .lq-fr button').forEach((b) => { const r = b.getBoundingClientRect(); const v = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (v < d) { d = v; m = b; } }); return m; }
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || el || !e.isPrimary) return; const b = e.target.closest?.('.barra .mais, .barra [data-menu]'); if (!b) return;
    if (b.dataset.menu !== undefined) abrirMenu(b); else abrir(b); gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, andou: false, alvo: null };
  });
  document.addEventListener('pointermove', (e) => {
    if (!gesto || e.pointerId !== gesto.id || !el) return; if (!gesto.andou && Math.hypot(e.clientX - gesto.x, e.clientY - gesto.y) < 22) return;
    gesto.andou = true; const a = sob(e.clientX, e.clientY); if (a === gesto.alvo) return; gesto.alvo?.classList.remove('on'); a?.classList.add('on'); gesto.alvo = a; if (a) navigator.vibrate?.(6);
  });
  document.addEventListener('pointerup', (e) => { if (!gesto || e.pointerId !== gesto.id) return; const g = gesto; gesto = null; engole = Date.now() + 350; if (g.andou && el) sair(g.alvo?.dataset.k); }); // soltou sem andar: o leque fica aberto para tocar
  // segurar num item de "repetir" (no PC, botão direito) também abre a edição, já nele
  let seg = null; let segurou = false; const soltar = () => { if (segurou) { segurou = false; engole = Date.now() + 300; } if (seg) { clearTimeout(seg.t); seg = null; } };
  const opcoes = (i) => { const { k } = freq[+i.slice(2)]; if (el) { segurou = true; fecharCamada(); } else fechar(); setTimeout(() => organizarFrequentes(k), 60); };
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('.lq-fr [data-k^="f:"]'); soltar(); if (b && el) seg = { x: e.clientX, y: e.clientY, t: setTimeout(() => { seg = null; navigator.vibrate?.(12); opcoes(b.dataset.k); }, 480) }; }, true);
  document.addEventListener('pointermove', (e) => { if (seg && Math.hypot(e.clientX - seg.x, e.clientY - seg.y) > 10) soltar(); }, true); for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, soltar, true);
  document.addEventListener('contextmenu', (e) => { const b = e.target.closest?.('.lq-deck [data-k^="f:"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); opcoes(b.dataset.k); }, true);
  document.addEventListener('pointercancel', () => { if (gesto) { gesto.alvo?.classList.remove('on'); gesto = null; } });
  // o clique que vem depois de soltar o dedo não pode acionar o "+" nem o que apareceu embaixo
  document.addEventListener('click', (e) => { if (Date.now() < engole) { e.stopPropagation(); e.preventDefault(); } }, true);

  document.addEventListener('click', (e) => { const b = e.target.closest?.('.barra [data-menu]'); if (!b || el) return; e.preventDefault(); e.stopPropagation(); abrirMenu(b); }, true); // mouse em janela estreita, ou teclado

  // ---------------------------------------------------------------- PC
  let deck = null; let tm = null; const BOTAO = '.lateral [data-a="adicionar"]';
  function fechar() { clearTimeout(tm); if (!deck) return; const d = deck; deck = null; d.classList.remove('aberto'); setTimeout(() => d.remove(), 160); }
  function abrirDeck() {
    if (deck || pilha.length) return; const b = document.querySelector(BOTAO); if (!b) return; const r = b.getBoundingClientRect();
    freq = innerHeight > 700 ? frequentes(3) : [];
    deck = document.createElement('div'); deck.className = 'lq-deck'; deck.style.cssText = `left:${r.left}px;top:${r.bottom + 6}px;width:${Math.max(r.width, 284)}px`;
    const linha = (k, cor, i, n, s) => `<button type="button" data-k="${k}">${azulejo(cor, i)}<span><b>${n}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
    deck.innerHTML = TIPO.map(([k, , i]) => linha(k, TIPOS[k].cor, i, TIPOS[k].nome)).join('') + '<hr>' + linha('simular', 'var(--t-neutro)', 'sacola', 'posso comprar?') + linha('print', 'var(--t-neutro)', 'foto', 'print do banco') + (freq.length ? `<hr><div class="lq-frt"><small class="pop-t">repetir</small><button type="button" class="link-p" data-k="freq">editar</button></div>${freq.map((x, i) => linha(`f:${i}`, visualCat(x.categoria || SEM_CAT).cor, visualCat(x.categoria || SEM_CAT).ic, esc(x.nome), esc(ondeDe(x.preset)))).join('')}` : '');
    deck.addEventListener('click', (e) => { e.stopPropagation(); const k = e.target.closest('[data-k]')?.dataset.k; if (k) { fechar(); escolher(k); } });
    document.body.appendChild(deck); deck.offsetWidth; deck.classList.add('aberto');
  }
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return; const dentro = e.target.closest?.(`${BOTAO}, .lq-deck`); clearTimeout(tm);
    if (dentro) { if (!deck) tm = setTimeout(abrirDeck, 130); } else if (deck) tm = setTimeout(fechar, 220);
  });
  document.addEventListener('pointerdown', (e) => { clearTimeout(tm); if (deck && !deck.contains(e.target)) fechar(); }, true);
  document.addEventListener('keydown', () => { clearTimeout(tm); fechar(); }, true); window.addEventListener('blur', fechar);
  return { aberto: () => !!el || !!deck, telas: abrirMenu, resto, TIPO };
})();
