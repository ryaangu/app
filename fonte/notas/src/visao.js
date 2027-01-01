// =====================================================================================
//  Notas: vision board (blocos de foto, frase, meta e ligações) e as ligações entre quadros, cartões, hábitos, treino e Finanças
//  bloco: {q, t: 'foto' | 'frase' | 'meta' | 'lig', tam: 'LxA' (casas de largura e altura), ord, cor, ic, nome, foto, ref, atual, de, alvo, un, teto, prazo}
//  ligação (ref): q:<quadro> · i:<cartão> · h:<hábito>:<sem|mes|ano> · x:<exercício> · f:<valor do Finanças, ver fin.js>
// =====================================================================================
Object.assign(IC, {
  paleta: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.300 0 1.900-.9 1.900-1.800 0-1.300-1-1.500-1-2.600 0-.9.7-1.500 1.700-1.500h2.200a3.700 3.700 0 0 0 3.700-3.800c0-4.100-3.800-7.300-8.500-7.300z"/><circle cx="7.800" cy="11.500" r=".9"/><circle cx="10.500" cy="7.800" r=".9"/><circle cx="14.800" cy="8" r=".9"/>',
  varios: '<rect x="3.500" y="4" width="7" height="7" rx="1.800"/><path d="M5.300 7.600l1.300 1.300 2.200-2.600M14 7.500h7M14 16.500h7"/><rect x="3.500" y="13" width="7" height="7" rx="1.800"/>',
  visao: '<rect x="3.500" y="3.500" width="9" height="10" rx="1.500"/><rect x="15" y="3.500" width="5.500" height="5" rx="1.300"/><rect x="15" y="11" width="5.500" height="9.500" rx="1.300"/><rect x="3.500" y="16" width="9" height="4.500" rx="1.300"/>',
  foto: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><circle cx="8.500" cy="10" r="1.500"/><path d="M4 17l5-4.500 3.500 3 3-2.500 5 4.500"/>', frase: '<path d="M5 7h14M5 12h14M5 17h8"/>', liga: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  canto: '<path d="M19 9v10H9"/>', pega: '<path d="M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01"/>', tam: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>', organizar: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', cifrao: '<path d="M12 3v18M16.500 7.500C15.500 6 14 5.500 12 5.500c-2.500 0-4.300 1.200-4.300 3.200 0 4.300 9 2.300 9 6.600 0 2-2 3.200-4.700 3.200-2.200 0-4-.7-5-2.300"/>',
  olho: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', olhoN: '<path d="M4 4l16 16M9.500 5.900A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-2.800 3.500M6.200 7.500A15.500 15.500 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9"/>',
});
const TAMANHOS = { '1x1': 'Pequeno', '2x1': 'Largo', '1x2': 'Alto', '2x2': 'Grande' };
const tamStr = (b) => ({ p: '1x1', l: '2x1', a: '1x2', g: '2x2' }[b.tam] || b.tam || '1x1'); // as letras são da primeira versão
const tamDe = (b) => tamStr(b).split('x').map(Number);
const nomeTam = (x) => TAMANHOS[x] || x.replace('x', ' × ');
const PERIODOS = { sem: 'Semana', mes: 'Mês', ano: 'Ano' };
const blocosDe = (E, q) => E.blocos.filter((b) => b.q === q).sort(porOrd);

// ------------------------------------------------------------------ fotos: ficam fora do notas.json, no aparelho (banco "notas") e em notas-fotos/ no OneDrive
const Fotos = {
  urls: new Map(), indo: new Set(),
  async guardar(arq) {
    const im = await createImageBitmap(arq, { imageOrientation: 'from-image' }); const k = Math.min(1, 1280 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); im.close?.();
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82)); if (!b) throw new Error('foto'); const id = uid('F'); await Local.gravar(`foto:${id}`, b); this.urls.set(id, URL.createObjectURL(b)); return id;
  },
  async url(id) { if (!this.urls.has(id)) { const b = await Local.ler(`foto:${id}`); if (b instanceof Blob) this.urls.set(id, URL.createObjectURL(b)); } return this.urls.get(id) || null; },
  /** Põe a imagem nos <img data-foto> que acabaram de ser desenhados. */
  async mostrar(raiz = document) { for (const i of raiz.querySelectorAll('img[data-foto]:not([src])')) { const u = this.urls.get(i.dataset.foto) || await this.url(i.dataset.foto); if (u) i.src = u; i.closest('.bl, .fv, .fx')?.classList.toggle('sem-foto', !u); } },
  caminho(id) { return `${Nuvem.pasta()}/notas-fotos/${id}.jpg`; },
  /** Sobe as que só existem aqui e baixa as que vieram de outro aparelho. Mudou a pasta dos dados: sobe todas na nova. */
  async sincronizar() {
    if (this.trab || !Nuvem.ativo()) return; this.trab = true; let veio = false;
    try {
      const pasta = Nuvem.pasta(); let f = await Local.ler('fotosNuvem'); if (!f || f.pasta !== pasta) f = { pasta, ids: [] };
      for (const id of fotosEmUso(A.E)) {
        const b = await Local.ler(`foto:${id}`);
        if (b instanceof Blob) { if (f.ids.includes(id)) continue; const r = await Nuvem.pedir(`${Nuvem.local(this.caminho(id))}:/content`, { method: 'PUT', body: b, headers: { 'Content-Type': 'image/jpeg' } }); if (r.ok) { f.ids.push(id); await Local.gravar('fotosNuvem', f); } continue; }
        const r = await Nuvem.pedir(Nuvem.local(this.caminho(id))); if (!r.ok) continue; const u = (await r.json())['@microsoft.graph.downloadUrl']; const c = u ? await fetch(u) : await Nuvem.pedir(`${Nuvem.local(this.caminho(id))}:/content`); if (!c.ok) continue;
        await Local.gravar(`foto:${id}`, new Blob([await c.arrayBuffer()], { type: 'image/jpeg' })); f.ids.push(id); await Local.gravar('fotosNuvem', f); veio = true;
      }
    } catch { /* tenta de novo na próxima sincronização */ }
    this.trab = false; if (veio) this.mostrar();
  },
  escolher(varias) { return new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = !!varias; i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]); i.click(); }); },
  async varias(arqs) { const ids = []; let ruins = 0; for (const a of arqs) try { ids.push(await this.guardar(a)); } catch { ruins++; } if (ruins) toast(ruins === 1 ? 'Não consegui abrir uma foto. Tente em JPG ou PNG' : `Não consegui abrir ${ruins} fotos. Tente em JPG ou PNG`); return ids; },
};

