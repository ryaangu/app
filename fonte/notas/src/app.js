// =====================================================================================
//  Notas: estado, gravação, desfazer e sincronização
// =====================================================================================
const Local = criarBanco('notas', 'notas:');
const A = { E: vazio(), tag: null, busca: '', div: {}, treino: null, sinc: { estado: '', msg: '', ultimo: null, pendente: false } };
Nuvem.arquivo = 'notas';

const fotografar = (E) => { const m = new Map(); for (const c of COLECOES) for (const r of E[c]) m.set(r.id, [c, JSON.stringify(r)]); return m; };
let fila = Promise.resolve();
const gravarLocal = () => (fila = fila.then(() => Local.gravar('estado', A.E)).then(() => window.Janelas?.avisar('notas')));
/** Outra janela gravou: junta o que ela tem com o que está aqui. Espera se alguém está digitando ou vendo uma prévia. */
let esperaJ = null; const digitando = () => document.activeElement?.matches?.('input, textarea, [contenteditable=true]');
async function deOutraJanela() {
  clearTimeout(esperaJ); if (A.previa || digitando()) { esperaJ = setTimeout(deOutraJanela, 800); return; } const d = await Local.ler('estado'); if (!d) return; const dela = normalizar(clone(d)); const junto = juntar(A.E, dela);
  if (assinatura(junto) !== assinatura(A.E)) { A.E = junto; if (!pilha.length) render(); else A.redesenhar = true; } if (assinatura(junto) !== assinatura(dela)) gravarLocal();
}
window.addEventListener('hub:janela', (e) => { if (e.detail === 'notas') deOutraJanela(); else if (e.detail === 'financas' && Fin.estado) Fin.carregar(); });
/** Muda o estado com fn(E): marca sozinho o que mudou (upd), o que saiu (excluidos) e guarda como desfazer. */
function alterar(fn, msg, { semDesenhar, semDesfazer, refez, ver, semRegras } = {}) {
  if (A.previa) { toast('Isto é só uma prévia. Aplique ou volte antes de mudar'); return; }
  const antes = fotografar(A.E); fn(A.E); if (!semRegras && refez === undefined && aplicarRegras(A.E, antes) && msg) msg += ', e uma regra agiu'; tirarOrfaos(A.E, antes); const dif = marcar(antes);
  if (!dif.length) { if (!semDesenhar) render(); return; }
  if (!semDesfazer) Passos.anotar(dif, msg, refez); gravarLocal(); pendente();
  if (!semDesenhar) render();
  if (msg && refez === undefined) { const mov = adiados(A.E, dif); const xs = mov.size ? cadeia(A.E, mov) : []; if (xs.length) { msg += `. ${txtAtrasa(xs)}`; ver = verAtraso(xs); } }
  if (msg) toast(msg, semDesfazer ? null : () => { const xs = refez === false ? Passos.desfeitos : Passos.feitos; if (xs.at(-1)?.dif === dif) Passos.ir(refez === false); else desfazer(dif, refez === false); }, refez === false ? 'Refazer' : 'Desfazer', ver); // refez: false = acabou de desfazer; true = acabou de refazer
}
function marcar(antes) {
  const t = agoraISO(); const dif = []; const vistos = new Set();
  const depoisDe = (u) => (u && u >= t ? new Date(Date.parse(u) + 1).toISOString() : t); // relógio atrasado não perde para a versão antiga
  for (const c of COLECOES) for (const r of A.E[c]) {
    vistos.add(r.id); const x = antes.get(r.id); if (x && x[1] === JSON.stringify(r)) continue;
    dif.push([c, r.id, x ? x[1] : null]); r.upd = depoisDe(x ? JSON.parse(x[1]).upd : A.E.excluidos[r.id]); if (!r.criado) r.criado = t; delete A.E.excluidos[r.id];
  }
  for (const [id, [c, j]] of antes) if (!vistos.has(id)) { dif.push([c, id, j]); A.E.excluidos[id] = depoisDe(JSON.parse(j).upd); }
  if (dif.length) A.E.atualizado = t;
  return dif;
}
function desfazer(dif, refazer = false) {
  alterar((E) => { for (const [c, id, j] of dif) { E[c] = E[c].filter((r) => r.id !== id); if (j) E[c].push(JSON.parse(j)); } }, refazer ? 'Refeito' : 'Desfeito', { refez: refazer });
}

