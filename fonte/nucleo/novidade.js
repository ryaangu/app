// Versão nova: procura ao abrir, ao voltar para o app e a cada meia hora. Quando ela está pronta no aparelho, aparece o botão "Atualizar", que só recarrega a página.
(() => {
  const sw = navigator.serviceWorker; if (!sw || window.NA_CASCA) return; if (!sw.controller) { if (!sessionStorage.getItem('hub:primeira')) sw.addEventListener('controllerchange', () => { if (document.querySelector('.veu, .tela, input:focus, textarea:focus') || location.search) return; sessionStorage.setItem('hub:primeira', '1'); location.reload(); }, { once: true }); return; } // primeira visita: recarrega uma vez, já na moldura
  let visto = 0; // primeira visita: ainda não há versão antiga para trocar
  const mostrar = () => {
    if (document.querySelector('.hub-nova')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'hub-nova'; b.setAttribute('aria-label', 'Versão nova pronta: atualizar');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.500-4.500L3.500 8.500M3.500 4v4.500H8M4 13a8 8 0 0 0 14.500 4.500l2-2M20.500 20v-4.500H16"/></svg><span>Atualizar</span>'; b.addEventListener('click', () => location.reload()); (document.querySelector('.abas-f, .hub') || document.body).appendChild(b);
  };
  const pronto = () => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mostrar) : mostrar()); sw.addEventListener('controllerchange', pronto); window.addEventListener('hub:nova', pronto);
  const procurar = async () => { if (document.hidden || !navigator.onLine || Date.now() - visto < 600000) return; visto = Date.now(); try { await (await sw.getRegistration())?.update(); } catch { /* sem internet */ } };
  setTimeout(procurar, 4000); setInterval(procurar, 1800000); document.addEventListener('visibilitychange', () => setTimeout(procurar, 1200));
})();
