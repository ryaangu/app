// ------------------------------------------------------------------ início
window.addEventListener('popstate', () => { if (ignorarPop) { ignorarPop--; return; } if (Teclado.aberto()) { Teclado.fechar(true); if (pilha.length) history.pushState({ camada: true }, ''); return; } if (A.sel && !pilha.length) { Varios.sair(true); return; } if (pilha.length) { fecharCamada(true); if (pilha.length) history.pushState({ camada: true }, ''); } else render(); });
window.addEventListener('hashchange', () => { if (A.sel) { A.sel = null; } const y = Caminho.trocou(); if (!pilha.length) { render(); if (y) scrollTo(0, y); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.salvarAberto?.(); return; } if (Fin.estado) Fin.carregar(); if (!pilha.length) { render(); regrasDoDia(); } if (Nuvem.ativo()) sincronizar(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) { retomarFecho(); ligarDoFin(); } });
window.addEventListener('hub:mostrou', () => { retomarFecho(); ligarDoFin(); });
/** A moldura leva um endereço para esta aba, já aberta: o que estiver em janela é gravado e fecha. Devolve true se já tratou. */
window.abrirEndereco = (h) => { while (pilha.length) fecharCamada(true); if (h === '#novo') { abrirCartao({}); return true; } if (h === '#fechar') { verFecho(mesDoFecho()); return true; } if (h === '#recebido') { receberNoNotas(); return true; } return false; };
window.addEventListener('pagehide', () => A.salvarAberto?.());
window.addEventListener('hub:ajustes', () => { if (A.E && !pilha.length) render(); }); window.addEventListener('online', () => { if (Nuvem.ativo()) sincronizar(); });
setInterval(() => { if (document.hidden || pilha.length) return; regrasDoDia(); if (Nuvem.ativo()) sincronizar(); }, 120000);
async function iniciar() {
  try { A.tag = localStorage.getItem('notas:tag') || null; } catch { /* */ }
  const salvo = await Local.ler('estado'); A.E = normalizar(salvo || (window.HUB_DEMO || EH_PREVIA ? exemplo() : null)); if (!salvo && (window.HUB_DEMO || EH_PREVIA)) { await fotosExemplo(); if (window.HUB_DEMO) await gravarLocal(); } A.treino = (await Local.ler('treino')) || null; A.sinc.ultimo = (await Local.ler('ultimaSinc')) || null; A.sinc.pendente = !!(await Local.ler('pendente'));
  await Nuvem.carregar(); render(); if (salvo) regrasDoDia();
  try { const [hash, y] = JSON.parse(sessionStorage.getItem('hub:rola') || '[]'); sessionStorage.removeItem('hub:rola'); if (hash && hash === location.hash) scrollTo(0, y); } catch { /* */ } // voltou de uma ligação: mesmo ponto do quadro
  retomarFecho(); ligarDoFin();
  if (location.hash === '#novo') { history.replaceState(null, '', '#hoje'); render(); abrirCartao({}); }
  if (location.hash === '#recebido') { history.replaceState(null, '', '#notas'); render(); receberNoNotas(); } // veio do "compartilhar" do Android
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !EH_PREVIA) navigator.serviceWorker.register('../sw.js').catch(() => {});
  if (Nuvem.ativo()) sincronizar();
  else if (Nuvem.configurado() && navigator.onLine && !Nuvem.cfg.saiu && !pilha.length && !sessionStorage.getItem('od:tentou')) { sessionStorage.setItem('od:tentou', '1'); Nuvem.entrar(true); }
}
iniciar();
