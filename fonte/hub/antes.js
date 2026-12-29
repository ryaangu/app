// Antes do código todo: quem escolheu outra primeira tela nas Configurações sai daqui na hora (só ao abrir o app, nunca ao voltar para o Início)
(() => {
  if (window.NA_CASCA) return; // a moldura já decidiu
  const primeira = Ajustes.ler().abrir; let abriu = true; try { abriu = !!sessionStorage.getItem('hub:abriu'); sessionStorage.setItem('hub:abriu', '1'); } catch { /* */ }
  const levar = (u) => { window.HUB_SAINDO = true; location.replace(u); }; if (primeira && !abriu && !location.search && location.hash.length < 2) levar(primeira + '/');
  if (location.hash.length > 1 && !location.search) levar((/^#(q-|hoje|quadros|notas|buscar|calendario|arquivo|novo$)/.test(location.hash) ? 'notas/' : 'financas/') + location.hash); // endereços antigos do Finanças (atalhos, favoritos)
})();
