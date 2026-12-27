// =====================================================================================
//  Currículo em texto: campos prontos para o LinkedIn e texto corrido, e o que falta para um leitor automático entender bem
//  Sai do mesmo cadastro e da mesma versão que o PDF
// =====================================================================================
/** "Excel (Power Query, VBA), SQL; Python" → três itens: separa por vírgula ou ponto e vírgula fora dos parênteses. */
function separarItens(t) { const out = []; let n = 0; let x = ''; for (const c of String(t || '')) { if (c === '(') n++; else if (c === ')') n = Math.max(0, n - 1); if (!n && /[,;\n]/.test(c)) { out.push(x); x = ''; } else x += c; } return [...out, x].map((y) => y.trim().replace(/\.$/, '')).filter(Boolean); }
const naVersao = (E, q, v, s) => { const fora = new Set(v.fora || []); return cvLista(E, q, s).filter((r) => !fora.has(r.id)); };
const conqVersao = (E, q, v, exp) => { const fora = new Set(v.fora || []); return cvConq(E, q, exp).filter((c) => !fora.has(c.id)); };
const habilidadesCv = (E, q, v) => { const vistos = new Set(); return naVersao(E, q, v, 'hab').flatMap((r) => (r.itens ? separarItens(r.itens) : [r.nome])).filter((x) => { const k = norm(x); return x && !vistos.has(k) && vistos.add(k); }); };
/** O que atrapalha a leitura automática: [aviso, como resolver]. */
function faltasCv(q, v) {
  const E = A.E; const D = cvDados(E, q.id); const out = []; const dados = () => editarDadosCv(q); const falta = [['fone', 'telefone'], ['email', 'e-mail'], ['cidade', 'cidade']].filter(([k]) => !(D[k] || '').trim()).map((x) => x[1]);
  if (falta.length) out.push([`Falta no contato: ${falta.join(', ')}`, dados]); if (!(v.titulo || '').trim() || !(v.resumo || '').trim()) out.push([`Falta o ${[!(v.titulo || '').trim() && 'título profissional', !(v.resumo || '').trim() && 'resumo'].filter(Boolean).join(' e o ')}`, () => editarVersaoCv(q, v)]);
  const exps = naVersao(E, q.id, v, 'exp'); for (const r of exps) if (!r.ini) out.push([`${r.cargo}: sem data de início`, () => editarCv(q, r)]); for (const r of exps) if (!conqVersao(E, q.id, v, r.id).length) out.push([`${r.cargo}: sem nenhuma conquista`, () => editarCv(q, { s: 'conq', exp: r.id })]);
  const sem = exps.flatMap((r) => conqVersao(E, q.id, v, r.id)).filter((c) => !/\d/.test(frase(c))); if (sem.length) out.push([sem.length === 1 ? 'Uma conquista está sem número de resultado' : `${sem.length} conquistas estão sem número de resultado`, () => editarCv(q, sem[0])]);
  if (!habilidadesCv(E, q.id, v).length) out.push(['Nenhuma habilidade nesta versão: é por elas que as vagas filtram', () => editarCv(q, { s: 'hab' })]); return out;
}
const contatoCv = (D) => [D.cidade, D.fone, D.email, D.linkedin && semHttp(D.linkedin), D.site && semHttp(D.site)].map((x) => (x || '').trim()).filter(Boolean);
/** Texto corrido, na mesma ordem do PDF. */
function textoCv(E, q, v) {
  const D = cvDados(E, q); const L = [(D.nome || '').trim(), (v.titulo || '').trim(), contatoCv(D).join(' | ')].filter(Boolean); const sec = (k, ls) => { if (ls.length) L.push('', CV_TIT[k].toUpperCase(), ...ls); }; const de = (s) => naVersao(E, q, v, s); const j = (xs, s = ' | ') => xs.filter(Boolean).join(s); const blocos = (xs) => xs.flatMap((b, i) => [...(i ? [''] : []), ...b.filter(Boolean)]);
  sec('resumo', (v.resumo || '').split(/\n+/).map((x) => x.trim()).filter(Boolean)); sec('exp', blocos(de('exp').map((r) => [r.cargo, j([r.empresa, r.local]), periodo(r, 'atual'), ...conqVersao(E, q, v, r.id).map((c) => `- ${frase(c)}`)]))); sec('form', blocos(de('form').map((r) => [r.curso, j([r.inst, r.sit]), periodo(r, 'em andamento')])));
  sec('curso', de('curso').map((r) => `- ${j([r.nome, r.inst, r.ano], ', ')}`)); sec('hab', de('hab').map((r) => (r.itens ? `${r.nome}: ${r.itens}` : r.nome))); sec('idioma', de('idioma').map((r) => j([r.nome, r.nivel], ': '))); return L.join('\n');
}
/** Seções do LinkedIn: {t: seção, itens: [{t, sub, campos: [[rótulo, texto, limite do campo]]}]} ou {t, soltos: [textos]}. */
function linkedinCv(E, q, v) {
  const de = (s) => naVersao(E, q, v, s); const c = (...xs) => xs.filter((x) => (x[1] || '').trim()).map(([r, t, l]) => [r, t.trim(), l]); const S = [];
  const topo = c(['Título', v.titulo, 220], ['Sobre', v.resumo, 2600]); if (topo.length) S.push({ t: 'Apresentação', itens: [{ campos: topo }] });
  const exps = de('exp').map((r) => ({ t: r.cargo, sub: periodo(r, 'atual'), campos: c(['Cargo', r.cargo, 100], ['Empresa', r.empresa, 100], ['Localidade', r.local], ['Descrição', conqVersao(E, q, v, r.id).map((k) => `• ${frase(k)}`).join('\n'), 2000]) })); if (exps.length) S.push({ t: 'Experiência', itens: exps });
  const fs = de('form').map((r) => ({ t: r.curso, sub: periodo(r, 'em andamento'), campos: c(['Instituição', r.inst], ['Área de estudo', r.curso], ['Situação ou grau', r.sit]) })); if (fs.length) S.push({ t: 'Formação acadêmica', itens: fs });
  const cu = de('curso').map((r) => ({ t: r.nome, sub: r.ano, campos: c(['Nome', r.nome], ['Organização emissora', r.inst]) })); if (cu.length) S.push({ t: 'Licenças e certificados', itens: cu });
  const hs = habilidadesCv(E, q, v); if (hs.length) S.push({ t: 'Competências', soltos: hs }); const is = de('idioma').map((r) => ({ t: r.nome, sub: r.nivel, campos: c(['Idioma', r.nome]) })); if (is.length) S.push({ t: 'Idiomas', itens: is }); return S;
}
const linkedinTxt = (S) => S.map((s) => [s.t.toUpperCase(), ...(s.soltos || s.itens.flatMap((i, k) => [...(k ? [''] : []), ...((ls) => { const sub = i.sub && `${s.t === 'Idiomas' ? 'Nível' : s.t === 'Licenças e certificados' ? 'Ano' : 'Período'}: ${i.sub}`; if (sub) ls.splice(i.campos.at(-1)?.[0] === 'Descrição' ? -1 : ls.length, 0, sub); return ls; })(i.campos.map(([r, t]) => (t.includes('\n') || r === 'Descrição' ? `${r}:\n${t}` : `${r}: ${t}`)))]))].join('\n')).join('\n\n');
async function copiarTexto(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.setAttribute('inputmode', 'none'); a.style.cssText = 'position:fixed;opacity:0'; (pilha.at(-1) || document.body).appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* sem cópia */ } a.remove(); return ok; }
}
function verTextoCv(q, v) {
  const E = A.E; const D = cvDados(E, q.id); const S = linkedinCv(E, q.id, v); const corrido = textoCv(E, q.id, v); if (!S.length && !corrido) { toast('O currículo ainda está vazio'); return; } let modo = 'lk'; const feitos = new Set(); let vals = [];
  const el = abrirCamada('<div class="cvt"></div>', { titulo: 'Currículo em texto', larga: true }); const c = el.querySelector('.cvt'); const nomeArq = () => `${modo === 'lk' ? 'LinkedIn' : 'Curriculo'} ${D.nome || ''}${cvVersoes(E, q.id).length > 1 ? ` ${v.nome}` : ''}`.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/ +/g, '_') + '.txt';
  const bot = (t) => { const i = vals.push(t) - 1; const f = feitos.has(modo + i); return `<button type="button" class="cvt-c${f ? ' ok' : ''}" data-cp="${i}">${ic(f ? 'ok' : 'copiar')}<span>${f ? 'Copiado' : 'Copiar'}</span></button>`; };
  const campoL = ([r, t, lim]) => { const passou = lim && t.length > lim; return `<div class="cvt-l${t.length > 70 ? ' lg' : ''}"><div><small>${esc(r)}${lim >= 220 || passou ? ` · <span class="${passou ? 'neg' : ''}">${num(t.length)} de ${num(lim)}${passou ? `, passou ${num(t.length - lim)}` : ''}</span>` : ''}</small><p>${esc(t)}</p></div>${bot(t)}</div>`; };
  const pinta = () => {
    vals = []; const y = c.scrollTop; const lk = modo === 'lk';
    c.innerHTML = `<div class="cvt-t"><div class="chips" role="group" aria-label="Formato">${[['lk', 'Para o LinkedIn'], ['tx', 'Texto corrido']].map(([k, r]) => `<button type="button" class="chip${modo === k ? ' on' : ''}" aria-pressed="${modo === k}" data-md="${k}">${r}</button>`).join('')}</div><button type="button" class="btn" data-bx>${ic('baixar')} Baixar .txt</button></div>
      <p class="dica">${lk ? `Versão ${esc(v.nome)}. Copie campo a campo, na ordem do LinkedIn. As datas você escolhe lá.` : `Versão ${esc(v.nome)}. Para colar em site de vaga ou em uma IA.`}</p>
      ${lk ? S.map((s) => `<h2 class="sec">${s.t}</h2>${s.soltos ? `<p class="dica">Toque em uma para copiar. No LinkedIn elas entram uma a uma.</p><div class="chips cvt-h">${s.soltos.map((t) => { const i = vals.push(t) - 1; return `<button type="button" class="chip${feitos.has(modo + i) ? ' on' : ''}" data-cp="${i}">${feitos.has(modo + i) ? ic('ok') : ''}${esc(t)}</button>`; }).join('')}</div>` : s.itens.map((i) => `<div class="cvt-b">${i.t ? `<h3>${esc(i.t)}${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</h3>` : ''}${i.campos.map(campoL).join('')}</div>`).join('')}`).join('') : `<div class="cvt-b"><div class="cvt-l um">${bot(corrido)}<p>${esc(corrido)}</p></div></div>`}`; c.scrollTop = y;
  };
  pinta(); c.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.md) { modo = d.md; pinta(); } else if (d.cp) { const i = d.cp; const t = vals[+i]; if (await copiarTexto(t)) { feitos.add(modo + i); pinta(); c.querySelector(`[data-cp="${i}"]`)?.focus({ preventScroll: true }); toast('Copiado'); } else toast('Não consegui copiar'); } else if (d.bx !== undefined) { const u = URL.createObjectURL(new Blob([(modo === 'lk' ? linkedinTxt(S) : corrido).replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' })); const a = Object.assign(document.createElement('a'), { href: u, download: nomeArq() }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); toast('Texto baixado'); }
  });
}
