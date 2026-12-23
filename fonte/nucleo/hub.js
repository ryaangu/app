// Volta do login do OneDrive pedido por outro módulo: espera o Finanças guardar o login e devolve para o módulo.
(() => {
  let volta = null; const q = new URLSearchParams(location.search);
  try { volta = sessionStorage.getItem('hub:volta'); sessionStorage.removeItem('hub:volta'); } catch { /* */ }
  if (!volta || !volta.startsWith(location.pathname.replace(/index\.html$/, '')) || !(q.has('code') || q.has('error'))) return;
  document.documentElement.classList.add('hub-volta');
  const ini = Date.now();
  const t = setInterval(() => {
    if (!location.search) { clearInterval(t); location.replace(volta); } else if (Date.now() - ini > 20000) { clearInterval(t); document.documentElement.classList.remove('hub-volta'); }
  }, 40);
})();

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
    const atual = await op('readonly', (s) => s.get('onedrive')); await op('readwrite', (s) => s.put({ ...atual, caminho: (a.pasta ? a.pasta + '/' : '') + nome }, 'onedrive')); location.reload();
  };
  const tentar = () => conferir().catch(() => {});
  setTimeout(tentar, 2500); setTimeout(tentar, 9000); document.addEventListener('visibilitychange', () => setTimeout(tentar, 1500));
})();
