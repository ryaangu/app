// =====================================================================================
//  Estampas dos blocos do vision board e das páginas: desenhos e degradês feitos em CSS a partir da cor do bloco
//  Registro: bloco.est = chave de ESTAMPAS (sem ela, liso). Foto de fundo vence a estampa. O desenho de cada uma está em estampas.css
// =====================================================================================
/** chave: [nome, forte?]. Forte: fundo cheio e letra branca. Suave: fundo claro (ou escuro, no tema escuro) e letra normal. */
const ESTAMPAS = { solida: ['Cor cheia', 1], degrade: ['Degradê', 1], aurora: ['Aurora', 1], poente: ['Poente', 1], ondas: ['Ondas', 1], arcos: ['Arcos', 1], faixas: ['Faixas', 1], malha: ['Pontos', 1], prisma: ['Prisma', 1], recorte: ['Recorte', 1], noite: ['Noite', 1], brisa: ['Brisa', 0], nuvem: ['Nuvem', 0], trama: ['Trama', 0], dobra: ['Dobra', 0] };
const FORTES = Object.keys(ESTAMPAS).filter((k) => ESTAMPAS[k][1]); const SUAVES = Object.keys(ESTAMPAS).filter((k) => !ESTAMPAS[k][1]);
/** Listas e quadros dentro da página e divisórias ficam lisos: ali o conteúdo já tem as próprias cores. */
const aceitaEst = (b) => ['frase', 'meta', 'lig', 'kpi'].includes(b.t) || (b.t === 'txt' && !!(b.txt || '').trim());
const estDe = (b) => (ESTAMPAS[b.est] && aceitaEst(b) && !fotoFundo(b) ? b.est : null); const estForte = (b) => !!ESTAMPAS[estDe(b)]?.[1];
const corBarras = (b) => (estForte(b) ? 'var(--tinta, #fff)' : cor(b.cor));
/** Bloco novo acompanha o quadro: se a maioria tem estampa, entra com a menos usada do mesmo grupo. */
function estNova(q, t) {
  const bs = blocosDe(A.E, q).filter((b) => aceitaEst(b) && !b.foto); const com = bs.filter(estDe); if (!aceitaEst({ t, txt: 'x' }) || com.length < 2 || com.length * 2 <= bs.length) return {};
  const g = com.filter(estForte).length * 2 >= com.length ? FORTES : SUAVES; const n = (k) => com.filter((b) => b.est === k).length; return { est: g.reduce((m, k) => (n(k) < n(m) ? k : m)) };
}
/** Veste todos os blocos do quadro de uma vez: g = 'fortes', 'suaves', 'tudo' ou '' (liso). Vizinhos nunca repetem o desenho. */
function vestirQuadro(id, g) {
  const grad = FORTES.filter((k) => k !== 'solida'); const k0 = { fortes: grad, suaves: SUAVES, padroes: Object.keys(PADROES), tudo: [...grad, ...SUAVES] }[g]; const gira = Math.floor(Math.random() * 100);
  alterar((E) => { blocosDe(E, id).filter((b) => aceitaEst(b)).forEach((b, i) => { const x = E.blocos.find((y) => y.id === b.id); if (!k0) { delete x.est; delete x.pad; return; } const v = k0[(gira + i * (k0.length > 13 ? 5 : 3)) % k0.length]; if (g === 'padroes') { x.pad = v; x.est = 'solida'; } else { x.est = v; delete x.pad; } }); }, k0 ? 'Quadro vestido' : 'Blocos lisos');
}
function escolherVestir(q) {
  const ops = [['fortes', 'Cheias', 'Degradês e desenhos com letra branca'], ['padroes', 'Padrões', 'Cor cheia com um desenho por cima'], ['suaves', 'Suaves', 'Fundo claro, só um toque de cor'], ['tudo', 'Misturadas', 'Um pouco de cada'], ['', 'Lisos', 'Como era antes']]; const am = { fortes: ['aurora', 'arcos', 'prisma'], suaves: ['brisa', 'dobra', 'trama'], tudo: ['ondas', 'nuvem', 'recorte'], '': [null, null, null], padroes: ['relevo', 'escamas', 'circulos'] }; const cs = ['cartao', 'economia', 'diario'];
  const el = abrirCamada(`<p class="dica">Muda todos os blocos deste quadro de uma vez. Cada um guarda a sua cor, e fotos continuam na frente. Tocar de novo sorteia outra combinação.</p><div class="grade um">${ops.map(([k, n, s]) => `<button type="button" class="qd" data-g="${k}"><span class="est-am">${am[k].map((e, i) => (k === 'padroes' ? `<i class="est e-solida forte pd" style="--c:${['#123A66', '#0E4536', '#6B1830'][i]};${esc(estiloPad(e))}--po:.5"></i>` : `<i class="${e ? `est e-${e}${ESTAMPAS[e][1] ? ' forte' : ''}` : 'liso'}" style="--c:${cor(cs[i])}"></i>`)).join('')}</span><span><b>${n}</b><small>${s}</small></span></button>`).join('')}</div>`, { titulo: 'Estampas do quadro' });
  el.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { fecharCamada(); vestirQuadro(q.id, b.dataset.g); }; });
}