// ------------------------------------------------------------------ sincronização
let timerSinc = null; let emCurso = false; let deNovo = false;
function pendente() { A.sinc.pendente = true; Local.gravar('pendente', true); clearTimeout(timerSinc); if (Nuvem.ativo()) timerSinc = setTimeout(sincronizar, 1500); desenharSinc(); }
async function sincronizar() {
  if (!Nuvem.ativo()) { if (Nuvem.configurado()) A.sinc.estado = 'entrar'; desenharSinc(); return; }
  if (A.previa) return; if (emCurso) { deNovo = true; return; }
  emCurso = true; A.sinc.estado = 'trab'; desenharSinc();
  try {
    if (Date.now() - (A.viuPasta || 0) > 600000) { if (await Nuvem.seguirPasta()) toast('A pasta dos dados mudou em outro aparelho: já estou usando a nova'); A.viuPasta = Date.now(); }
    for (let i = 0; ; i++) {
      if (i === 4) throw new Error('outro aparelho está gravando ao mesmo tempo');
      const { dados, eTag } = await Nuvem.ler();
      if (dados && dados.app !== 'notas') throw new Error('o notas.json do OneDrive não é deste app; nada foi gravado');
      if (dados && dados.versao > VERSAO) throw new Error('o arquivo é de uma versão mais nova do app; feche e abra de novo');
      const remoto = dados ? normalizar(dados) : null; const antes = assinatura(A.E);
      if (remoto) {
        const copias = copiasDeConflito(A.E, remoto, A.sinc.ultimo); A.E = juntar(A.E, remoto);
        for (const c of copias) if (!A.E.itens.some((x) => x.id === c.id) && !A.E.excluidos[c.id]) A.E.itens.push({ ...c, upd: agoraISO() });
        if (copias.length) toast('O mesmo cartão mudou em dois aparelhos: guardei as duas versões');
      }
      const enviado = assinatura(A.E);
      if (enviado !== antes) { await gravarLocal(); if (!pilha.length) render(); else A.redesenhar = true; }
      let tag = eTag;
      if (!remoto || assinatura(remoto) !== enviado) { tag = await Nuvem.gravar(A.E, eTag); if (tag === 'conflito') continue; }
      if (assinatura(A.E) !== enviado) deNovo = true; else { A.sinc.pendente = false; Local.gravar('pendente', false); }
      A.sinc.ultimo = agoraISO(); await Local.gravar('ultimaSinc', A.sinc.ultimo); A.sinc.estado = 'ok'; Fotos.sincronizar(); Anexos.sincronizar();
      if ((await Local.ler('ultimoBackup')) !== hojeISO()) Nuvem.backup(A.E).then((ok) => ok && Local.gravar('ultimoBackup', hojeISO())).catch(() => {});
      break;
    }
  } catch (e) {
    A.sinc.estado = e.codigo === 'entrar' ? 'entrar' : !navigator.onLine ? 'offline' : 'erro'; A.sinc.msg = e.message;
  }
  emCurso = false; desenharSinc();
  if (deNovo) { deNovo = false; setTimeout(sincronizar, 300); }
}
function desenharSinc() {
  const el = document.getElementById('sinc'); if (!el) return; const s = A.sinc; let c = ''; let t = 'Salvo neste aparelho'; let b = '';
  const h = s.ultimo ? new Date(s.ultimo) : null; const hh = h ? (isoDe(h) === hojeISO() ? ` às ${pad2(h.getHours())}:${pad2(h.getMinutes())}` : ` em ${ddmm(isoDe(h))}`) : '';
  if (Nuvem.configurado()) {
    if (!Nuvem.ativo() || s.estado === 'entrar') { c = 'pend'; t = 'Entre no OneDrive para sincronizar'; b = '<button data-a="entrar">Entrar</button>'; }
    else if (s.estado === 'offline') { c = 'pend'; t = 'Sem internet: sobe quando voltar'; }
    else if (s.estado === 'erro') { c = 'erro'; t = 'Não sincronizou: ' + s.msg; b = '<button data-a="sincronizar">Tentar de novo</button>'; }
    else if (s.estado === 'trab' || s.pendente) t = 'Sincronizando com o OneDrive…';
    else { c = 'ok'; t = `OneDrive sincronizado${hh}`; }
  }
  el.className = 'sinc ' + c; el.innerHTML = Nuvem.ativo() && s.estado !== 'entrar' ? `<button class="st" data-a="onedrive"><span class="pt"></span><span>${esc(t)}</span></button>${b}` : `<span class="pt"></span><span>${esc(t)}</span>${b}`;
}