// ------------------------------------------------------------------ ligações
const valorCom = (v, un) => (un === 'R$' ? (Olho.on ? 'R$ ••••' : `${v < -0.004 ? '−' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`) : `${num(v)}${un ? (un === '%' ? '%' : ` ${un}`) : ''}`);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
/** O que a ligação mostra agora: {nome, ic, sub, p (0 a 1), v, un, alvo, prazo, teto}; null = não existe mais; {espera} = Finanças ainda carregando. */
function verRef(ref) {
  const E = A.E; const [k, id, per] = ref.split(':'); const h = hojeISO();
  if (k === 'q') {
    const q = quadroDe(E, id); if (!q) return null; const xs = E.itens.filter((t) => t.q === id); const r = { nome: q.nome, ic: iconeQuadro(q), sub: `${MODELOS[q.m].nome === q.nome ? '' : `${MODELOS[q.m].nome} · `}${contagem(q)}` };
    if (colFim(q) || MODELOS[q.m].tarefa) { const f = xs.filter((t) => t.ok).length; if (xs.length) Object.assign(r, { p: f / xs.length, sub: `${f} de ${plural(xs.length, 'cartão feito', 'cartões feitos')}` }); }
    if (q.m === 'checkins') { const hs = E.habitos.filter((x) => x.q === id); const f = hs.filter((x) => progresso(E, x, h).ok).length; if (hs.length) Object.assign(r, { p: f / hs.length, sub: `${f} de ${hs.length} em dia` }); }
    if (q.m === 'treino') { const u = sessoesDe(E, id)[0]; if (u) r.sub = `Último: ${u.div}, ${diaCurto(u.d)}`; }
    return r;
  }
  if (k === 'i') { const t = E.itens.find((x) => x.id === id); if (!t) return null; const l = t.lista || []; const tarefa = ehTarefa(E, t); return { nome: t.nome, ic: t.ic || 'nota', cartao: tarefa ? t : null, ok: t.ok, sub: [t.d && diaCurto(t.d), l.length && `${l.filter((x) => x.ok).length} de ${l.length} na lista`, quadroDe(E, t.q)?.nome].filter(Boolean).join(' · ') || (t.txt !== t.nome && t.txt ? semMarcas(t.txt).slice(0, 80) : 'Nota'), ...(l.length ? { p: l.filter((x) => x.ok).length / l.length } : {}) }; }
  if (k === 'b') { const b = E.blocos.find((x) => x.id === id); const q = b && quadroDe(E, b.q); if (!q) return null; const m = b.t === 'meta' ? medida(b) : null; return { nome: b.nome || m?.nome || 'Meta', ic: b.ic || 'alvo', sub: `${q.nome}${m && m.p !== null && m.p !== undefined ? ` · ${Math.round(m.p * 100)}%` : ''}`, ...(m?.p ? { p: m.p } : {}) }; }
  if (k === 'h') {
    const x = E.habitos.find((y) => y.id === id); if (!x) return null; const p = PERIODOS[per] ? per : x.freq || 'sem'; const ini = p === 'sem' ? inicioSemana(h) : p === 'mes' ? h.slice(0, 7) : h.slice(0, 4); const cs = E.checks.filter((c) => c.h === id && (p === 'sem' ? c.d >= ini && c.d <= addDias(ini, 6) : c.d.startsWith(ini)));
    const quando = { sem: 'nesta semana', mes: `em ${MESES_LONGOS[+h.slice(5, 7) - 1]}`, ano: `em ${h.slice(0, 4)}` }[p];
    if (x.niv) return { nome: x.nome, ic: x.ic, sub: `média ${quando}`, v: juntaChecks(x, cs.filter((c) => c.v)), un: 'de 5', alvo: null };
    return { nome: x.nome, ic: x.ic, sub: quando, v: somaVezes(x) ? cs.reduce((a, c) => a + c.v, 0) : cs.filter((c) => cumpriu(x, c.v)).length, un: x.un || (x.freq ? 'vezes' : 'dias'), alvo: x.freq === p ? progresso(E, x, h).alvo : x.freq ? null : p === 'sem' ? (x.un && x.meta ? x.meta * metaDias(E, x) : x.un ? null : metaDias(E, x)) : null, ...(x.max && x.freq === p ? { teto: true } : {}) };
  }
  if (k === 'x') { const x = E.exercicios.find((y) => y.id === id); if (!x) return null; const hi = historico(E, id, x.q); return { nome: x.nome, ic: 'halter', sub: 'Maior carga', v: Math.max(0, ...hi.map((y) => y.m[1])), un: 'kg' }; }
  if (k === 'k') { const p = ref.split(':'); return verK(id, p[2], p[3]); }
  if (k === 'f') { if (!Fin.pronto()) return { espera: true, ic: 'cifrao', nome: 'Finanças', sub: Fin.estado === 'vazio' ? 'Abra o Finanças neste aparelho ou entre no OneDrive' : 'Carregando' }; const m = Fin.medir(ref); const i = id === 'cat' ? sugerirIcone(per)?.ic || 'etiqueta' : id === 'fat' || id === 'div' ? 'cartao' : id === 'pq' || id.startsWith('guard') ? 'porco' : 'cifrao'; return m && { ...m, ic: i, un: 'R$' }; }
  return null;
}
const txtRef = (r) => (r.v === undefined ? r.nome : `${r.nome}: ${valorCom(r.v, r.un)}`);
function abrirRef(ref) {
  const [k, id] = ref.split(':'); const E = A.E;
  if (k === 'b') { if (E.blocos.some((x) => x.id === id)) verCaminho(ref); else toast('Essa meta não existe mais'); } else if (k === 'q') { if (!quadroDe(E, id)) { toast('Esse quadro não existe mais'); return; } location.hash = `q-${id}`; } else if (k === 'i') { if (E.itens.some((x) => x.id === id)) AC.abrir({ id }); else toast('Esse cartão não existe mais'); } else if (k === 'h') { if (E.habitos.some((x) => x.id === id)) verHabito(id); } else if (k === 'x') { if (E.exercicios.some((x) => x.id === id)) verExercicio(id); } else if (k === 'k') { const s = ref.split(':')[2]; if (quadroDe(E, s)) location.hash = `q-${s}`; else { if (s[0] === '#') A.tag = decodeURIComponent(s.slice(1)); location.hash = 'quadros'; } } else if (k === 'f') { if (Fin.pronto() && Fin.medir(ref)) verOrigem(ref); else irFinancas(); }
}
/** Abre uma tela do Finanças, que ganha o botão de voltar para este ponto. */
function irFinancas(t) {
  try { sessionStorage.setItem('hub:veio', JSON.stringify({ hash: location.hash || '#hoje', nome: quadroAberto()?.nome || ({ calendario: 'Calendário', ano: 'Ano', mapa: 'Mapa' }[rota()] || 'Notas'), y: scrollY })); } catch { /* */ } window.irModulo(new URL(`${HUB_RAIZ}financas/#${t || 'saldos'}`, location.href).href);
}
/** Janela para escolher o que ligar. so: 'metricas' deixa só o que tem número. Devolve a ligação ou null. */
function escolherRef({ so, fora = [], digitar, abre, criar, titulo, grupos: soG } = {}) {
  return new Promise((ok) => {
    let r = null; let aba = so ? 'metricas' : 'tudo'; let busca = ''; Fin.pronto(); const E = A.E;
    const el = abrirCamada('', { titulo: titulo || (so ? 'De onde vem o valor' : 'Ligar a'), aoFechar: () => { clearInterval(tm); setTimeout(() => ok(r), 0); } }); const corpo = el.querySelector('.fcorpo'); const ABAS = [['tudo', 'Tudo'], ['q', 'Quadros'], ['i', 'Cartões'], ['metricas', 'Hábitos e treino'], ['k', 'Tarefas'], ['f', 'Finanças']].filter((a) => (so ? ['metricas', 'k', 'f'].includes(a[0]) : soG ? ['tudo', ...soG].includes(a[0]) : a[0] !== 'k')); if (digitar) aba = 'k'; if (abre) aba = abre;
    const grupos = () => {
      const b = norm(busca).trim(); const quer = (g) => (!soG || soG.includes(g)) && (aba === 'tudo' || aba === g || (b && !so)); const tem = (n) => !b || norm(n).includes(b); const poe = (refs) => refs.filter((x) => !fora.includes(x)).map((ref) => [ref, verRef(ref)]).filter(([, x]) => x && !x.espera && tem(x.nome));
      const itens = E.itens.filter((t) => !t.ok && (!b || tem(t.nome))).sort((x, y) => ((x.upd || '') < (y.upd || '') ? 1 : -1)).slice(0, b || aba === 'i' ? 40 : 5);
      return [!so && quer('q') && ['Quadros', poe(E.quadros.slice().sort(porOrd).map((q) => `q:${q.id}`))], !so && !soG && (quer('q') || b) && ['Metas', poe(E.blocos.filter((x) => x.t === 'meta').map((x) => `b:${x.id}`))], !so && quer('i') && ['Cartões e notas', poe(itens.map((t) => `i:${t.id}`))], so && (quer('k') || b) && ['Tarefas', poe(refsK())], (quer('metricas') || (so && b)) && ['Hábitos', poe(E.habitos.slice().sort(porOrd).map((x) => `h:${x.id}:${x.freq || 'sem'}`))], (quer('metricas') || (so && b)) && ['Treino', poe(E.exercicios.slice().sort(porOrd).map((x) => `x:${x.id}`))], (quer('f') || (so && b)) && ['Finanças', Fin.C ? poe(Fin.lista().map((x) => x.ref)) : [], Fin.estado === 'vazio' ? 'Nada do Finanças neste aparelho. Abra o Finanças ou entre no OneDrive.' : 'Carregando…']].filter(Boolean);
    };
    const lista = () => grupos().map(([n, xs, msg]) => (xs.length ? `<div class="gr"><span class="rot">${n}</span><div class="lg-l">${xs.map(([ref, x]) => `<button type="button" class="item sozinho" data-ref="${esc(ref)}"><span class="bol">${ic(x.ic)}</span><span class="tx"><b>${esc(x.nome)}</b><small>${esc(x.sub)}</small></span>${x.v === undefined ? '' : `<span class="vl">${valorCom(x.v, x.un)}</span>`}</button>`).join('')}</div></div>` : msg && !busca && !Fin.C ? `<div class="gr"><span class="rot">${n}</span><p class="dica">${msg}</p></div>` : '')).join('') || '<p class="txt">Nada encontrado.</p>';
    corpo.innerHTML = `${digitar ? `<button type="button" class="btn largo" data-ref="digitar">${ic('lapis')} Digitar eu mesmo, com histórico</button>` : ''}<input class="inp" data-b placeholder="Buscar" aria-label="Buscar" autocomplete="off"><div class="chips" role="group" aria-label="Mostrar">${ABAS.map((a) => `<button type="button" class="chip" data-aba="${a[0]}">${a[1]}</button>`).join('')}</div><div class="lg-r"></div>${criar ? `<div class="lk" data-crs hidden><button type="button" class="link" data-criar="entrada">${ic('cifrao')} Lançar uma entrada prevista</button><button type="button" class="link" data-criar="porquinho">${ic('porco')} Criar uma economia com meta e prazo</button></div>` : ''}`;
    const pinta = () => { corpo.querySelector('.lg-r').innerHTML = lista(); const cr = corpo.querySelector('[data-crs]'); if (cr) cr.hidden = aba !== 'f' || !Fin.C; corpo.querySelectorAll('[data-aba]').forEach((b) => { const s = b.dataset.aba === aba; b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); }); }; pinta();
    let era = Fin.estado; const tm = setInterval(() => { if (Fin.estado !== era) { era = Fin.estado; pinta(); } }, 300);
    corpo.addEventListener('input', (e) => { if (e.target.matches('[data-b]')) { busca = e.target.value; pinta(); } });
    corpo.addEventListener('click', (e) => { const cr = e.target.closest('[data-criar]'); if (cr) { criar(cr.dataset.criar); return; } const a = e.target.closest('[data-aba]'); if (a) { aba = a.dataset.aba; pinta(); return; } const b = e.target.closest('[data-ref]'); if (b) { r = b.dataset.ref; fecharCamada(); } });
  });
}
/** Ligações de um cartão (campo do formulário): tocar abre, o x desfaz. */
const campoLigas = (ed) => `<div class="gr" role="group" aria-label="Ligações"><span class="rot">Ligações</span>${ed.liga.map((ref, i) => { const r = verRef(ref); return `<div class="li-ed lg"><button type="button" class="lg-b" data-f="lgAbre" data-v="${i}">${ic(r?.ic || 'liga')}<span>${r ? esc(txtRef(r)) : 'Não existe mais'}</span></button><button type="button" class="ib" data-f="lgTira" data-v="${i}" aria-label="Desligar">${ic('fechar')}</button></div>`; }).join('')}<button type="button" class="link" data-f="lgMais">${ic('liga')} Ligar a um quadro, cartão ou valor</button>${ed.liga.length && ed.id ? `<button type="button" class="link" data-f="lgMapa">${ic('mapa')} Ver no mapa</button>` : ''}</div>`;
const mudarLigas = (ed, f) => ({
  lgTira: (i) => { ed.liga.splice(+i, 1); }, lgAbre: (i) => { const ref = ed.liga[+i]; fecharCamada(); setTimeout(() => abrirRef(ref), 80); return false; },
  ctAbre: (r) => { fecharCamada(); setTimeout(() => abrirRef(r), 80); return false; }, lgMapa: () => { const r = `i:${ed.id}`; fecharCamada(); setTimeout(() => Mapa.abrir(r), 80); return false; },
  lgMais: () => { escolherRef({ fora: [...ed.liga, `i:${ed.id}`] }).then((r) => { if (r) { f().ler(); ed.liga.push(r); f().desenhar(); } }); return false; },
});

