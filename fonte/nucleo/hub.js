// Se a pasta dos dados mudou em outro aparelho, a antiga tem um aviso (hub-pasta.json): passa a usar a nova e reabre.
(() => {
  const op = (modo, fn) => new Promise((ok, erro) => { const r = indexedDB.open('financas', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => erro(r.error); r.onsuccess = () => { const tx = r.result.transaction('kv', modo); const q = fn(tx.objectStore('kv')); tx.oncomplete = () => { r.result.close(); ok(q.result); }; tx.onerror = () => erro(tx.error); }; });
  let visto = 0;
  const conferir = async () => {
    if (document.hidden || Date.now() - visto < 600000 || document.querySelector('.veu, .tela')) return;
    const c = await op('readonly', (s) => s.get('onedrive')); if (!c || !c.access || Date.now() > c.expira || !c.caminho) return;
    visto = Date.now(); const partes = c.caminho.split('/'); const nome = partes.pop(); const pasta = partes.join('/');
    const r = await fetch('https://graph.microsoft.com/v1.0/me/drive/root:/' + [...partes, 'hub-pasta.json'].map(encodeURIComponent).join('/'), { headers: { Authorization: 'Bearer ' + c.access } }); if (!r.ok) return;
    const u = (await r.json())['@microsoft.graph.downloadUrl']; if (!u) return; const a = await (await fetch(u, { cache: 'no-store' })).json();
    if (a.app !== 'hub' || typeof a.pasta !== 'string' || a.pasta === pasta || a.pasta.split('/').includes('..') || document.querySelector('.veu, .tela')) return;
    if (sessionStorage.getItem('hub:seguiu') === c.caminho + '>' + a.pasta) return; sessionStorage.setItem('hub:seguiu', c.caminho + '>' + a.pasta);
    const atual = await op('readonly', (s) => s.get('onedrive')); await op('readwrite', (s) => s.put({ ...atual, caminho: (a.pasta ? a.pasta + '/' : '') + nome }, 'onedrive')); window.recarregar();
  };
  const tentar = () => conferir().catch(() => {});
  setTimeout(tentar, 2500); setTimeout(tentar, 9000); document.addEventListener('visibilitychange', () => setTimeout(tentar, 1500));
})();
// Chegou por uma ligação do Notas (visao.js grava hub:veio): botão para voltar ao quadro de onde veio. Some quando o Finanças tem o próprio caminho de volta para mostrar.
// Dentro da moldura o Finanças já está aberto: ela chama HubVeio() a cada chegada.
let hubVeioTirar = null;
window.HubVeio = () => {
  hubVeioTirar?.(); hubVeioTirar = null; let v = null; try { v = JSON.parse(sessionStorage.getItem('hub:veio') || 'null'); } catch { /* */ } if (!v || !/^#[\w-]*$/.test(v.hash || '#')) return;
  const chegada = location.hash; let vigia = null; const toque = () => !matchMedia('(min-width: 1000px) and (pointer: fine)').matches;
  const voltar = () => { try { sessionStorage.setItem('hub:rola', JSON.stringify([v.hash, v.y || 0])); } catch { /* */ } window.irModulo(new URL('../notas/' + v.hash, location.href).href); };
  const el = document.createElement('div'); el.className = 'volta-mod'; el.innerHTML = '<button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span></button>'; el.querySelector('span').textContent = v.nome; el.firstChild.setAttribute('aria-label', `Voltar para ${v.nome}, no Notas`); el.addEventListener('click', voltar);
  const livre = () => !document.querySelector('.veu, .tela, .leque, .pop, .mhub, .teclado, .hub.aberto, .lc-barra'); const naChegada = () => location.hash === chegada && !document.querySelector('.volta');
  // no toque, o "voltar" do aparelho também volta para o Notas, mas só na tela da chegada e sem nada aberto por cima
  const ver = () => {
    const mostra = !document.querySelector('.volta'); if (mostra !== el.isConnected) { if (mostra) document.body.appendChild(el); else el.remove(); document.body.classList.toggle('com-volta-mod', mostra); }
    const quer = !!window.CloseWatcher && toque() && naChegada() && livre(); if (quer && !vigia) try { vigia = new window.CloseWatcher(); vigia.onclose = () => { vigia = null; voltar(); }; } catch { vigia = null; } else if (!quer && vigia) { vigia.destroy(); vigia = null; }
  };
  const fora = new AbortController(); const obs = new MutationObserver(ver);
  hubVeioTirar = () => { fora.abort(); obs.disconnect(); vigia?.destroy(); vigia = null; el.remove(); document.body.classList.remove('com-volta-mod'); };
  const liga = () => { ver(); obs.observe(document.body, { childList: true }); window.addEventListener('hashchange', () => setTimeout(() => { if (!fora.signal.aborted) ver(); }, 0), { signal: fora.signal }); const nav = document.querySelector('.hub'); if (nav) new MutationObserver(ver).observe(nav, { attributes: true, attributeFilter: ['class'] }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(liga, 0)); else liga();
  // a seta do topo, na tela da chegada, também
  window.addEventListener('click', (e) => { if (e.target.closest?.('[data-voltar]') && naChegada() && livre()) { e.preventDefault(); e.stopImmediatePropagation(); voltar(); } }, { capture: true, signal: fora.signal });
};
window.HubVeio(); window.addEventListener('hub:mostrou', () => { try { if (!sessionStorage.getItem('hub:veio')) hubVeioTirar?.(); } catch { /* */ } });
