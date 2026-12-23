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
