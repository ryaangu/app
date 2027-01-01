// =====================================================================================
//  Notas: mapa de ligações e dependências (#mapa). Só lê: nada novo é gravado, as linhas saem do que já existe (grafo)
//  nós: q:<quadro> i:<cartão> h:<hábito> x:<exercício> f:<valor do Finanças> t:<tag> · linhas: dep (a libera b), liga, dentro (página → o que ela mostra), tem (quadro → cartão)
//  Ligação nova entre coisas do Notas entra em grafo(). Valor do Finanças nunca é desenhado no mapa: só no painel, por valorCom
// =====================================================================================
IC.mapa = '<circle cx="6" cy="7" r="2.500"/><circle cx="18" cy="6" r="2.500"/><circle cx="12" cy="18" r="2.500"/><path d="M8.500 6.800l7-.5M7.200 9.200l3.600 6.600M16.800 8.200l-3.600 7.600"/>';
const noDe = (ref) => { const [k, id, p] = String(ref || '').split(':'); return k === 'h' ? `h:${id}` : k === 'k' ? (p && p !== '*' && p[0] !== '#' ? `q:${p}` : null) : ref || null; };
/** {nos: Map id → {id, k, nome, ic, cor, ok, trava, grau}, ls: [{a, b, t}]}. todos: os cartões abertos sem ligação também. */
function grafo(E, { todos = false, fin = true, tags = false, feitos = true } = {}) {
  const nos = new Map(); const ls = []; const vistas = new Set(); const itens = new Map(E.itens.map((t) => [t.id, t])); const quer = new Set();
  const poe = (id) => {
    if (!id) return null; if (nos.has(id)) return nos.get(id); const k = id[0]; const u = id.slice(2); let n = null;
    if (k === 'q') { const q = quadroDe(E, u); if (q) n = { nome: q.nome, ic: iconeQuadro(q), cor: q.icor }; } else if (k === 'i') { const t = itens.get(u); if (t && (feitos || !t.ok)) n = { nome: t.nome, ic: t.ic || 'nota', cor: t.icor, ok: !!t.ok, trava: !t.ok && travas(E, t).length } ; }
    else if (k === 'h') { const h = E.habitos.find((x) => x.id === u); if (h) n = { nome: h.nome, ic: h.ic }; } else if (k === 'x') { const x = E.exercicios.find((y) => y.id === u); if (x) n = { nome: x.nome, ic: 'halter' }; }
    else if (k === 'f') { if (!fin) return null; const r = Fin.C && Fin.medir(id); if (r) n = { nome: r.nome, ic: 'cifrao' }; } else if (k === 't') n = { nome: u, ic: 'etiqueta' }; else if (k === 'b') { const b = E.blocos.find((x) => x.id === u); if (b && quadroDe(E, b.q)) n = { nome: b.nome || (b.ref && verRef(b.ref)?.nome) || 'Meta', ic: 'alvo', cor: b.cor }; }
    if (!n) return null; n.id = id; n.k = k; n.grau = 0; nos.set(id, n); return n;
  };
  const linha = (a, b, t) => { if (!a || !b || a === b) return; const c = `${a}|${b}|${t}`; if (vistas.has(c) || (t !== 'dep' && vistas.has(`${b}|${a}|${t}`))) return; const x = poe(a); const y = poe(b); if (!x || !y) return; vistas.add(c); ls.push({ a, b, t }); if (t !== 'tem') { x.grau++; y.grau++; } for (const r of [a, b]) if (r[0] === 'i') quer.add(r); };
  for (const q of E.quadros) poe(`q:${q.id}`);
  for (const t of E.itens) { const i = `i:${t.id}`; for (const d of t.dep || []) linha(`i:${d}`, i, 'dep'); for (const r of aponta(t)) linha(i, r, 'liga'); }
  for (const b of E.blocos) { const q = `q:${b.q}`; if (!nos.has(q)) continue; if (b.ref) linha(q, noDe(b.ref), 'dentro'); if (b.fonte && b.fonte !== '*' && b.fonte[0] !== '#') linha(q, `q:${b.fonte}`, 'dentro'); for (const r of mencoes(b.txt)) linha(q, r, 'liga'); }
  for (const n of [...nos.values()]) if (n.k === 'b') { const b = E.blocos.find((x) => x.id === n.id.slice(2)); linha(`q:${b.q}`, n.id, 'dentro'); if (b.ref) linha(n.id, noDe(b.ref), 'liga'); }
  for (const h of E.habitos) { if (h.treino) { const q = treinoDoHabito(E, h); if (q) linha(`h:${h.id}`, `q:${q.id}`, 'liga'); } if (h.leva) linha(`h:${h.id}`, `q:${h.leva}`, 'liga'); }
  if (todos) { for (const t of E.itens) if (!t.ok) { poe(`i:${t.id}`); quer.add(`i:${t.id}`); } for (const h of E.habitos) poe(`h:${h.id}`); }
  for (const r of quer) { const t = itens.get(r.slice(2)); if (t?.q && nos.has(r)) linha(`q:${t.q}`, r, 'tem'); }
  for (const n of [...nos.values()]) if ('hx'.includes(n.k)) { const x = E[n.k === 'h' ? 'habitos' : 'exercicios'].find((y) => y.id === n.id.slice(2)); linha(`q:${x.q}`, n.id, 'tem'); }
  if (tags) for (const n of [...nos.values()]) { const x = n.k === 'q' ? quadroDe(E, n.id.slice(2)) : n.k === 'i' ? itens.get(n.id.slice(2)) : null; for (const g of x?.tags || []) linha(n.id, `t:${g}`, 'tag'); }
  const com = new Set(ls.flatMap((l) => [l.a, l.b])); for (const [id, n] of nos) if (n.k !== 'q' && !com.has(id) && !(todos && 'ih'.includes(n.k))) nos.delete(id); // a ligação não existe mais ou está desligada: o ponto não fica solto
  return { nos, ls };
}
/** Só o que está a até n passos de um nó. */
function emVolta(g, id, n = 2) { const viz = vizinhos(g); const ve = new Set([id]); let ponta = [id]; for (let i = 0; i < n; i++) { const p = []; for (const a of ponta) for (const b of viz.get(a) || []) if (!ve.has(b)) { ve.add(b); p.push(b); } ponta = p; } return { nos: new Map([...g.nos].filter(([k]) => ve.has(k))), ls: g.ls.filter((l) => ve.has(l.a) && ve.has(l.b)) }; }
function vizinhos(g) { const m = new Map(); const p = (a, b) => { if (!m.has(a)) m.set(a, new Set()); m.get(a).add(b); }; for (const l of g.ls) { p(l.a, l.b); p(l.b, l.a); } return m; }
/** Dependências: só cartões com "espera" ou "libera", em níveis (0 = não espera ninguém). Dados de dois aparelhos podem dar a volta: o nível para de subir. */
function soDeps(g) {
  const ls = g.ls.filter((l) => l.t === 'dep'); const ve = new Set(ls.flatMap((l) => [l.a, l.b])); const nos = new Map([...g.nos].filter(([k]) => ve.has(k))); const nivel = new Map([...ve].map((k) => [k, 0]));
  for (let i = 0; i < nos.size; i++) { let mudou = false; for (const l of ls) if (nivel.get(l.b) < nivel.get(l.a) + 1) { nivel.set(l.b, nivel.get(l.a) + 1); mudou = true; } if (!mudou) break; } return { nos, ls, nivel };
}
/** Quantos cartões abertos esperam por este, direta ou indiretamente. */
function segura(E, id, ve = new Set()) { for (const t of liberaDe(E, id)) if (!t.ok && !ve.has(t.id)) { ve.add(t.id); segura(E, t.id, ve); } return ve.size; }

