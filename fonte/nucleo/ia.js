// =====================================================================================
//  IA (Gemini): chave, modelo e chamada direta à API da Google, sem servidor no meio
//  O modelo escolhido vai para as configurações globais (Ajustes.iaModelo, hub-config.json) e vale em todos os aparelhos
//  A chave também (Ajustes.iaChave): o dono pediu para valer em todos os aparelhos. Nunca vai para o endereço nem para o repositório. O que a IA pode ver (notas, financas) continua de cada aparelho (IndexedDB "financas", chave "ia")
// =====================================================================================
const IA = (() => {
  const API = 'https://generativelanguage.googleapis.com/v1beta'; const AUTO = 'gemini-flash-latest'; const PADRAO = { chave: '', modelo: '', notas: true, financas: false };
  const banco = (v) => new Promise((ok, erro) => { const r = indexedDB.open('financas', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => erro(r.error); r.onsuccess = () => { const s = r.result.transaction('kv', v === undefined ? 'readonly' : 'readwrite').objectStore('kv'); const q = v === undefined ? s.get('ia') : s.put(v, 'ia'); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => erro(q.error); }; });
  let cfg = { ...PADRAO };
  const chaveDe = () => Ajustes.ler().iaChave || cfg.chave; const ver = () => ({ ...cfg, chave: chaveDe() });
  const carregar = async () => { try { cfg = { ...PADRAO, ...(await banco()) }; if (cfg.chave && !window.HUB_DEMO) { if (!Ajustes.ler().em.iaChave) Ajustes.mudar({ iaChave: cfg.chave }); cfg = { ...cfg, chave: '' }; await banco(cfg); } } catch { /* sem banco: fica sem IA */ } return ver(); }; // a chave de antes, só deste aparelho, sobe uma vez
  const guardar = async ({ chave, ...p }) => { if (chave !== undefined) { if (window.HUB_DEMO) p.chave = chave; else Ajustes.mudar({ iaChave: chave }); } cfg = { ...cfg, ...p }; await banco(cfg); return ver(); };
  const modelo = () => Ajustes.ler().iaModelo || cfg.modelo || ''; const usarModelo = async (v) => { Ajustes.mudar({ iaModelo: v }); if (cfg.modelo) await guardar({ modelo: '' }); }; // cfg.modelo: escolha antiga, só deste aparelho
  const falha = (msg, codigo) => Object.assign(new Error(msg), { codigo });
  async function pedir(caminho, { corpo, sinal, chave = chaveDe() } = {}, vez = 0) {
    if (!chave) throw falha('Falta a chave do Gemini. Ela fica em Configurações.', 'chave'); let r;
    try { r = await fetch(`${API}/${caminho}`, { method: corpo ? 'POST' : 'GET', headers: { 'x-goog-api-key': chave, ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, ...(corpo ? { body: JSON.stringify(corpo) } : {}), signal: sinal, cache: 'no-store' }); } catch (e) { if (e.name === 'AbortError') throw e; throw falha(navigator.onLine ? 'Não consegui falar com o Gemini. A rede pode estar bloqueando.' : 'Sem internet agora.', 'rede'); }
    if (r.ok) return r.json(); const e = (await r.json().catch(() => null))?.error || {}; const motivo = JSON.stringify(e.details || '');
    if ([500, 502, 503, 504].includes(r.status) && !vez) { await new Promise((ok) => setTimeout(ok, 1500)); if (sinal?.aborted) throw new DOMException('', 'AbortError'); return pedir(caminho, { corpo, sinal, chave }, 1); }
    if (/API_KEY_INVALID/.test(motivo) || r.status === 401) throw falha('O Gemini não aceitou a chave. Confira em Configurações.', 'chave');
    if (r.status === 403) throw falha(`A chave não tem permissão para isto. ${e.message || ''}`, 'chave'); if (r.status === 404) throw falha('Esse modelo não existe mais. Escolha outro.', 'modelo');
    if (r.status === 429) throw falha('Você chegou ao limite de uso da sua chave. Espere um pouco ou troque de modelo: cada um tem o seu limite.', 'limite'); if (r.status >= 500) throw falha('O Gemini está sobrecarregado. Tente de novo em instantes.', 'fora');
    throw falha(`O Gemini recusou o pedido: ${e.message || r.status}`, 'pedido');
  }
  /** Modelos de texto da chave, os mais novos primeiro. Serve também de teste da chave. */
  const modelos = async (chave) => { const d = await pedir('models?pageSize=200', { chave }); return (d.models || []).filter((m) => m.supportedGenerationMethods?.includes('generateContent') && /^models\/gemini-/.test(m.name) && !/image|tts|audio|live|robotics|computer|embedding|omni/i.test(m.name)).map((m) => ({ id: m.name.slice(7), nome: m.displayName || m.name.slice(7) })).sort((a, b) => b.id.localeCompare(a.id, 'en', { numeric: true })); };
  const gerar = (corpo, sinal) => pedir(`models/${encodeURIComponent(modelo() || AUTO)}:generateContent`, { corpo: { ...corpo, store: false }, sinal }); // store: false = a Google não guarda o pedido nos registros do projeto
  return { get cfg() { return ver(); }, carregar, guardar, modelo, usarModelo, modelos, gerar, AUTO };
})();
