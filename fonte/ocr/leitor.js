// Lê o texto de um print dentro do próprio aparelho (Tesseract em WebAssembly). Nada sai daqui.
// Primeiro acha os pedaços de texto na imagem (tela de app: fundo liso), depois lê um por um, que é onde o Tesseract acerta mais.
// Recebe { id, arquivo } e devolve { id, larg, alt, matiz, pedacos: [{ t, c, x0, y0, x1, y1, cor }] }, com as posições no tamanho original.
// matiz: quanto da tela tem cada cor viva, em 36 fatias de 10 graus (a cor do app ajuda a saber de que banco é).
importScripts('tesseract-core.js');
const avisar = (passo, x) => postMessage({ passo, ...x });
async function baixar(nome) {
  const r = await fetch(nome); if (!r.ok) throw new Error(`não consegui baixar o leitor (${r.status})`); const b = new Uint8Array(await r.arrayBuffer());
  return b[0] === 0x1f && b[1] === 0x8b ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : b;
}
let motor = null;
async function ligar() {
  avisar('baixando'); const [wasm, lingua] = await Promise.all([baixar('motor.bin'), baixar('por.bin')]);
  const M = await TesseractCore({ wasmBinary: wasm.buffer, print() {}, printErr() {} }); M.FS.writeFile('por.traineddata', lingua);
  const api = new M.TessBaseAPI(); if (api.Init(null, 'por', 1)) throw new Error('o leitor não abriu');
  api.SetVariable('tessedit_pageseg_mode', '7'); // uma linha por vez
  return { M, api };
}
const meio = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1] || 0; };