// ------------------------------------------------------------------ meta: números
/** Junta o que foi digitado com o que vem da ligação. */
function medida(b) {
  const r = b.ref ? verRef(b.ref) : null; if (b.ref && (!r || r.espera)) return { falta: true, r };
  const v = r ? r.v : Number(b.atual) || 0; const un = r ? r.un : b.un || ''; const alvo = b.alvo ?? r?.alvo ?? null; const teto = b.teto ?? !!r?.teto; const de = teto ? 0 : Number(b.de) || 0; const prazo = b.prazo || r?.prazo || null;
  const p = alvo === null || alvo === undefined ? null : teto ? (alvo ? v / alvo : v > 0 ? 1.01 : 0) : alvo === de ? (v >= alvo ? 1 : 0) : (v - de) / (alvo - de); const resta = alvo === null ? null : Math.abs(alvo - v);
  const chegou = p !== null && !teto && p >= 0.99999; const passou = p !== null && teto && p > 1.00001;
  const txt = p === null ? '' : teto ? (passou ? `passou ${valorCom(resta, un)}` : `restam ${valorCom(resta, un)}`) : chegou ? 'alcançada' : `faltam ${valorCom(resta, un)}`;
  return { r, v, un, alvo, teto, desce: !teto && alvo !== null && de > alvo, p, chegou, passou, txt, prazo, nome: b.nome || r?.nome || 'Meta' };
}
const prazoTxt = (d) => { const h = hojeISO(); return d < h ? `venceu em ${ddmm(d)}` : `até ${ddmm(d)}${d.slice(0, 4) === h.slice(0, 4) ? '' : `/${d.slice(2, 4)}`}`; };

