// =====================================================================================
//  Gerador de PDF do currículo: A4, uma coluna, Helvetica (fonte padrão do PDF), texto selecionável, sem biblioteca externa
// =====================================================================================
/** Larguras dos caracteres 32 a 255 (WinAnsi), em milésimos do tamanho da fonte. */
const LARG = { n: '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500'.split(' ').map(Number), b: '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556'.split(' ').map(Number) };
const CP1252 = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
const codigo = (ch) => { const c = ch.codePointAt(0); return (c >= 32 && c <= 126) || (c >= 160 && c <= 255) ? c : CP1252[ch] || 0; };
const TROCAS = { '−': '-', '‑': '-', '‐': '-', '→': '->', '≥': '>=', '≤': '<=', '≈': '~', '\u200b': '', '\ufeff': '', '\ufe0f': '', '\u202f': ' ', '\u2009': ' ' };
/** Deixa só o que a fonte tem; o que não couber vai para "perdidos" (o app avisa). */
function textoPdf(t, perdidos) { return [...String(t ?? '').normalize('NFC').replace(/\s+/g, ' ')].map((c) => (c in TROCAS ? TROCAS[c] : codigo(c) ? c : (perdidos.add(c), ''))).join('').replace(/ +/g, ' ').replace(/ ([.,;:)])/g, '$1').trim(); }
const larguraTxt = (t, tam, b) => { let s = 0; for (const c of t) s += LARG[b ? 'b' : 'n'][codigo(c) - 32] || 0; return (s * tam) / 1000; };

/** Folha: acumula textos e linhas por página. y desce a partir do topo. */
function criarFolhas() {
  const F = { L: 595.28, A: 841.89, m: 51, base: 792, paginas: [[]], y: 51 };
  const pg = () => F.paginas[F.paginas.length - 1];
  F.util = F.L - 2 * F.m;
  F.cabe = (h) => { if (F.y + h > F.base && pg().length) { F.paginas.push([]); F.y = F.m; } };
  F.txt = (t, x, y, tam, o = {}) => { if (t) pg().push({ t, x, y, tam, b: !!o.b, cor: o.cor || 0, link: o.link, l: larguraTxt(t, tam, o.b) }); };
  F.risco = (y) => pg().push({ risco: 1, y });
  /** Quebra trechos [{t, b}] em linhas que cabem na largura. */
  F.quebrar = (trechos, larg, tam) => {
    const linhas = [[]]; let x = 0;
    const por = (p, b) => { const l = larguraTxt(p, tam, b); const esp = larguraTxt(' ', tam, b); const L = linhas[linhas.length - 1]; if (L.length && x + esp + l > larg) { linhas.push([]); x = 0; } const at = linhas[linhas.length - 1]; const u = at[at.length - 1]; if (at.length) x += esp; if (u && u.b === b) u.t += ' ' + p; else at.push({ t: p, b, x }); x += l; };
    for (const { t, b } of trechos) for (let p of t.split(' ')) { if (!p) continue; while (larguraTxt(p, tam, b) > larg) { let n = p.length - 1; while (n > 1 && larguraTxt(p.slice(0, n), tam, b) > larg) n--; por(p.slice(0, n), !!b); p = p.slice(n); } por(p, !!b); }
    return linhas.filter((l) => l.length);
  };
  F.paragrafo = (trechos, { tam = 10, alt = 13.6, x = F.m, cor } = {}) => { for (const l of F.quebrar(trechos, F.L - F.m - x, tam)) { F.cabe(alt); for (const s of l) F.txt(s.t, x + s.x, F.y + tam, tam, { b: s.b, cor }); F.y += alt; } };
  return F;
}

/** Monta o arquivo PDF (Uint8Array) a partir das páginas. */
function gravarPdf(F, { titulo, autor }) {
  const n = (v) => (Math.round(v * 100) / 100).toString(); const s8 = (t) => [...t].map((c) => { const k = codigo(c); return k === 40 || k === 41 || k === 92 ? '\\' + String.fromCharCode(k) : String.fromCharCode(k); }).join('');
  const u16 = (t) => '<FEFF' + [...Array(t.length).keys()].map((i) => t.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>';
  const obj = []; const novo = (c) => obj.push(c); const uri = (u) => `(${u.replace(/[^\x21-\x7e]/g, encodeURIComponent).replace(/[\\()]/g, '\\$&')})`;
  novo('<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true >> >>'); novo('');
  for (const f of ['Helvetica', 'Helvetica-Bold']) novo(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
  const d = new Date(); novo(`<< /Title ${u16(titulo)} /Author ${u16(autor)} /Producer (Hub) /CreationDate (D:${isoDe(d).replace(/-/g, '')}${pad2(d.getHours())}${pad2(d.getMinutes())}00) >>`);
  const filhos = [];
  for (const p of F.paginas) {
    let c = ''; const links = [];
    for (const o of p) {
      if (o.risco) { c += `0.72 G 0.6 w ${n(F.m)} ${n(F.A - o.y)} m ${n(F.L - F.m)} ${n(F.A - o.y)} l S\n`; continue; }
      c += `BT /F${o.b ? 2 : 1} ${n(o.tam)} Tf ${o.cor} g ${n(o.x)} ${n(F.A - o.y)} Td (${s8(o.t)}) Tj ET\n`;
      if (o.link) links.push(`<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${n(o.x)} ${n(F.A - o.y - 2)} ${n(o.x + o.l)} ${n(F.A - o.y + o.tam)}] /A << /S /URI /URI ${uri(o.link)} >> >>`);
    }
    novo(`<< /Length ${c.length} >>\nstream\n${c}endstream`); const cont = obj.length;
    novo(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${F.L} ${F.A}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cont} 0 R${links.length ? ` /Annots [${links.join(' ')}]` : ''} >>`); filhos.push(`${obj.length} 0 R`);
  }
  obj[1] = `<< /Type /Pages /Kids [${filhos.join(' ')}] /Count ${filhos.length} >>`;
  let s = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const pos = obj.map((c, i) => { const p = s.length; s += `${i + 1} 0 obj\n${c}\nendobj\n`; return p; }); const x = s.length;
  s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
/** Mesmas páginas em SVG, para ver antes de baixar. */
const paginaSvg = (F, p) => `<svg class="pag" viewBox="0 0 ${F.L} ${F.A}" role="img" aria-label="Página do currículo">${p.map((o) => (o.risco ? `<path d="M${F.m} ${o.y}H${F.L - F.m}" stroke="#b8b8b8" stroke-width=".6"/>` : `<text x="${o.x.toFixed(2)}" y="${o.y.toFixed(2)}" font-size="${o.tam}" ${o.b ? 'font-weight="700"' : ''} fill="${o.cor ? `rgb(${Array(3).fill(Math.round(o.cor * 255)).join()})` : '#000'}" textLength="${o.l.toFixed(2)}" lengthAdjust="spacingAndGlyphs">${esc(o.t)}</text>`)).join('')}</svg>`;