/** Imagem em cinza, sempre escura sobre claro. */
function cinza(px, n) { const g = new Uint8Array(n); let soma = 0; for (let i = 0; i < n; i++) { const k = i * 4; const v = (px[k] * 77 + px[k + 1] * 150 + px[k + 2] * 29) >> 8; g[i] = v; soma += v; } if (soma / n < 110) for (let i = 0; i < n; i++) g[i] = 255 - g[i]; return g; }
/** Pedaços de texto: tinta que foge do fundo de cada região, juntando letras e palavras vizinhas da mesma linha. */
function acharPedacos(g, w, h) {
  const L = 48; const cols = Math.ceil(w / L); const fundo = new Uint8Array(cols * Math.ceil(h / L)); const conta = new Uint32Array(64);
  for (let ty = 0; ty * L < h; ty++) for (let tx = 0; tx < cols; tx++) {
    conta.fill(0); for (let y = Math.max(0, ty * L - 16); y < Math.min(h, ty * L + L + 16); y += 2) for (let x = Math.max(0, tx * L - 16); x < Math.min(w, tx * L + L + 16); x += 2) conta[g[y * w + x] >> 2]++;
    let m = 0; for (let i = 1; i < 64; i++) if (conta[i] > conta[m]) m = i; fundo[ty * cols + tx] = m * 4 + 2;
  }
  const VAO = 21; const pai = []; const cx = []; const raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; }; let ant = [];
  for (let y = 0; y < h; y++) {
    const lin = ((y / L) | 0) * cols; const at = []; let ini = -1; let fim = -1; let n = 0; const fecha = () => { if (ini >= 0 && !(fim - ini > 240 && n > (fim - ini) * 0.9)) at.push({ a: ini, b: fim, n }); }; // faixa cheia é linha divisória ou barra, não letra
    for (let x = 0; x < w; x++) { const d = g[y * w + x] - fundo[lin + ((x / L) | 0)]; if (d > 44 || d < -44) { if (ini < 0 || x - fim > VAO) { fecha(); ini = x; n = 0; } fim = x; n++; } } fecha();
    for (const r of at) {
      let id = -1; for (const p of ant) if (p.a <= r.b + 1 && p.b >= r.a - 1) { const q = raiz(p.id); if (id < 0) id = q; else if (q !== id) { pai[q] = id; const A = cx[id]; const B = cx[q]; A.x0 = Math.min(A.x0, B.x0); A.x1 = Math.max(A.x1, B.x1); A.y0 = Math.min(A.y0, B.y0); A.y1 = Math.max(A.y1, B.y1); A.n += B.n; cx[q] = null; } }
      if (id < 0) { id = pai.length; pai.push(id); cx.push({ x0: r.a, x1: r.b + 1, y0: y, y1: y + 1, n: r.n }); } else { const c = cx[id]; c.x0 = Math.min(c.x0, r.a); c.x1 = Math.max(c.x1, r.b + 1); c.y1 = y + 1; c.n += r.n; }
      r.id = id;
    }
    ant = at;
  }
  let bs = cx.filter((c) => c && c.y1 - c.y0 < 110 && c.x1 - c.x0 > 1);
  // acento, pingo e traço soltos voltam para a linha de onde saíram
  const grandes = bs.filter((c) => c.y1 - c.y0 >= 11); const soltos = bs.filter((c) => c.y1 - c.y0 < 11);
  for (const s of soltos) { let m = null; let d = 1e9; for (const b of grandes) { const dx = Math.max(b.x0 - s.x1, s.x0 - b.x1, 0); const dy = Math.max(b.y0 - s.y1, s.y0 - b.y1, 0); if (dx <= VAO && dy <= 8 && dx + dy < d) { d = dx + dy; m = b; } } if (m && s.x1 - s.x0 < 60) { m.x0 = Math.min(m.x0, s.x0); m.x1 = Math.max(m.x1, s.x1); m.y0 = Math.min(m.y0, s.y0); m.y1 = Math.max(m.y1, s.y1); m.n += s.n; } }
  bs = grandes.filter((c) => c.y1 - c.y0 <= 84 && c.x1 - c.x0 >= 7);
  // dois pedaços da mesma linha, um dentro da altura do outro e quase encostados, são um só
  bs.sort((a, b) => a.x0 - b.x0); for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i]; const b = bs[j]; if (!a || !b) continue; const v = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); if (v > 0.6 * Math.min(a.y1 - a.y0, b.y1 - b.y0) && b.x0 - a.x1 <= Math.max(VAO, 0.95 * Math.min(a.y1 - a.y0, b.y1 - b.y0)) && Math.max(a.y1 - a.y0, b.y1 - b.y0) < 60) { a.x1 = Math.max(a.x1, b.x1); a.y0 = Math.min(a.y0, b.y0); a.y1 = Math.max(a.y1, b.y1); a.n += b.n; bs[j] = null; } }
  return bs.filter((c) => c && c.n / ((c.x1 - c.x0) * (c.y1 - c.y0)) < 0.75);
}
/** Cor da tinta: média dos pontos que mais fogem do fundo. */
function corDe(px, w, h, p) {
  const f = [0, 0, 0]; let n = 0; for (let x = p.x0; x < p.x1; x += 2) for (const y of [Math.max(0, p.y0 - 4), Math.min(h - 1, p.y1 + 3)]) { const k = (y * w + x) * 4; for (let i = 0; i < 3; i++) f[i] += px[k + i]; n++; } for (let i = 0; i < 3; i++) f[i] /= n || 1;
  const s = [0, 0, 0]; let m = 0; for (let y = p.y0; y < p.y1; y++) for (let x = p.x0; x < p.x1; x++) { const k = (y * w + x) * 4; const d = Math.abs(px[k] - f[0]) + Math.abs(px[k + 1] - f[1]) + Math.abs(px[k + 2] - f[2]); if (d > 170) { for (let i = 0; i < 3; i++) s[i] += px[k + i]; m++; } }
  return m ? s.map((v) => Math.round(v / m)) : null;
}
function matizDe(px, w, h) {
  const m = new Array(36).fill(0); let n = 0; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const k = (y * w + x) * 4; const r = px[k]; const g = px[k + 1]; const b = px[k + 2]; n++; const mx = Math.max(r, g, b); const d = mx - Math.min(r, g, b); if (d < 80 || mx < 95) continue; const t = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; m[Math.min(35, Math.floor(t * 6))]++; }
  return m.map((v) => +(v / n).toFixed(5));
}
/** Centavos pequenos e no alto ("R$ 12⁵⁰"): devolve onde eles começam, ou 0. */
function ondeCentavos(g, w, b) {
  const borda = []; for (let x = b.x0; x < b.x1; x += 3) borda.push(g[Math.max(0, b.y0 - 4) * w + x]); const fundo = meio(borda); const letras = []; let a = null;
  for (let x = b.x0; x <= b.x1; x++) { let t = -1; let f = -1; if (x < b.x1) for (let y = b.y0; y < b.y1; y++) if (fundo - g[y * w + x] > 60) { if (t < 0) t = y; f = y; } if (t >= 0) { if (!a) { a = { x, t, f }; letras.push(a); } a.t = Math.min(a.t, t); a.f = Math.max(a.f, f); } else a = null; }
  if (letras.length < 4) return 0; const alta = Math.max(...letras.map((l) => l.f - l.t)); const pe = meio(letras.map((l) => l.f)); let i = letras.length; while (i > 0 && letras[i - 1].f - letras[i - 1].t < alta * 0.72 && letras[i - 1].f < pe - alta * 0.14) i--;
  return letras.length - i >= 1 && letras.length - i <= 3 && i > 2 ? letras[i].x : 0;
}
onmessage = async ({ data: { id, arquivo } }) => {
  try {
    motor ??= ligar(); const { M, api } = await motor; const img = await createImageBitmap(arquivo);
    const pintar = (esc) => { const w = Math.round(img.width * esc); const h = Math.round(img.height * esc); const c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(img, 0, 0, w, h); const px = c.getImageData(0, 0, w, h).data; const g = cinza(px, w * h); return { px, g, w, h, bs: acharPedacos(g, w, h) }; };
    // celular: largura de 1080. Letra pequena (print de computador, imagem reduzida) é ampliada
    let esc = img.width > img.height ? 1 : Math.min(2.5, Math.max(0.6, 1080 / img.width)); let q = pintar(esc); const alt = meio(q.bs.map((b) => b.y1 - b.y0)); if (alt && alt < 20 && esc < 2.5 && img.width * img.height * (26 / alt) ** 2 * esc * esc < 16e6) { esc *= 26 / alt; q = pintar(esc); }
    const { px, g, w, h } = q; const cab = new TextEncoder().encode(`P5\n${w} ${h}\n255\n`); const pgm = new Uint8Array(cab.length + g.length); pgm.set(cab); pgm.set(g, cab.length); M.FS.writeFile('/input', pgm); api.SetImageFile();
    const bs = q.bs.sort((a, b) => a.y0 - b.y0).slice(0, 1500); const out = [];
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i]; if (i % 6 === 0) avisar('lendo', { id, p: i / bs.length }); const m = 9; const x = Math.max(0, b.x0 - m); const y = Math.max(0, b.y0 - m);
      const ler = (xa, xb) => { api.SetRectangle(xa, y, xb - xa, Math.min(h, b.y1 + m) - y); api.Recognize(null); return api.GetUTF8Text().trim().replace(/\s+/g, ' '); };
      let t = ler(x, Math.min(w, b.x1 + m)); if (!t) continue;
      if (/R\s*[$S5]/.test(t) && !/[,.]\s*\d{2}\b/.test(t)) { const c = ondeCentavos(g, w, b); if (c) { const int = ler(x, c - 1); api.SetVariable('tessedit_char_whitelist', '0123456789'); const cent = ler(c - 3, Math.min(w, b.x1 + m)).replace(/\D/g, ''); api.SetVariable('tessedit_char_whitelist', ''); if (/\d$/.test(int) && cent.length === 2) t = `${int},${cent}`; } }
      out.push({ t, c: api.MeanTextConf(), x0: Math.round(b.x0 / esc), y0: Math.round(b.y0 / esc), x1: Math.round(b.x1 / esc), y1: Math.round(b.y1 / esc), cor: /\d/.test(t) ? corDe(px, w, h, b) : null });
    }
    postMessage({ id, larg: img.width, alt: img.height, matiz: matizDe(px, w, h), pedacos: out }); img.close();
  } catch (e) { motor = null; postMessage({ id, erro: e?.message || String(e) }); }
};
