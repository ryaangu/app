// =====================================================================================
//  Notas: PDF nos cartões (item.anexos = [{id, nome, tam}]), links da anotação e o que chega pelo "compartilhar" do Android
//  O arquivo fica fora do notas.json: neste aparelho (banco "notas", anexo:<id>) e em notas-anexos/ na pasta dos dados. Sobe sozinho; nos outros aparelhos só desce ao abrir. Nunca vai para a IA
// =====================================================================================
Object.assign(IC, { enviar: '<path d="M12 15V4M8 8l4-4 4 4M6 12H5v8h14v-8h-1"/>', clipe: '<path d="M20 11.500l-8.400 8.400a5 5 0 0 1-7.100-7.100l8.900-8.900a3.400 3.400 0 0 1 4.800 4.800l-8.800 8.800a1.700 1.700 0 0 1-2.400-2.400l8-8"/>' });
const MAX_ANEXO = 20 * 1048576; const tamanhoTxt = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${num(Math.round(n / 104857.6) / 10)} MB`);
/** Anexos que alguém usa: cartões, modelos e o que está no arquivo. */
const anexosEmUso = (E) => [...new Map([...E.itens, ...[...E.modelos.flatMap((m) => m.junto), ...E.arquivo.flatMap((a) => a.junto)].map(([, r]) => r)].flatMap((r) => r.anexos || []).map((x) => [x.id, x])).values()];
const Anexos = {
  trab: false,
  caminho(id) { return `${Nuvem.pasta()}/notas-anexos/${id}.pdf`; },
  /** Confere se é PDF de verdade (pelo começo do arquivo) e guarda. Devolve {id, nome, tam} ou o motivo de não dar. */
  async guardar(arq) {
    if (arq.size > MAX_ANEXO) return `${arq.name || 'O arquivo'} passa de 20 MB`; const ini = new TextDecoder('latin1').decode(await arq.slice(0, 1024).arrayBuffer()); if (!ini.includes('%PDF-')) return `${arq.name || 'O arquivo'} não é um PDF`;
    const id = uid('A'); await Local.gravar(`anexo:${id}`, new Blob([await arq.arrayBuffer()], { type: 'application/pdf' })); return { id, nome: String(arq.name || 'Documento.pdf').slice(0, 120), tam: arq.size };
  },
  async varios(arqs) { const ok = []; const ruins = []; for (const a of arqs) { try { const r = await this.guardar(a); if (typeof r === 'string') ruins.push(r); else ok.push(r); } catch { ruins.push(`Não consegui guardar ${a.name || 'o arquivo'}`); } } if (ruins.length) toast(ruins.join('. ')); return ok; },
  escolher() { return new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/pdf,.pdf'; i.multiple = true; i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]); i.click(); }); },
  /** O arquivo, daqui ou do OneDrive (e então fica guardado aqui também). null = não dá agora. */
  async pegar(id) {
    const b = await Local.ler(`anexo:${id}`); if (b instanceof Blob) return b; if (!Nuvem.ativo() || !navigator.onLine) return null;
    const r = await Nuvem.pedir(Nuvem.local(this.caminho(id))); if (!r.ok) return null; const u = (await r.json())['@microsoft.graph.downloadUrl']; const c = u ? await fetch(u) : await Nuvem.pedir(`${Nuvem.local(this.caminho(id))}:/content`); if (!c.ok) return null;
    const n = new Blob([await c.arrayBuffer()], { type: 'application/pdf' }); await Local.gravar(`anexo:${id}`, n); return n;
  },
  /** Sobe os que só existem aqui. Mudou a pasta dos dados: sobe todos os que este aparelho tem. */
  async sincronizar() {
    if (this.trab || !Nuvem.ativo()) return; this.trab = true;
    try {
      const pasta = Nuvem.pasta(); let f = await Local.ler('anexosNuvem'); if (!f || f.pasta !== pasta) f = { pasta, ids: [] };
      for (const { id } of anexosEmUso(A.E)) { if (f.ids.includes(id)) continue; const b = await Local.ler(`anexo:${id}`); if (!(b instanceof Blob)) continue; const r = await Nuvem.pedir(`${Nuvem.local(this.caminho(id))}:/content`, { method: 'PUT', body: b, headers: { 'Content-Type': 'application/pdf' } }); if (r.ok) { f.ids.push(id); await Local.gravar('anexosNuvem', f); } }
    } catch { /* tenta de novo na próxima sincronização */ }
    this.trab = false;
  },
  /** PC: abre numa janela do app. Toque: o Android não mostra PDF dentro do app, então entrega o arquivo para o leitor do aparelho. */
  async abrir(x) {
    const espera = setTimeout(() => toast('Buscando no OneDrive'), 500); let b = null; try { b = await this.pegar(x.id); } catch { /* */ } clearTimeout(espera);
    if (!b) { toast(navigator.onLine ? 'Este PDF ainda não chegou ao OneDrive. Abra o Notas no aparelho em que ele foi anexado' : 'Este PDF não está neste aparelho. Conecte-se para baixar'); return; }
    const u = URL.createObjectURL(b); if (!pc()) { this.baixar(u, x.nome); setTimeout(() => URL.revokeObjectURL(u), 60000); toast('PDF baixado. Toque no aviso do aparelho para abrir'); return; }
    const el = abrirCamada(`<iframe class="ax-pdf" src="${u}" title="${esc(x.nome)}"></iframe><div class="pe"><button type="button" class="btn largo" data-ax-baixa>${ic('baixar')} Baixar</button></div>`, { titulo: x.nome, larga: true, aoFechar: () => URL.revokeObjectURL(u) }); el.querySelector('.folha').classList.add('ax-f'); el.querySelector('[data-ax-baixa]').onclick = () => this.baixar(u, x.nome);
  },
  baixar(u, nome) { const a = document.createElement('a'); a.href = u; a.download = /\.pdf$/i.test(nome) ? nome : `${nome}.pdf`; document.body.appendChild(a); a.click(); a.remove(); },
  async mandar(x) { const b = await this.pegar(x.id).catch(() => null); if (!b) { toast('Este PDF não está neste aparelho'); return; } try { await navigator.share({ files: [new File([b], /\.pdf$/i.test(x.nome) ? x.nome : `${x.nome}.pdf`, { type: 'application/pdf' })] }); } catch { /* desistiu */ } },
};
const seloAnexo = (t) => (t.anexos?.length ? `<span class="lgs" role="img" aria-label="${plural(t.anexos.length, 'PDF anexado', 'PDFs anexados')}">${ic('clipe')} ${t.anexos.length}</span>` : '');
const linksDe = (txt) => [...new Set((txt || '').match(/https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)*]/g) || [])].slice(0, 4); const siteDe = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'link'; } };
/** Na janela do cartão: os links da anotação (o texto é um campo de escrever, então o link abre por aqui) e os PDFs. */
const podeMandar = () => !pc() && !!navigator.canShare;
const campoAnexos = (ed) => `${linksDe(ed.txt).map((u) => `<a class="btn largo ax-l" href="${esc(u)}" target="_blank" rel="noopener">${ic('liga')} <span>Abrir ${esc(siteDe(u))}</span></a>`).join('')}${ed.anexos?.length ? `<div class="gr" role="group" aria-label="PDFs"><span class="rot">PDF</span>${ed.anexos.map((x, i) => `<div class="li-ed lg"><button type="button" class="lg-b" data-f="anexoAbre" data-v="${i}">${ic('clipe')}<span class="tx">${esc(x.nome)}<small>${tamanhoTxt(x.tam || 0)}</small></span></button>${podeMandar() ? `<button type="button" class="ib" data-f="anexoManda" data-v="${i}" aria-label="Compartilhar ${esc(x.nome)}">${ic('enviar')}</button>` : ''}<button type="button" class="ib" data-f="anexoTira" data-v="${i}" aria-label="Tirar ${esc(x.nome)}">${ic('fechar')}</button></div>`).join('')}<button type="button" class="link" data-f="anexa">${ic('mais')} Outro PDF</button></div>` : ''}`;
const mudarAnexos = (ed, f, gravar) => ({
  anexa: () => { Anexos.escolher().then((xs) => (xs.length ? Anexos.varios(xs) : [])).then((ok) => { if (!ok.length) return; f().ler(); ed.anexos = [...(ed.anexos || []), ...ok]; gravar(); if (f().el.isConnected) f().desenhar(); if (Nuvem.ativo()) Anexos.sincronizar(); }); return false; },
  anexoAbre: (i) => { Anexos.abrir(ed.anexos[i]); return false; }, anexoManda: (i) => { Anexos.mandar(ed.anexos[i]); return false; }, anexoTira: (i) => { ed.anexos.splice(i, 1); },
});

// ------------------------------------------------------------------ compartilhar do Android: o sw.js guarda em "recebidos-notas" e abre #recebido
/** Título e anotação a partir do que o outro app mandou: cada um manda de um jeito (o link vem no texto, no endereço ou nos dois). */
function lerCompartilhado({ titulo = '', texto = '', url = '' }) {
  const link = url || linksDe(texto)[0] || ''; const sobra = (link ? texto.split(link).join(' ') : texto).replace(/[ \t]+/g, ' ').trim(); let nome = titulo.trim(); let resto = sobra;
  if (!nome) { const [l1, ...ls] = sobra.split('\n').map((l) => l.trim()).filter(Boolean); nome = (l1 || '').replace(/^["“]|["”]$/g, ''); if (nome.length > 90) nome = `${nome.slice(0, 87).replace(/\s+\S*$/, '')}…`; else resto = ls.join('\n'); }
  if (norm(resto) === norm(nome)) resto = ''; return { nome: (nome || (link ? siteDe(link) : '')).slice(0, 200), txt: [resto, link].filter(Boolean).join('\n').slice(0, 20000) };
}
async function receberNoNotas() {
  if (!('caches' in window)) return; const c = await caches.open('recebidos-notas'); const ks = await c.keys(); if (!ks.length) return; let t = {}; const pdfs = [];
  for (const k of ks) { const r = await c.match(k); if ((r.headers.get('content-type') || '').includes('json')) t = await r.json().catch(() => ({})); else pdfs.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nome') || 'Documento.pdf'), { type: 'application/pdf' })); await c.delete(k); }
  const anexos = pdfs.length ? await Anexos.varios(pdfs) : []; const x = lerCompartilhado(t); if (!x.nome && anexos.length) x.nome = anexos[0].nome.replace(/\.pdf$/i, ''); if (!x.nome && !x.txt && !anexos.length) return;
  abrirCartao({ ...x, anexos, jaGrava: true }); if (Nuvem.ativo()) Anexos.sincronizar();
}