// ------------------------------------------------------------------ tela
function telaVisao(q) {
  const bs = blocosDe(A.E, q.id); const org = A.org === q.id && bs.length;
  if (!bs.length) return `<div class="vazio"><p>${q.m === 'pagina' ? 'Junte aqui o que quiser acompanhar: números, quadros inteiros, listas e textos. Cada quadro continua existindo sozinho.' : 'Junte aqui o que você quer alcançar: fotos, frases, metas e ligações com seus quadros e com o Finanças.'}</p>${q.m === 'pagina' ? '<button class="btn pri" data-a="pagina-montar">Montar uma para mim</button>' : ''}${tiposDe(q).slice(0, 4).map((t) => `<button class="btn" data-a="bloco-novo" data-t="${t[0]}">${ic(t[1])} ${t[2]}</button>`).join('')}</div>`;
  return `${org ? '' : Visao.botao(bs.map((b) => b.ref))}<div class="visao-w"><div class="visao${org ? ' org' : ''}${q.m === 'pagina' ? ' pg' : ''}">${bs.map((b) => blocoHtml(b, org)).join('')}${org ? '' : `<button class="bl novo" data-a="adicionar" aria-label="Adicionar ao quadro">${ic('mais')}<span>Adicionar</span></button>`}</div></div>${org ? '<p class="txt">Arraste pelos pontos, puxe o canto para mudar o tamanho e toque no bloco para editar.</p>' : ''}`;
}
const TIPOS_PECA = [['kpi', 'kpi', 'KPI', 'Um número que se atualiza sozinho ou que você digita, com histórico'], ['quadro', 'quadros', 'Quadro', 'Um quadro seu, vivo, dentro da página'], ['lista', 'lista', 'Lista', 'Cartões de um quadro, de uma tag ou de tudo'], ['txt', 'texto', 'Texto', 'Título, divisória ou anotação']];
const tiposDe = (q) => (q.m === 'pagina' ? [...TIPOS_PECA, ...TIPOS_BLOCO] : [...TIPOS_BLOCO, ...TIPOS_PECA]);
const TIPOS_BLOCO = [['foto', 'foto', 'Foto', 'Da galeria, uma ou várias'], ['frase', 'frase', 'Frase', 'Uma ideia, um lembrete, uma palavra do ano'], ['meta', 'alvo', 'Meta', 'Valor atual, objetivo e prazo'], ['lig', 'liga', 'Ligação', 'Quadro, cartão, hábito, treino ou valor do Finanças']];
const barra = (p, cls = '') => `<span class="bl-p ${cls}" role="img" aria-label="${Math.round(p * 100)}%"><i style="width:${Math.max(0, Math.min(1, p)) * 100}%"></i></span>`;
function blocoHtml(b, org) {
  if (ehSolta(b)) return soltaHtml(b, org);
  const [w, h] = tamDe(b); const [ap, st] = aparenciaDe(b); const img = b.foto ? `<img data-foto="${esc(b.foto)}" alt="" draggable="false">` : ''; let c = ''; let cls = ''; let rot = '';
  if (b.t === 'kpi') [c, rot] = kpiHtml(b); else if (b.t === 'foto') { c = b.nome ? `<span class="bl-leg">${esc(b.nome)}</span>` : ''; rot = b.nome || 'Foto'; } else if (b.t === 'frase') { const n = (b.nome || '').length; c = `<span class="bl-frase f${n < 18 ? 1 : n < 45 ? 2 : n < 100 ? 3 : 4}">${b.ic ? `<span class="bl-fi">${ic(b.ic)}</span>` : ''}${esc(b.nome)}</span>`; rot = b.nome; } else if (b.t === 'meta') {
    const m = medida(b); rot = m.nome || b.nome || 'Meta';
    if (m.falta) c = `<span class="bl-n">${ic(b.ic || m.r?.ic || 'liga')}<span>${esc(b.nome || m.r?.nome || 'Ligação')}</span></span><span class="bl-s">${m.r ? esc(m.r.sub) : 'O que estava ligado não existe mais. Toque para trocar.'}</span>`;
    else { cls = m.passou ? ' ruim' : m.chegou ? ' feita' : ''; c = `<span class="bl-n">${ic(b.ic || m.r?.ic || 'alvo')}<span>${esc(m.nome)}</span></span><span class="bl-v">${valorCom(m.v, m.un)}</span>${m.p === null ? `<span class="bl-s">${esc(m.r?.mais || m.r?.sub || '')}</span>` : `<span class="bl-s bl-de">${m.desce ? 'objetivo' : 'de'} ${valorCom(m.alvo, m.un)}<b>${Math.round(m.p * 100)}%</b></span>${barra(m.p)}<span class="bl-s bl-x">${m.chegou ? ic('ok') : ''}${m.txt}${m.prazo && !m.chegou ? ` · ${prazoTxt(m.prazo)}` : ''}</span>${m.r?.mais && w * h > 1 ? `<span class="bl-s bl-ag">${esc(m.r.mais)}</span>` : ''}`}`; }
  } else { const r = verRef(b.ref); rot = r?.nome || 'Ligação'; c = r ? `<span class="bl-n">${ic(b.ic || r.ic)}<span>${b.ref[0] === 'i' ? 'Cartão' : 'Quadro'}</span></span><span class="bl-t${r.ok ? ' feito' : ''}">${esc(r.nome)}</span><span class="bl-s">${esc(r.sub)}</span>${r.p === undefined ? '' : barra(r.p)}` : `<span class="bl-n">${ic('liga')}<span>Ligação</span></span><span class="bl-s">O que estava ligado não existe mais. Toque para trocar.</span>`; }
  const abre = `<button class="bl-c" data-a="${org ? 'bloco-editar' : 'bloco'}" data-id="${esc(b.id)}" aria-label="${esc(org ? `Editar: ${rot}` : rot)}">${img}<span class="bl-d">${c}</span>${org || !seloComent(b.id) ? '' : `<span class="bl-cm">${seloComent(b.id)}</span>`}</button>`;
  const id = esc(b.id); const usa = org || pc(); // no PC as ferramentas aparecem ao passar o mouse; no toque, em Organizar
  return `<div class="bl k-${b.t}${ap}${cls}" style="${esc(st)}--w:${w};--h:${h}" data-bloco="${id}">${abre}${usa ? `<span class="bl-o"><button class="ob" data-a="bloco-editar" data-id="${id}" aria-label="Editar: ${esc(rot)}">${ic('lapis')}</button><button class="ob" data-a="bloco-tirar" data-id="${id}" aria-label="Excluir: ${esc(rot)}">${ic('lixo')}</button></span>${org ? `<button class="ob pg" data-pega aria-label="Arrastar: ${esc(rot)}">${ic('pega')}</button>` : ''}<button class="alca" aria-label="Tamanho: ${nomeTam(tamStr(b))}. Puxe para mudar">${ic('canto')}</button>` : ''}</div>`;
}
/** Peça de altura natural: o que há dentro continua clicável. Em Organizar, um toque edita. */
function soltaHtml(b, org) {
  const [w, h] = tamDe(b); const id = esc(b.id); const p = pecaHtml(b); const [ap, st] = aparenciaDe(b); const rot = esc(p.rot); return `<div class="bl solta k-${b.t}${p.cls || ''}${ap}${w >= 6 ? ' linha' : ''}${h > 1 ? ' alta' : ''}" style="${esc(st)}--w:${w};--w4:${EM4[Math.min(6, w)]};--h:${h}" data-bloco="${id}">${p.html}${org ? `<button class="bl-c" data-a="bloco-editar" data-id="${id}" aria-label="Editar: ${rot}"></button>` : ''}${org || pc() ? `<span class="bl-o"><button class="ob" data-a="bloco-editar" data-id="${id}" aria-label="Editar: ${rot}">${ic('lapis')}</button><button class="ob" data-a="bloco-tirar" data-id="${id}" aria-label="Tirar da página: ${rot}">${ic('lixo')}</button></span>${org ? `<button class="ob pg" data-pega aria-label="Arrastar: ${rot}">${ic('pega')}</button>` : ''}<button class="alca" aria-label="Tamanho. Puxe para mudar">${ic('canto')}</button>` : ''}</div>`;
}
const temDinheiro = (q) => blocosDe(A.E, q.id).some((b) => ['meta', 'kpi'].includes(b.t) && (b.un === 'R$' || b.ref?.startsWith('f:')));
const botoesVisao = (q) => (blocosDe(A.E, q.id).length ? `${temDinheiro(q) ? `<button class="ib" data-a="olho" aria-pressed="${Olho.on}" aria-label="${Olho.on ? 'Mostrar valores' : 'Ocultar valores'}">${ic(Olho.on ? 'olhoN' : 'olho')}</button>` : ''}${A.org === q.id || !pc() ? '' : `<button class="ib" data-a="estampas" aria-label="Estampas do quadro">${ic('paleta')}</button>`}${A.org === q.id ? `<button class="btn pri" data-a="organizar">Pronto</button>` : pc() ? '' : `<button class="ib" data-a="organizar" aria-label="Organizar blocos">${ic('organizar')}</button>`}` : '');

