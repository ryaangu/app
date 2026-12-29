// Usuário de exemplo: enquanto está ligado (localStorage hub:demo), todas as páginas usam bancos próprios (financas-demo e notas-demo) e o OneDrive fica desligado.
// Vem antes de tudo no <head>: nada chega a abrir os dados de verdade. Sem login no banco de exemplo e com ONEDRIVE_PADRAO nulo (build), não há como sincronizar.
(() => {
  const ligado = (() => { try { return localStorage.getItem('hub:demo') === '1'; } catch { return false; } })(); window.HUB_DEMO = ligado; const abrir = IDBFactory.prototype.open; const DELE = ['financas', 'notas'];
  if (ligado) IDBFactory.prototype.open = function (n, v) { return abrir.call(this, DELE.includes(n) ? `${n}-demo` : n, v); };
  const recomecar = (nome, dados) => new Promise((ok, erro) => { const r = abrir.call(indexedDB, `${nome}-demo`, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => erro(r.error); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const s = tx.objectStore('kv'); s.clear(); for (const k in dados) s.put(dados[k], k); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => erro(tx.error); }; });
  const marcar = (v) => { if (v) localStorage.setItem('hub:demo', '1'); else localStorage.removeItem('hub:demo'); localStorage.removeItem('notas:tag'); localStorage.removeItem('hub:abas-demo'); sessionStorage.removeItem('hub:abas-demo'); };
  window.Demo = {
    nome: 'Bia',
    /** Sempre do zero: o que foi mudado na visita anterior some. O Notas cria os dele ao abrir (notas/exemplo.js). */
    async entrar(raiz, financas) { await recomecar('financas', { estado: financas, perfil: { nome: 'Bia', conta: '', foto: null, quando: Date.now() } }); await recomecar('notas', {}); marcar(true); window.sairPara(new URL('notas/#q-VB', raiz).href); },
    sair(raiz) { marcar(false); window.sairPara(raiz); },
  };
  if (ligado) document.documentElement.dataset.demo = '1';
  if (ligado) document.addEventListener('DOMContentLoaded', () => {
    const nav = !window.NA_CASCA && document.querySelector('.abas-f, .hub'); if (!nav) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'hub-demo'; b.innerHTML = '<b>Exemplo</b><span>Sair</span>'; b.setAttribute('aria-label', 'Sair do usuário de exemplo'); nav.prepend(b);
    b.addEventListener('click', () => window.Demo.sair(window.Casca?.base || new URL(nav.querySelector('.hub-deck a').getAttribute('href') || './', location.href.split(/[?#]/)[0]).href));
  });
})();
