// =====================================================================================
//  Lançar por voz: o que foi dito vira a mesma linha de "escrever" (interpretarTexto) e abre o formulário preenchido; nada é gravado sem o dono confirmar
//  O reconhecimento é o do navegador. No Chrome, o áudio costuma ir para a Google; quando o aparelho tem o português baixado, fica nele. O aviso aparece na primeira vez
// =====================================================================================
const Voz = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const N = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
  /** Fala vira escrita: "oitenta e cinco reais e cinquenta centavos em três vezes" → "85,50 3x". Nome com número por extenso ("Mercado Dois Irmãos") só muda se vier antes de reais, centavos, vezes ou mil. */
  function escrita(t) {
    const ps = String(t || '').replace(/([.!?])(\s|$)/g, ' ').trim().split(/\s+/); const out = []; const num = (w) => (/^\d+$/.test(w) ? +w : N[norm(w)]);
    for (let i = 0; i < ps.length;) {
      let j = i; let soma = 0; let mil = 0; let deu = false; while (j < ps.length) { const w = norm(ps[j]); if (w === 'mil') { mil = (soma || 1) * 1000; soma = 0; deu = true; j++; } else if (num(ps[j]) !== undefined && !/^\d+$/.test(ps[j])) { soma += num(ps[j]); deu = true; j++; } else if (deu && w === 'e' && j + 1 < ps.length && (N[norm(ps[j + 1])] !== undefined)) j++; else break; }
      if (deu && (/^(real|reais|centavos?|vezes|x|conto|contos)$/.test(norm(ps[j] || '')) || mil || j === ps.length)) { out.push(String(mil + soma)); i = j; } else { out.push(ps[i]); i++; }
    }
    return out.join(' ').replace(/(\d+)\s*(?:reais|real|contos?)\s+e\s+(\d{1,2})(?:\s*centavos?)?\b/i, (_, r, c) => `${r},${String(c).padStart(2, '0')}`).replace(/\b(\d{1,2})\s*centavos?\b/i, (_, c) => `0,${String(c).padStart(2, '0')}`).replace(/\b(?:em\s+)?(\d{1,2})\s*vezes(\s+de\b)?/i, (_, n, de) => `${n}x${de || ''}`).replace(/\b(parcelado|dividido)\b/gi, '').replace(/\bcom\s+(?=(o\s+)?cart[ãa]o)/gi, '').replace(/\s+/g, ' ').trim();
  }
  let rec = null;
  async function ouvir(preset = {}) {
    if (!SR) { toast('Este navegador não reconhece voz'); return; } const local = await noAparelho(); let ok = false; try { ok = localStorage.getItem('fin:voz') === '1'; } catch { /* */ }
    if (!ok && !local) { const v = await escolher('lançar por voz', [{ valor: 'sim', rotulo: 'pode ouvir', dica: 'o áudio é entendido pelo serviço de voz do navegador (no Chrome, da Google)' }, { valor: 'nao', rotulo: 'prefiro escrever' }], null); if (v === 'nao') abrirAdicionar(preset, true); if (v !== 'sim') return; try { localStorage.setItem('fin:voz', '1'); } catch { /* */ } }
    let dito = ''; let erro = ''; let usou = false; const el = abrirCamada(`<div class="vz"><span class="vz-m">${ic('mic')}</span><p class="vz-t" aria-live="polite">Pode falar</p><small>"mercado 85 reais no cartão", "luz 132 ontem"</small></div><div class="form-pe"><button type="button" class="btn pri largo" data-pronto>pronto</button></div>`, { titulo: 'ouvindo', aoFechar: () => { try { rec?.abort(); } catch { /* */ } rec = null; } });
    const fim = () => { if (usou || !el.isConnected) return; if (!dito.trim()) { el.querySelector('.vz').classList.add('parou'); el.querySelector('.vz-t').textContent = erro || 'Não ouvi nada'; const b = el.querySelector('[data-pronto]'); b.textContent = 'tentar de novo'; b.dataset.pronto = 'de'; return; } usou = true; el._aoFechar = null; try { rec?.abort(); } catch { /* */ } rec = null; fecharCamada(); usar(dito, preset); };
    const comecar = () => { erro = ''; dito = ''; rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.continuous = false; if (local) try { rec.processLocally = true; } catch { /* */ } rec.onresult = (e) => { dito = [...e.results].map((r) => r[0].transcript).join(' '); el.querySelector('.vz-t').textContent = dito; }; rec.onerror = (e) => { erro = { 'not-allowed': 'O microfone está bloqueado para o app', 'service-not-allowed': 'O microfone está bloqueado para o app', network: 'Sem internet para entender a voz', 'audio-capture': 'Não achei um microfone' }[e.error] || ''; }; rec.onend = fim; el.querySelector('.vz').classList.remove('parou'); try { rec.start(); } catch { erro = 'Não consegui ligar o microfone'; fim(); } };
    el.querySelector('[data-pronto]').onclick = (e) => { if (e.target.dataset.pronto === 'de') { e.target.dataset.pronto = ''; e.target.textContent = 'pronto'; el.querySelector('.vz-t').textContent = 'Pode falar'; comecar(); } else fim(); }; comecar();
  }
  async function noAparelho() { try { return SR?.available ? (await SR.available({ langs: ['pt-BR'], processLocally: true })) === 'available' : false; } catch { return false; } }
  function usar(t, preset) { linhaEscrita(escrita(t), preset); }
  return { tem: !!SR, ouvir, escrita };
})();