const Mapa = {
  modo: 'liga', foco: null, sel: null, busca: '', sobre: null, fixos: new Set(), pos: new Map(), cam: null, g: null, viz: null, quente: 0, op: (() => { try { return { todos: false, fin: true, tags: false, feitos: true, ...JSON.parse(localStorage.getItem('notas:mapa') || '{}') }; } catch { return { todos: false, fin: true, tags: false, feitos: true }; } })(),
  opcao(k) { this.op[k] = !this.op[k]; try { localStorage.setItem('notas:mapa', JSON.stringify(this.op)); } catch { /* */ } this.cam = null; },
  abrir(ref) { this.foco = ref; this.sel = ref; this.modo = 'liga'; this.busca = ''; this.cam = null; if (rota() === 'mapa') render(); else location.hash = 'mapa'; },
  tela() {
    Fin.pronto(); const dep = this.modo === 'dep'; if (this.foco && !grafo(A.E, { ...this.op, todos: true }).nos.has(this.foco)) this.foco = null; const nf = this.foco && grafo(A.E, { ...this.op, todos: true }).nos.get(this.foco);
    return `<header class="topo"><button class="ib so-cel seta" data-a="voltar" aria-label="Voltar">${ic('voltar')}</button><h1>Mapa</h1><button class="ib" data-a="mp-cabe" aria-label="Mostrar tudo">${ic('alvo')}</button>${dep ? '' : `<button class="ib" data-a="mp-op" aria-label="O que aparece no mapa">${ic('ajustes')}</button>`}</header><div id="sinc" class="sinc"></div>
      <div class="mp"><div class="mp-t"><div class="chips" role="group" aria-label="Ver">${[['liga', 'Ligações'], ['dep', 'Dependências']].map(([k, n]) => `<button class="chip${this.modo === k ? ' on' : ''}" aria-pressed="${this.modo === k}" data-a="mp-modo" data-v="${k}">${n}</button>`).join('')}${nf && !dep ? `<button class="chip on mp-f" data-a="mp-tudo" aria-label="Ver o mapa inteiro">${ic('fechar')}<span>Em volta de ${esc(nf.nome)}</span></button>` : ''}</div><input class="inp" id="mp-b" placeholder="Achar no mapa" aria-label="Achar no mapa" autocomplete="off" value="${esc(this.busca)}"></div>
      <div class="mp-q"><canvas class="mp-c" role="img" aria-label="Mapa das ligações. A lista ao lado traz as mesmas informações."></canvas></div><aside class="mp-p" aria-live="polite"></aside></div>`;
  },
  montar() {
    const el = document.querySelector('.mp'); if (!el) return; const c = el.querySelector('canvas'); this.c = c; const g0 = grafo(A.E, this.modo === 'dep' ? { todos: false, fin: false, feitos: true } : { ...this.op, todos: this.op.todos || !!this.foco });
    this.g = this.modo === 'dep' ? soDeps(g0) : this.foco && g0.nos.has(this.foco) ? emVolta(g0, this.foco) : g0; this.viz = vizinhos(this.g); if (this.sel && !this.g.nos.has(this.sel)) this.sel = null;
    const chave = `${this.modo}|${this.foco || ''}|${this.g.nos.size}|${this.g.ls.length}`; if (this.modo === 'dep') this.niveis(); else if (chave !== this.chave || [...this.g.nos.keys()].some((k) => !this.pos.has(k))) { this.arrumar(); if (!this.sel) this.cam = null; } this.chave = chave;
    this.medir(); this.painel(); this.gestos(c); el.querySelector('#mp-b').addEventListener('input', (e) => { this.busca = e.target.value; this.sel = null; this.painel(); this.desenhar(); });
    el.querySelector('#mp-b').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const n = this.achados()[0]; if (n) this.ir(n.id); } });
  },
  /** O quadro do mapa ocupa o que sobra da tela. */
  medir() {
    const c = this.c; const el = c?.closest('.mp'); if (!el?.isConnected) return; const barra = document.getElementById('barra'); const bt = barra && getComputedStyle(barra).display !== 'none' ? barra.offsetHeight : 0; el.style.height = `${Math.max(pc() ? 420 : 210, innerHeight - el.getBoundingClientRect().top - scrollY - bt - (pc() ? 20 : 4))}px`;
    const q = el.querySelector('.mp-q'); const dpr = Math.min(devicePixelRatio || 1, 2.5); const w = q.clientWidth; const h = q.clientHeight; this.w = w; this.h = h; c.width = w * dpr; c.height = h * dpr; c.style.width = `${w}px`; c.style.height = `${h}px`; this.dpr = dpr; if (!this.cam) this.caber(); this.desenhar();
  },
  raio(n) { return n.k === 'q' ? 9 + Math.min(9, Math.sqrt(n.grau) * 2.2) : 5 + Math.min(6, Math.sqrt(n.grau) * 1.6); },
  /** Posições por forças: todos se afastam, as linhas puxam. Sempre o mesmo desenho para os mesmos dados. */
  arrumar() {
    const ns = [...this.g.nos.values()]; const pai = new Map(); for (const l of this.g.ls) if (l.t === 'tem' && !pai.has(l.b)) pai.set(l.b, l.a); const hash = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h / 100003; };
    const nova = new Map(); ns.filter((n) => !pai.has(n.id)).forEach((n, i) => { const a = i * 2.39996; const r = 70 * Math.sqrt(i + 0.5); nova.set(n.id, { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0 }); });
    for (const n of ns) if (!nova.has(n.id)) { const p = nova.get(pai.get(n.id)) || { x: 0, y: 0 }; const a = hash(n.id) * 6.283; nova.set(n.id, { x: p.x + Math.cos(a) * 46, y: p.y + Math.sin(a) * 46, vx: 0, vy: 0 }); }
    this.pos = nova; this.fixos.clear(); const v = Math.max(60, Math.min(320, Math.round(6e7 / (ns.length * ns.length + 1)))); for (let i = 0; i < v; i++) this.passo(1 - i / v);
  },
  passo(alfa, preso) {
    const ns = [...this.g.nos.values()]; const P = ns.map((n) => this.pos.get(n.id)); const N = P.length;
    for (let i = 0; i < N; i++) { const a = P[i]; for (let j = i + 1; j < N; j++) { const b = P[j]; let dx = a.x - b.x; let dy = a.y - b.y; let d2 = dx * dx + dy * dy; if (d2 > 160000) continue; if (d2 < 1) { dx = 0.5 + i % 3; dy = 0.5 + j % 3; d2 = dx * dx + dy * dy; } const f = (1500 * alfa) / d2; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; } const gv = (this.viz?.get(ns[i].id) ? 0.032 : 0.07) * alfa; a.vx -= a.x * gv; a.vy -= a.y * gv; }
    for (const l of this.g.ls) { const a = this.pos.get(l.a); const b = this.pos.get(l.b); const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; const alvo = l.t === 'tem' ? 58 : 105; const f = ((d - alvo) / d) * (l.t === 'tem' ? 0.16 : 0.08) * alfa; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; }
    ns.forEach((n, i) => { const p = P[i]; if (n.id === preso || this.fixos.has(n.id)) { p.vx = p.vy = 0; return; } const m = Math.hypot(p.vx, p.vy); const k = m > 30 ? 30 / m : 1; p.x += p.vx * k; p.y += p.vy * k; p.vx *= 0.55; p.vy *= 0.55; });
  },
  /** Dependências: cada sequência separada das outras, da esquerda (o que vem antes) para a direita. Os nomes ficam embaixo de cada ponto. */
  niveis() {
    const g = this.g; const viz = vizinhos(g); const ve = new Set(); const grupos = []; const PX = pc() ? 200 : 118; const PY = 46;
    for (const id of g.nos.keys()) { if (ve.has(id)) continue; const xs = []; const fila = [id]; ve.add(id); while (fila.length) { const a = fila.pop(); xs.push(a); for (const v of viz.get(a) || []) if (!ve.has(v)) { ve.add(v); fila.push(v); } } grupos.push(xs); }
    const aberto = (xs) => +xs.some((k) => !g.nos.get(k).ok); const bl = grupos.map((xs) => { const por = []; for (const id of xs) (por[g.nivel.get(id)] ||= []).push(id); const cam = por.filter(Boolean); const ord = new Map(); cam.forEach((ids, n) => { if (n) { const m = (x) => { const d = g.ls.filter((l) => l.b === x).map((l) => ord.get(l.a) ?? 0); return d.reduce((u, y) => u + y, 0) / (d.length || 1); }; ids.sort((p, q) => m(p) - m(q)); } ids.forEach((id, i) => ord.set(id, i - (ids.length - 1) / 2)); }); return { cam, ord, ab: aberto(xs), h: Math.max(...cam.map((c) => c.length)) * PY + 22, w: cam.length * PX }; }).sort((p, q) => q.ab - p.ab || q.cam.length - p.cam.length || q.h - p.h);
    const q = this.c.parentElement; const larg = Math.max(...bl.map((x) => x.w), (q.clientWidth || 600) / (pc() ? 0.95 : 1)); this.pos = new Map(); let x0 = 0; let y0 = 0; let alto = 0; // em fileiras, como texto: sequência curta divide a linha com outra
    for (const x of bl) { if (x0 && x0 + x.w > larg) { x0 = 0; y0 += alto; alto = 0; } x.cam.forEach((ids, n) => ids.forEach((id, i) => this.pos.set(id, { x: x0 + n * PX, y: y0 + ((x.h - 22) / PY - ids.length) * PY / 2 + i * PY, vx: 0, vy: 0 }))); x0 += x.w; alto = Math.max(alto, x.h); } this.PX = PX; this.larg = larg;
  },
  caber() { const ps = [...this.pos].filter(([k]) => this.g.nos.has(k)).map(([, p]) => p); if (!ps.length) { this.cam = { x: 0, y: 0, z: 1 }; return; } const xs = ps.map((p) => p.x); const ys = ps.map((p) => p.y); const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys); if (this.modo === 'dep') { const z = Math.max(pc() ? 0.72 : 0.8, Math.min(1.15, (this.w - 24) / this.larg, pc() ? (this.h - 24) / (y1 - y0 + 50) : 1)); this.cam = { z, x: x0 + (this.w / 2 - 16) / z, y: y0 + (this.h / 2 - 20) / z }; return; } this.cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 6, z: Math.max(0.1, Math.min(1.6, (this.w - 90) / (x1 - x0 + 40), (this.h - 60) / (y1 - y0 + 40))) }; },
  tela2(p) { const { x, y, z } = this.cam; return [(p.x - x) * z + this.w / 2, (p.y - y) * z + this.h / 2]; },
  achados() { const b = norm(this.busca).trim(); return b ? [...this.g.nos.values()].filter((n) => norm(n.nome).includes(b)).sort((a, c) => c.grau - a.grau) : []; },
  desenhar() { if (this.pede) return; this.pede = requestAnimationFrame(() => { this.pede = 0; this.pintar(); }); },
  pintar() {
    const c = this.c; if (!c?.isConnected || !this.cam) return; const x = c.getContext('2d'); const st = getComputedStyle(c); const V = (k) => st.getPropertyValue(k).trim(); const T = { txt: V('--txt'), t2: V('--txt2'), mut: V('--mut'), linha: V('--borda2'), pri: V('--pri'), av: V('--aviso'), fundo: V('--bg'), ok: V('--pos') }; const z = this.cam.z; const dep = this.modo === 'dep';
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, this.w, this.h); const ach = new Set(this.achados().map((n) => n.id)); const foco = this.sel || (this.g.nos.has(this.sobre) ? this.sobre : null); const luz = foco ? new Set([foco, ...(this.viz.get(foco) || [])]) : ach.size ? ach : null; const r = (n) => Math.max(2.5, this.raio(n) * Math.min(1.25, Math.max(0.45, z)));
    for (const l of this.g.ls) {
      const [ax, ay] = this.tela2(this.pos.get(l.a)); const [bx, by] = this.tela2(this.pos.get(l.b)); const meu = foco && (l.a === foco || l.b === foco); const aberta = l.t === 'dep' && !this.g.nos.get(l.a).ok; x.globalAlpha = meu ? 1 : luz ? 0.16 : l.t === 'tem' || l.t === 'tag' ? 0.5 : 0.95; x.strokeStyle = meu ? T.pri : aberta ? T.av : l.t === 'dep' ? T.mut : T.linha; x.lineWidth = meu ? 2 : l.t === 'tem' ? 1 : 1.5; x.setLineDash(l.t === 'tag' ? [2, 4] : []);
      const d = Math.hypot(bx - ax, by - ay) || 1; const ux = (bx - ax) / d; const uy = (by - ay) / d; const rb = r(this.g.nos.get(l.b)) + (l.t === 'dep' ? 3 : 0); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx - ux * rb, by - uy * rb); x.stroke(); x.setLineDash([]);
      if (l.t === 'dep') { const s = 7; const px = bx - ux * rb; const py = by - uy * rb; x.fillStyle = x.strokeStyle; x.beginPath(); x.moveTo(px, py); x.lineTo(px - ux * s - uy * s * 0.6, py - uy * s + ux * s * 0.6); x.lineTo(px - ux * s + uy * s * 0.6, py - uy * s - ux * s * 0.6); x.fill(); }
    }
    const ns = [...this.g.nos.values()].sort((a, b) => (b.id === this.sel) - (a.id === this.sel) || (luz ? luz.has(b.id) - luz.has(a.id) : 0) || (b.k === 'q') - (a.k === 'q') || b.grau - a.grau);
    for (const n of ns.slice().reverse()) {
      const [px, py] = this.tela2(this.pos.get(n.id)); const q = r(n); x.globalAlpha = luz && !luz.has(n.id) ? 0.2 : n.ok ? 0.55 : 1; const k = n.id === this.sel ? T.pri : n.cor ? this.corDe(n.cor, st) : n.k === 'q' ? T.t2 : T.mut;
      x.beginPath(); x.arc(px, py, q, 0, 6.3); x.fillStyle = T.fundo; x.fill(); if (n.k === 'f' || n.k === 't') { x.strokeStyle = k; x.lineWidth = 2; x.stroke(); } else { x.fillStyle = k; x.fill(); } if (n.trava) { x.beginPath(); x.arc(px, py, q + 3, 0, 6.3); x.strokeStyle = T.av; x.lineWidth = 2; x.stroke(); }
      if (n.ok && q > 5) { x.beginPath(); x.moveTo(px - q * 0.4, py); x.lineTo(px - q * 0.08, py + q * 0.32); x.lineTo(px + q * 0.42, py - q * 0.3); x.strokeStyle = T.fundo; x.lineWidth = 1.6; x.stroke(); }
    }
    // nomes: os mais importantes primeiro, sem um cobrir o outro
    const caixas = []; x.textAlign = 'center'; x.textBaseline = 'top'; for (const n of ns) {
      const claro = luz?.has(n.id); if (!claro && (luz || (!dep && n.k !== 'q' && z < 0.75))) continue; const [px, py] = this.tela2(this.pos.get(n.id)); if (px < -60 || px > this.w + 60 || py < -30 || py > this.h + 10) continue; x.font = `${n.k === 'q' || n.id === this.sel ? 600 : 400} ${n.k === 'q' ? 13 : 12}px 'DM Sans', system-ui, sans-serif`;
      const max = dep ? Math.max(60, this.PX * z - 16) : 170; x.textAlign = dep ? 'left' : 'center'; const e = dep ? px - 7 : px; let t = n.nome; if (x.measureText(t).width > max) { while (t.length > 4 && x.measureText(`${t}…`).width > max) t = t.slice(0, -1); t = `${t.trimEnd()}…`; } const w = x.measureText(t).width; const y = py + r(n) + (n.trava ? 7 : 4); const tx = dep ? e : px; const cx = { a: dep ? tx - 2 : px - w / 2 - 3, b: dep ? tx + w + 2 : px + w / 2 + 3, c: y - 1, d: y + 15 }; if (n.id !== this.sel && caixas.some((o) => cx.a < o.b && cx.b > o.a && cx.c < o.d && cx.d > o.c)) continue; caixas.push(cx);
      x.globalAlpha = n.ok && !claro ? 0.65 : 1; x.lineWidth = 3.5; x.lineJoin = 'round'; x.strokeStyle = T.fundo; x.strokeText(t, tx, y); x.fillStyle = n.k === 'q' || claro ? T.txt : T.t2; x.fillText(t, tx, y);
    } x.globalAlpha = 1;
  },
  corDe(k, st) { const v = cor(k); const m = /var\((--[\w-]+)\)/.exec(v); return m ? st.getPropertyValue(m[1]).trim() : v; },
  noEm(px, py, folga = 14) { let melhor = null; let dm = 1e9; for (const n of this.g.nos.values()) { const [x, y] = this.tela2(this.pos.get(n.id)); const d = Math.hypot(px - x, py - y) - this.raio(n) * Math.min(1.25, Math.max(0.45, this.cam.z)); if (d < folga && d < dm) { dm = d; melhor = n; } } return melhor; },
  zoom(f, px, py) { const k = this.cam; const z = Math.max(0.1, Math.min(4, k.z * f)); const mx = (px - this.w / 2) / k.z + k.x; const my = (py - this.h / 2) / k.z + k.y; k.x = mx - (px - this.w / 2) / z; k.y = my - (py - this.h / 2) / z; k.z = z; this.desenhar(); },
  gestos(c) {
    const dedos = new Map(); let g = null; const onde = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', (e) => { if (e.button) { this.apontado = this.noEm(...onde(e))?.id || null; return; } try { c.setPointerCapture(e.pointerId); } catch { /* */ } const p = onde(e); dedos.set(e.pointerId, p); const n = this.noEm(...p, e.pointerType === 'mouse' ? 5 : 16); this.apontado = n?.id || null; g = dedos.size === 1 ? { p, n, andou: false } : { dois: true }; });
    c.addEventListener('pointermove', (e) => {
      const p = onde(e); if (!dedos.has(e.pointerId)) { if (e.pointerType === 'mouse') { const n = this.noEm(...p, 5); c.style.cursor = n ? 'pointer' : 'grab'; if ((n?.id || null) !== this.sobre) { this.sobre = n?.id || null; this.desenhar(); } } return; } const era = dedos.get(e.pointerId);
      if (dedos.size === 2) { const o = [...dedos].find(([k]) => k !== e.pointerId)[1]; const d0 = Math.hypot(era[0] - o[0], era[1] - o[1]); const d1 = Math.hypot(p[0] - o[0], p[1] - o[1]); this.cam.x -= (p[0] - era[0]) / 2 / this.cam.z; this.cam.y -= (p[1] - era[1]) / 2 / this.cam.z; if (d0 > 8) this.zoom(d1 / d0, (p[0] + o[0]) / 2, (p[1] + o[1]) / 2); dedos.set(e.pointerId, p); return; }
      if (!g || g.dois) { dedos.set(e.pointerId, p); return; } if (!g.andou && Math.hypot(p[0] - g.p[0], p[1] - g.p[1]) < 6) return; g.andou = true; dedos.set(e.pointerId, p);
      if (g.n) { const q = this.pos.get(g.n.id); q.x += (p[0] - era[0]) / this.cam.z; q.y += (p[1] - era[1]) / this.cam.z; this.preso = g.n.id; this.fixos.add(g.n.id); if (this.modo === 'liga' && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.mola(); } else { this.cam.x -= (p[0] - era[0]) / this.cam.z; this.cam.y -= (p[1] - era[1]) / this.cam.z; } this.desenhar();
    });
    c.addEventListener('pointerleave', () => { if (this.sobre) { this.sobre = null; this.desenhar(); } });
    const fim = (e, vale) => { if (!dedos.delete(e.pointerId)) return; this.preso = null; if (vale && g && !g.dois && !g.andou && !document.querySelector('.mhub')) this.marcar(g.n?.id || null); if (!dedos.size) g = null; else g = { dois: true }; };
    c.addEventListener('pointerup', (e) => fim(e, true)); c.addEventListener('pointercancel', (e) => fim(e, false)); c.addEventListener('dblclick', (e) => { const n = this.noEm(...onde(e), 5); if (n) this.abrirNo(n.id); });
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-Math.max(-80, Math.min(80, e.deltaY)) * 0.0035), ...onde(e)); }, { passive: false });
  },
  /** Puxando um ponto, os vizinhos vêm junto e assentam; ele fica onde o dono deixou. */
  mola() { this.quente = 26; if (this.indo || this.g.nos.size > 400) return; this.indo = true; const f = () => { if (!this.c?.isConnected || this.quente-- <= 0) { this.indo = false; return; } this.passo(Math.min(0.5, this.quente / 40), this.preso); this.pintar(); requestAnimationFrame(f); }; requestAnimationFrame(f); },
  marcar(id) { const era = this.sel; this.sel = id; if (era !== id) this.painel(); this.desenhar(); },
  ir(id) { this.sel = id; this.painel(); const p = this.pos.get(id); this.cam.x = p.x; this.cam.y = p.y; this.cam.z = Math.max(this.cam.z, 0.9); this.desenhar(); },
  abrirNo(id) { if (id[0] === 't') { A.tag = id.slice(2); location.hash = 'quadros'; } else abrirRef(id); },
  menu() { const id = this.apontado; const u = id?.slice(2); const E = A.E; if (!id) return [['Mostrar tudo', IC.alvo, () => AC['mp-cabe']()]]; const volta = ['Só em volta deste', IC.mapa, () => this.abrir(id)]; const t = id[0] === 'i' && E.itens.find((x) => x.id === u); const q = id[0] === 'q' && quadroDe(E, u); const h = id[0] === 'h' && E.habitos.find((x) => x.id === u); return [volta, null, ...(t ? menuCartao(t) : q ? menuQuadro(q) : h ? menuHabito(h, hojeISO()) : [['Abrir', IC.dir, () => this.abrirNo(id)]])].filter((x) => !x || x[0] !== 'Ver no mapa'); },
  painel() {
    const el = this.c?.closest('.mp')?.querySelector('.mp-p'); if (!el) return; const g = this.g; const E = A.E; const no = (n, sub) => `<button type="button" class="item sozinho${n.ok ? ' feito' : ''}" data-a="mp-no" data-v="${esc(n.id)}"><span class="bol">${ic(n.ic)}</span><span class="tx"><b>${esc(n.nome)}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`; const grupo = (t, xs) => (xs.length ? `<h2 class="sec">${t}</h2><div class="lista">${xs.join('')}</div>` : ''); el.scrollTop = 0;
    if (this.busca.trim() && !this.sel) { const xs = this.achados(); el.innerHTML = xs.length ? grupo(plural(xs.length, 'achado', 'achados'), xs.slice(0, 20).map((n) => no(n))) : '<p class="txt">Nada com esse nome no mapa.</p>'; return; }
    const n = this.sel && g.nos.get(this.sel); el.classList.toggle('no', !!n);
    if (n) {
      const par = (f, t) => g.ls.filter(f).map((l) => g.nos.get(l.a === n.id ? l.b : l.a)).map((x) => no(x, t?.(x))); const r = 'th'.includes(n.k) ? null : verRef(n.id); const t = n.k === 'i' && E.itens.find((x) => x.id === n.id.slice(2)); const nSeg = t && !t.ok ? segura(E, t.id) : 0;
      const sub = n.k === 't' ? 'Tag' : n.k === 'h' ? 'Hábito' : n.k === 'f' ? `Finanças${r?.v === undefined ? '' : ` · ${valorCom(r.v, 'R$')}`}` : esc(r?.sub || '');
      el.innerHTML = `<div class="mp-n"><span class="bol">${ic(n.ic)}</span><span class="tx"><b>${esc(n.nome)}</b><small>${sub}</small></span><button type="button" class="ib" data-a="mp-no" data-v="" aria-label="Fechar">${ic('fechar')}</button></div>${n.trava ? `<p class="mp-tr">${ic('cadeado')} Espera ${plural(n.trava, 'cartão', 'cartões')}</p>` : ''}${nSeg ? `<p class="mp-tr">${ic('cadeado')} ${plural(nSeg, 'cartão espera', 'cartões esperam')} por este</p>` : ''}
        <div class="mp-b"><button type="button" class="btn" data-a="mp-abre" data-v="${esc(n.id)}">Abrir</button>${this.foco === n.id || this.modo === 'dep' ? '' : `<button type="button" class="btn" data-a="mp-volta" data-v="${esc(n.id)}">Só em volta</button>`}${t ? `<button type="button" class="btn" data-a="mp-liga" data-v="${esc(t.id)}">Ligar</button><button type="button" class="btn" data-a="mp-dep" data-v="${esc(t.id)}">Esperar outro</button>` : ''}${'bi'.includes(n.k) || (n.k === 'q' && caminhoDe(E, n.id).xs.length) ? `<button type="button" class="btn" data-a="caminho" data-v="${esc(n.id)}">Caminho</button>` : ''}</div>
        ${grupo('Só depois de', par((l) => l.t === 'dep' && l.b === n.id))}${grupo('Libera', par((l) => l.t === 'dep' && l.a === n.id))}${grupo('Ligado a', par((l) => l.t === 'liga' && (l.a === n.id || l.b === n.id)))}${grupo('Aparece em', par((l) => l.t === 'dentro' && l.b === n.id))}${grupo('Mostra', par((l) => l.t === 'dentro' && l.a === n.id))}${grupo('No quadro', par((l) => l.t === 'tem' && l.b === n.id))}${grupo('Com ligação, neste quadro', par((l) => l.t === 'tem' && l.a === n.id))}${grupo(n.k === 't' ? 'Com esta tag' : 'Tags', par((l) => l.t === 'tag' && (l.a === n.id || l.b === n.id)))}`; return;
    }
    const ns = [...g.nos.values()]; const trancam = E.itens.filter((t) => !t.ok && g.nos.has(`i:${t.id}`)).map((t) => [t, segura(E, t.id)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5); const segs = grupo('O que mais segura', trancam.map(([t, k]) => no(g.nos.get(`i:${t.id}`), plural(k, 'cartão espera', 'cartões esperam'))));
    const fo = foraDeOrdem(E).length; if (this.modo === 'dep') { el.innerHTML = ns.length ? `${fo ? `<div class="mp-b"><button type="button" class="btn" data-a="ordem">${ic('cal')} ${plural(fo, 'cartão', 'cartões')} com data fora de ordem</button></div>` : ''}${segs || '<p class="txt">Nenhum cartão travado agora.</p>'}${grupo('Já dá para fazer', ns.filter((n) => !n.ok && !n.trava).slice(0, 8).map((n) => no(n)))}` : vazioHtml('Nenhum cartão depende de outro ainda. Abra um cartão e use "Espera outro".', '', 'cadeado'); return; }
    const top = ns.filter((n) => n.grau > 1).sort((a, b) => b.grau - a.grau).slice(0, 5); const sos = ns.filter((n) => n.k === 'q' && !n.grau && !this.viz.get(n.id)?.size);
    el.innerHTML = `<p class="txt">${plural(ns.length, 'item', 'itens')} e ${plural(g.ls.filter((l) => l.t !== 'tem').length, 'ligação', 'ligações')}. Toque em um ponto para ver o que ele liga.</p>${((k) => (k ? `<div class="mp-b"><button type="button" class="btn" data-a="sugestoes">${ic('liga')} ${plural(k, 'ligação sugerida', 'ligações sugeridas')}</button></div>` : ''))(sugerirLigas(E).length)}${grupo('Mais ligados', top.map((n) => no(n, plural(n.grau, 'ligação', 'ligações'))))}${segs}${grupo('Quadros sem ligação', sos.slice(0, 8).map((n) => no(n)))}`;
  },
  opcoes() {
    const el = abrirCamada('', { titulo: 'O que aparece no mapa' }); const c = el.querySelector('.fcorpo'); const pinta = () => { c.innerHTML = `<div class="lista">${[['todos', 'Todos os cartões abertos', 'Desligado, só os que têm ligação'], ['feitos', 'Concluídos', 'Ficam mais claros'], ['fin', 'Valores do Finanças', 'Só o nome, nunca o valor'], ['tags', 'Tags', 'Uma linha para cada item com a tag']].map(([k, n, s]) => `<button type="button" class="item sozinho" role="switch" aria-checked="${!!this.op[k]}" data-k="${k}"><span class="tx"><b>${n}</b><small>${s}</small></span><span class="cx${this.op[k] ? ' on' : ''}"><i>${ic('ok')}</i></span></button>`).join('')}</div>`; }; pinta();
    c.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; this.opcao(b.dataset.k); pinta(); render(); });
  },
};
window.addEventListener('resize', () => { if (Mapa.c?.isConnected) { Mapa.cam = null; Mapa.medir(); } }); window.addEventListener('hub:ajustes', () => Mapa.desenhar()); window.addEventListener('hub:mostrou', () => { if (Mapa.c?.isConnected) Mapa.medir(); }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setTimeout(() => Mapa.desenhar(), 50));
const AC_MAPA = {
  'mp-modo': (d) => { Mapa.modo = d.v; Mapa.sel = null; Mapa.busca = ''; Mapa.cam = null; Mapa.chave = null; render(); }, 'mp-tudo': () => { Mapa.foco = null; Mapa.cam = null; render(); }, 'mp-cabe': () => { Mapa.sel = null; Mapa.caber(); Mapa.painel(); Mapa.desenhar(); }, 'mp-op': () => Mapa.opcoes(),
  'mp-no': (d) => { if (d.v) Mapa.ir(d.v); else Mapa.marcar(null); }, 'mp-abre': (d) => Mapa.abrirNo(d.v), 'mp-volta': (d) => Mapa.abrir(d.v),
  'mp-liga': (d) => { const t = A.E.itens.find((x) => x.id === d.v); escolherRef({ fora: [...(t.liga || []), `i:${t.id}`] }).then((r) => { if (r) alterar((E) => { const x = E.itens.find((y) => y.id === t.id); x.liga = [...(x.liga || []), r]; }, 'Ligação criada'); }); },
  'mp-dep': (d) => { const t = A.E.itens.find((x) => x.id === d.v); escolherCartao('Só conclui depois de', { q: t.q, fora: (x) => x.id === t.id || t.dep?.includes(x.id) || dependeDe(A.E, x.id, t.id) }).then((id) => { if (id) alterar((E) => { const x = E.itens.find((y) => y.id === t.id); x.dep = [...(x.dep || []), id]; }, 'Dependência criada'); }); },
};