// ------------------------------------------------------------------ incluir e editar
/** Cor de quem entra: a que menos aparece no quadro. */
const corNova = (q) => { const bs = blocosDe(A.E, q).filter((b) => b.t !== 'foto'); return Object.keys(CORES).map((c) => [c, bs.filter((b) => (b.cor || 'pri') === c).length]).reduce((m, x) => (x[1] < m[1] ? x : m))[0]; };
const addBlocos = (q, xs, msg) => alterar((E) => { let o = proxOrd(E.blocos.filter((b) => b.q === q)); for (const x of xs) E.blocos.push({ id: uid('B'), q, tam: '1x1', cor: corNova(q), ...x, ord: o++ }); }, msg);
function novoBloco(q) {
  const el = abrirCamada(`<div class="grade um">${tiposDe(quadroDe(A.E, q)).map((t) => `<button class="qd" data-t="${t[0]}"><span class="mini um">${ic(t[1])}</span><span><b>${t[2]}</b><small>${t[3]}</small></span></button>`).join('')}</div>`, { titulo: quadroDe(A.E, q).m === 'pagina' ? 'Adicionar à página' : 'Adicionar ao quadro' });
  el.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { const t = b.dataset.t; if (t === 'foto') { incluirFotos(q); fecharCamada(); } else { fecharCamada(); setTimeout(() => criarBloco(q, t), 60); } }; });
}
async function incluirFotos(q, arqs) { const xs = arqs || await Fotos.escolher(true); if (!xs.length) return; const ids = await Fotos.varias(xs); if (ids.length) addBlocos(q, ids.map((foto) => ({ t: 'foto', foto, nome: '' })), ids.length === 1 ? 'Foto adicionada' : `${ids.length} fotos adicionadas`); }
async function criarBloco(q, t) {
  if (t === 'foto') { incluirFotos(q); return; } if (PECAS.includes(t)) { criarPeca(q, t); return; }
  if (t !== 'lig') { editarBloco({ q, t }); return; }
  const ref = await escolherRef(); if (!ref) return; if ('qi'.includes(ref[0])) addBlocos(q, [{ t: 'lig', ref, ...estNova(q, 'lig') }], 'Ligação adicionada'); else setTimeout(() => editarBloco({ q, t: 'meta', ref }), 60);
}
function editarBloco(b) {
  if (PECAS.includes(b.t)) { editarPeca(b); return; }
  const novo = !b.id; const C = novo ? null : comentarios(b.id); const n2 = (v) => (v === null || v === undefined ? '' : num(v).replace(/\./g, '')); const ed = { nome: '', cor: novo ? corNova(b.q) : 'pri', tam: b.t === 'meta' ? '2x1' : '1x1', ic: null, un: 'R$', ref: null, foto: null, prazo: null, teto: null, est: null, ...(novo ? estNova(b.q, b.t) : {}), ...clone(b) }; ed.tam = tamStr(ed); for (const k of ['atual', 'de', 'alvo']) ed[k] = n2(b[k]);
  const amostra = () => ({ ...clone(b), ...soAparencia(ed), id: 'previa', tam: ed.tam, nome: (ed.nome || '').trim() || { frase: 'Sua frase', meta: ed.ref ? '' : 'Sua meta' }[b.t] || '', ic: ed.ic, ...(b.t === 'meta' ? { ref: ed.ref, un: ed.un, atual: lerNum(ed.atual) || 0, alvo: lerNum(ed.alvo), de: lerNum(ed.de), prazo: ed.prazo, teto: ed.teto } : b.t === 'lig' ? { ref: ed.ref } : {}) });
  const TIT = { foto: 'Foto', frase: 'Frase', meta: 'Meta', lig: 'Ligação' }[b.t];
  const salvar = () => {
    f.ler(); const nome = ed.nome.trim(); if (b.t === 'frase' && !nome) { toast('Escreva a frase'); return; } if (b.t === 'meta' && !ed.ref && !nome) { toast('Dê um nome à meta'); return; } if (b.t === 'meta' && !ed.ref && lerNum(ed.alvo) === null) { toast('Diga o objetivo em número'); return; }
    const r = { nome, cor: ed.cor, tam: ed.tam, foto: ed.foto, est: ed.est || null }; for (const k of ['tin', 'pad', 'let', 'lay', 'fl', 'ac']) r[k] = ed[k] || undefined; if (b.t === 'meta') Object.assign(r, { ref: ed.ref, un: ed.ref ? null : ed.un.trim(), atual: ed.ref ? null : lerNum(ed.atual) || 0, alvo: lerNum(ed.alvo), de: lerNum(ed.de), prazo: ed.prazo, teto: ed.teto }); if (b.t === 'lig') r.ref = ed.ref; if (b.t !== 'foto') r.ic = ed.ic || null;
    fecharCamada(); if (novo) addBlocos(b.q, [{ t: b.t, ...r }], `${TIT} adicionada`); else alterar((E) => { const x = E.blocos.find((y) => y.id === b.id); if (x) Object.assign(x, r); }, `${TIT} atualizada`);
  };
  const ligarValor = (abre) => { escolherRef({ so: 'metricas', abre, ...(novo ? {} : { criar: (tipo) => { salvar(); fecharCamada(); criarNoFin(b.id, tipo); } }) }).then((r) => { if (r && f.corpo.isConnected) { f.ler(); ed.ref = r; ed.teto = null; f.desenhar(); } }); return false; };
  const fundo = () => `<div class="gr"><span class="rot">${b.t === 'foto' ? 'Foto' : 'Foto de fundo'}</span>${ed.foto ? `<div class="fx"><img data-foto="${esc(ed.foto)}" alt=""></div><div class="lk"><button type="button" class="link" data-f="foto">${ic('foto')} Trocar</button>${b.t === 'foto' ? '' : `<button type="button" class="link" data-f="semFoto">${ic('fechar')} Tirar</button>`}</div>` : `<button type="button" class="link" data-f="foto">${ic('foto')} Escolher foto</button>`}</div>`;
  const meta = () => { const r = ed.ref && verRef(ed.ref); const auto = r?.alvo ? `${valorCom(r.alvo, r.un)}, da origem` : ''; const teto = ed.teto ?? !!r?.teto;
    return `${campo('Nome', 'nome', ed.nome, `placeholder="${esc(r?.nome || 'Viagem, reserva, correr 10 km')}"`)}
      <div class="gr"><span class="rot">Valor atual</span>${ed.ref ? `<div class="li-ed lg"><span class="lg-b">${ic(r?.ic || 'liga')}<span>${r ? esc(r.espera ? r.nome : txtRef(r)) : 'Não existe mais'}</span></span><button type="button" class="ib" data-f="soltar" aria-label="Desligar">${ic('fechar')}</button></div>${campoRefK(ed.ref)}${ed.ref === 'f:guardado' ? `<button type="button" class="link" data-f="soUma">${ic('porco')} Acompanhar uma economia só</button>` : ''}` : `<div class="duo"><input class="inp" data-k="atual" value="${esc(ed.atual)}" ${NUMERO} placeholder="0" aria-label="Valor atual" autocomplete="off"><input class="inp" data-k="un" value="${esc(ed.un)}" placeholder="R$, kg, livros" aria-label="Unidade" maxlength="14" autocomplete="off"></div><button type="button" class="link" data-f="ligar">${ic('liga')} Buscar do Finanças, hábito ou treino</button>`}</div>
      ${chipsDe('Tipo de meta', [['0', 'Chegar a'], ['1', 'Não passar de']], teto ? '1' : '0', 'teto')}<div class="duo">${campo(teto ? 'Limite' : 'Objetivo', 'alvo', ed.alvo, `${NUMERO} placeholder="${esc(auto || (ed.ref ? 'opcional' : '0'))}"`)}${teto ? '<span></span>' : campo('Começou em', 'de', ed.de, `${NUMERO} placeholder="0"`)}</div>
      <div class="gr"><span class="rot">Prazo</span><div class="chips"><button type="button" class="chip${ed.prazo ? '' : ' on'}" data-f="prazo" data-v="">${!ed.prazo && r?.prazo ? 'Da origem' : 'Sem prazo'}</button><button type="button" class="chip${ed.prazo ? ' on' : ''}" data-f="dia">${ed.prazo ? `${ddmm(ed.prazo)}/${ed.prazo.slice(0, 4)}` : 'Escolher dia'}</button></div></div>${novo ? '' : `<button type="button" class="link" data-f="caminho">${ic('fluxo')} Caminho até a meta</button>`}`; };
  const f = formulario(novo ? `Nova ${TIT.toLowerCase()}` : TIT, ed, () => { setTimeout(() => Fotos.mostrar(f.corpo), 0); const r = b.t === 'lig' && verRef(ed.ref);
    return `${b.t === 'meta' ? meta() : b.t === 'lig' ? `<div class="gr"><span class="rot">Ligado a</span><div class="li-ed lg"><span class="lg-b">${ic(r?.ic || 'liga')}<span>${r ? esc(r.nome) : 'Não existe mais'}</span></span></div><button type="button" class="link" data-f="trocar">${ic('liga')} Trocar</button></div>` : b.t === 'frase' ? `<textarea class="inp" data-k="nome" rows="3" maxlength="240" placeholder="Escreva a frase" aria-label="Frase">${esc(ed.nome)}</textarea>` : campo('Legenda', 'nome', ed.nome, 'placeholder="Opcional" maxlength="80"')}
      ${chipsDe('Tamanho', [...Object.entries(TAMANHOS), ...(TAMANHOS[ed.tam] ? [] : [[ed.tam, nomeTam(ed.tam)]])], ed.tam, 'tam')}${b.t === 'foto' ? '' : `${campoAp(amostra())}<div class="gr"><span class="rot">Ícone</span><div class="lk">${botaoIcone({ ic: ed.ic, icor: ed.cor })}</div></div>`}${b.t === 'foto' ? fundo() : ''}${C ? C.html() : ''}
      <div class="pe"><button type="button" class="btn pri largo" data-f="ok">${novo ? 'Adicionar' : 'Salvar'}</button>${novo ? '' : `<button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir do quadro</button>`}</div>`; }, { salvar, aoFechar: () => C?.guardar(), mudar: {
    ...mudarIcone(() => f, () => ed), ...mudarAp(ed, () => f, amostra), ok: () => { salvar(); return false; }, excluir: () => { fecharCamada(); tirarBloco(b.id); return false; }, teto: (v) => { ed.teto = v === '1'; }, soltar: () => { const r = verRef(ed.ref); if (r?.v !== undefined) { ed.atual = n2(Math.round(Math.max(0, r.v) * 100) / 100); ed.un = r.un; if (!ed.nome.trim()) ed.nome = r.nome; } ed.ref = null; }, per: (v) => { ed.ref = comPer(ed.ref, v); }, fonteK: (v) => { ed.ref = comFonte(ed.ref, v); },
    caminho: () => { fecharCamada(); setTimeout(() => verCaminho(`b:${b.id}`), 80); return false; }, soUma: () => ligarValor('f'), ligar: () => ligarValor(), trocar: () => { escolherRef().then((r) => { if (!r) return; if ('qi'.includes(r[0])) { ed.ref = r; f.desenhar(); } else toast('Para mostrar um valor, adicione uma Meta'); }); return false; },
    dia: (v, bt) => { abrirCalendario(bt, ed.prazo, (d) => { f.ler(); ed.prazo = d; f.desenhar(); }); return false; }, semFoto: () => { ed.foto = null; }, foto: () => { Fotos.escolher().then((xs) => (xs.length ? Fotos.varias(xs) : [])).then(([id]) => { if (id) { f.ler(); ed.foto = id; f.desenhar(); } }); return false; },
  } });
  C?.ligar(f.corpo); if (novo && !b.ref) focar(f.corpo, '[data-k=nome]');
}
const tirarBloco = (id) => { const b = A.E.blocos.find((x) => x.id === id); const q = b?.t === 'quadro' && quadroDe(A.E, b.ref?.slice(2)); const era = q && paiDe(A.E, q); alterar((E) => { E.blocos = E.blocos.filter((x) => x.id !== id); }, era && era.id === b.q && A.E.blocos.filter((x) => x.q === b.q && x.t === 'quadro' && x.ref === b.ref).length === 1 ? `${q.nome} voltou para a lista de quadros` : 'Tirado do quadro'); };
const mudarTam = (id, tam) => alterar((E) => { const b = E.blocos.find((x) => x.id === id); const ks = Object.keys(tamanhosDe(b)); b.tam = tam || ks[(ks.indexOf(tamStr(b)) + 1) % ks.length]; });
function andarBloco(id, n) { alterar((E) => { const b = E.blocos.find((x) => x.id === id); const xs = blocosDe(E, b.q); const i = xs.indexOf(b); const j = i + n; if (j < 0 || j >= xs.length) return; xs.splice(i, 1); xs.splice(j, 0, b); xs.forEach((x, k) => { x.ord = k + 1; }); }, 'Mudou de lugar'); }
function verFoto(b) {
  const C = comentarios(b.id); const el = abrirCamada(`<div class="fv"><img data-foto="${esc(b.foto)}" alt="${esc(b.nome || 'Foto')}"><p>A foto aparece quando o aparelho em que ela foi incluída sincronizar.</p></div>${C.html()}<div class="pe"><button class="btn largo" data-ed>${ic('lapis')} Editar</button></div>`, { titulo: b.nome || 'Foto', larga: true, aoFechar: () => C.guardar() }); C.ligar(el.querySelector('.fcorpo')); Fotos.mostrar(el);
  el.querySelector('[data-ed]').onclick = () => { fecharCamada(); setTimeout(() => editarBloco(b), 60); };
}
const AC_VISAO = {
  bloco: (d) => { const b = A.E.blocos.find((x) => x.id === d.id); if (!b) return; if (b.t === 'kpi') verKpi(b); else if (b.t === 'foto') verFoto(b); else if (b.t === 'meta' && caminhoDe(A.E, `b:${b.id}`).xs.length) verCaminho(`b:${b.id}`); else if (b.t === 'frase' || !b.ref || !verRef(b.ref)) editarBloco(b); else abrirRef(b.ref); },
  'bloco-editar': (d) => { const b = A.E.blocos.find((x) => x.id === d.id); if (b) editarBloco(b); }, 'bloco-tirar': (d) => tirarBloco(d.id), 'bloco-novo': (d) => criarBloco(quadroAberto().id, d.t),
  'pagina-montar': () => montarPagina(quadroAberto().id), organizar: () => { const q = quadroAberto(); A.org = A.org === q.id ? null : q.id; render(); }, visao: (d, b) => { const r = (b || document.querySelector('.vs-bt')).getBoundingClientRect(); const xs = Visao.itens(); menuHub(xs.map(([k, n, on], i) => [n, on ? IC.ok : '', () => Visao.mudar(k), on ? 'on' : '']).flatMap((x, i) => (i && ['ag', 'soc'].includes(xs[i][0]) ? [null, x] : [x])), r.left, r.bottom + 5); }, olho: () => Olho.trocar(), estampas: () => escolherVestir(quadroAberto()),
};
function menuBloco(b) {
  const xs = blocosDe(A.E, b.q); const i = xs.findIndex((x) => x.id === b.id);
  return [...(b.ref && verRef(b.ref) ? [[b.t === 'quadro' ? 'Abrir o quadro' : 'Abrir', IC.dir, () => abrirRef(b.ref)]] : []), ['Editar', IC.lapis, () => editarBloco(b)], ...(b.t === 'meta' ? [['Caminho até a meta', IC.fluxo, () => verCaminho(`b:${b.id}`)]] : []), ...(aceitaEst(b) ? [['Aparência', IC.paleta, () => aparenciaBloco(b)]] : []), ['Comentar', IC.idioma, () => verComentarios(b.id)], null, ...Object.entries(tamanhosDe(b)).filter(([k]) => k !== tamStr(b)).map(([k, n]) => [n, IC.tam, () => mudarTam(b.id, k)]), null,
    ...(i > 0 ? [['Mover para antes', IC.esq, () => andarBloco(b.id, -1)]] : []), ...(i < xs.length - 1 ? [['Mover para depois', IC.dir, () => andarBloco(b.id, 1)]] : []), null, ['Excluir do quadro', IC.lixo, () => tirarBloco(b.id), 'perigo']];
}
// colar uma imagem com o quadro aberto (PC)
document.addEventListener('paste', (e) => { const q = !pilha.length && quadroAberto(); const fs = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith('image/')); if (temBlocos(q) && fs.length) { e.preventDefault(); incluirFotos(q.id, fs); } });
