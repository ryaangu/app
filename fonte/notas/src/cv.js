// =====================================================================================
//  Currículo: cadastro único, versões (o que entra em cada uma) e PDF
//  Registros em E.curriculo: {q (quadro), s (seção), c (grupo para a ordem), ord, ...campos}
//    dados: nome, cidade, fone, email, linkedin, site   |  versao: nome, titulo, resumo, fora: [ids que não entram], vaga   |  cartao: ver visita.js
//    exp: cargo, empresa, local, ini, fim ('' = atual)  |  conq: exp, txt, antes, depois, ganho
//    form: curso, inst, ini, fim, sit                   |  curso: nome, inst, ano   |  hab: nome, itens   |  idioma: nome, nivel
// =====================================================================================
const CV_SEC = [['exp', 'Experiência', 'Experiência'], ['form', 'Formação', 'Formação'], ['curso', 'Cursos e certificações', 'Curso'], ['hab', 'Habilidades', 'Habilidade'], ['idioma', 'Idiomas', 'Idioma']];
/** Títulos que saem no PDF e no texto: os nomes usuais, que os leitores automáticos reconhecem. */
const CV_TIT = { resumo: 'Resumo profissional', exp: 'Experiência profissional', form: 'Formação acadêmica', curso: 'Cursos e certificações', hab: 'Habilidades', idioma: 'Idiomas' };
const cvDe = (E, q, s) => E.curriculo.filter((r) => r.q === q && r.s === s);
const cvDados = (E, q) => cvDe(E, q, 'dados')[0] || {};
const cvVersoes = (E, q) => cvDe(E, q, 'versao').sort(porOrd);
const fimOrd = (r) => (r.fim || '9999-99') + (r.ini || '');
/** Experiência e formação: mais recente primeiro. O resto segue a ordem escolhida. */
const cvLista = (E, q, s) => cvDe(E, q, s).sort((a, b) => (['exp', 'form'].includes(s) && fimOrd(a) !== fimOrd(b) ? (fimOrd(a) < fimOrd(b) ? 1 : -1) : porOrd(a, b)));
const cvConq = (E, q, exp) => cvDe(E, q, 'conq').filter((r) => r.exp === exp).sort(porOrd);
const mesAno = (m) => (m ? `${m.slice(5, 7)}/${m.slice(0, 4)}` : '');
/** "3/2024" ou "03/2024" → "2024-03"; vazio → ''; inválido → null */
function lerMes(t) { t = String(t || '').trim(); if (!t) return ''; const m = t.match(/^(\d{1,2})\/(\d{4})$/); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] > 1940 && +m[2] < 2100 ? `${m[2]}-${pad2(m[1])}` : null; }
const periodo = (r, aberto) => [mesAno(r.ini), r.fim ? mesAno(r.fim) : r.ini ? aberto : ''].filter(Boolean).join(' – ');
/** Texto da conquista com a métrica: "Automatizei X, de 3 dias para 4 horas (80% mais rápido)." */
function frase(r) {
  const t = (r.txt || '').trim().replace(/[.;,\s]+$/, ''); const a = (r.antes || '').trim(); const d = (r.depois || '').trim(); const g = (r.ganho || '').trim().replace(/\.$/, '');
  const m = a && d ? `, de ${a} para ${d}` : d ? `, chegando a ${d}` : a ? `, antes ${a}` : ''; return t ? `${t}${m}${g ? (m ? ` (${g})` : `: ${g}`) : ''}.` : '';
}
const linkDe = (t) => (/^https?:\/\//i.test(t) ? t : 'https://' + t);
const semHttp = (t) => t.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

// ------------------------------------------------------------------ PDF
function montarCurriculo(E, q, v) {
  const F = criarFolhas(); const perd = new Set(); const T = (t) => textoPdf(t, perd); const D = cvDados(E, q); const fora = new Set(v.fora || []); const de = (s) => cvLista(E, q, s).filter((r) => !fora.has(r.id)); const m = F.m; const CZ = 0.33;
  const P = (...a) => F.marca('P', () => F.paragrafo(...a)); F.marca('H1', () => F.txt(T(D.nome) || 'Seu nome', m, F.y + 20, 21, { b: true })); F.y += 28;
  if (v.titulo) P([{ t: T(v.titulo) }], { tam: 12, alt: 16, cor: 0.2 });
  // contato: itens separados por barra, quebrando a linha inteira quando não cabe
  const cont = [[D.cidade], [D.fone], [D.email, D.email && 'mailto:' + D.email.trim()], [D.linkedin && semHttp(D.linkedin), D.linkedin && linkDe(D.linkedin.trim())], [D.site && semHttp(D.site), D.site && linkDe(D.site.trim())]].filter((x) => x[0] && x[0].trim()).map((x) => [T(x[0]), x[1]]);
  let x = m; F.y += 3; const sep = '  |  '; const ls = larguraTxt(sep, 9.5);
  if (cont.length) F.marca('P', () => cont.forEach(([t, link], i) => { const l = larguraTxt(t, 9.5); if (i) { if (x + ls + l > F.L - m) { x = m; F.y += 13; } else { F.txt('|', x + larguraTxt('  ', 9.5), F.y + 9.5, 9.5, { cor: 0.6, sp: true }); x += ls; } } F.txt(t, x, F.y + 9.5, 9.5, { cor: CZ, link, sp: i < cont.length - 1 }); x += l; }));
  if (cont.length) F.y += 14;
  const secao = (t, h) => { F.cabe(34 + h); F.y += 13; F.marca('H2', () => F.txt(t, m, F.y + 11.5, 11.5, { b: true })); F.y += 16.5; F.risco(F.y); F.y += 6; };
  const cab = (a, dir, b, h = 0) => { const ld = dir ? larguraTxt(dir, 9.5) + 14 : 0; const ls2 = F.quebrar([{ t: a, b: true }], F.util - ld, 10.5); F.cabe(ls2.length * 14 + (b ? 13 : 0) + h); const y0 = F.y; F.marca('H3', () => ls2.forEach((l, i) => { F.txt(l.map((z) => z.t).join(' '), m, F.y + 10.5, 10.5, { b: true, sp: i < ls2.length - 1 }); F.y += 14; })); if (dir) F.marca('P', () => F.txt(dir, F.L - m - ld + 14, y0 + 10.5, 9.5, { cor: CZ })); if (b) P([{ t: b }], { tam: 9.8, alt: 13, cor: CZ }); };
  if ((v.resumo || '').trim()) { secao(CV_TIT.resumo, 28); for (const p of v.resumo.split(/\n+/)) if (p.trim()) P([{ t: T(p) }]); }
  const exps = de('exp');
  if (exps.length) { secao(CV_TIT.exp, 44); exps.forEach((r, i) => { if (i) F.y += 7; const cs = cvConq(E, q, r.id).filter((c) => !fora.has(c.id)); cab(T(r.cargo), T(periodo(r, 'atual')), T([r.empresa, r.local].filter(Boolean).join(' | ')), cs.length ? 18 : 0); if (cs.length) F.y += 2;
    if (cs.length) F.marca('L', () => { for (const c of cs) { const ln = F.quebrar([{ t: T(frase(c)) }], F.util - 11, 10); F.cabe(Math.min(ln.length, 2) * 13.6); F.marca('LI', () => { F.marca('Lbl', () => F.txt('•', m + 1, F.y + 10, 10, { sp: true })); F.marca('LBody', () => F.paragrafo([{ t: T(frase(c)) }], { x: m + 11 })); }); F.y += 1.2; } }); }); }
  const fs = de('form'); if (fs.length) { secao(CV_TIT.form, 28); fs.forEach((r, i) => { if (i) F.y += 4; cab(T(r.curso), T(periodo(r, 'em andamento')), T([r.inst, r.sit].filter(Boolean).join(' | '))); }); }
  const cu = de('curso'); if (cu.length) { secao(CV_TIT.curso, 14); cu.forEach((r) => P([{ t: T(r.nome), b: true }, { t: T([r.inst && `– ${r.inst}`, r.ano && `(${r.ano})`].filter(Boolean).join(' ')) }])); }
  const hs = de('hab'); if (hs.length) { secao(CV_TIT.hab, 14); hs.forEach((r) => P(r.itens ? [{ t: T(r.nome) + ':', b: true }, { t: T(r.itens) }] : [{ t: T(r.nome) }])); }
  const is = de('idioma'); if (is.length) { secao(CV_TIT.idioma, 14); P([{ t: T(is.map((r) => r.nome + (r.nivel ? ` (${r.nivel})` : '')).join(', ')) }]); }
  if (F.paginas.length > 1) F.paginas.forEach((p, i) => { const t = `${T(D.nome)} · ${i + 1} de ${F.paginas.length}`; const l = larguraTxt(t, 8.5); p.push({ t, x: F.L - m - l, y: 818, tam: 8.5, cor: 0.42, l }); });
  return { F, perdidos: [...perd] };
}
function verPdf(q, v) {
  const D = cvDados(A.E, q.id); if (!(D.nome || '').trim()) { toast('Preencha primeiro o seu nome'); editarDadosCv(q); return; }
  const { F, perdidos } = montarCurriculo(A.E, q.id, v); const nome = `Curriculo ${D.nome}${cvVersoes(A.E, q.id).length > 1 ? ' ' + v.nome : ''}`.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/ +/g, '_') + '.pdf';
  const arq = () => new File([gravarPdf(F, { titulo: `Currículo - ${D.nome}`, autor: D.nome, assunto: v.titulo || '', chaves: habilidadesCv(A.E, q.id, v).join(', ') })], nome, { type: 'application/pdf' }); const n = F.paginas.length; const faltas = faltasCv(q, v); let comp = false; try { comp = !pc() && !!navigator.canShare && navigator.canShare({ files: [arq()] }); } catch { /* sem compartilhar */ }
  const el = abrirCamada(`<div class="pe topo-pdf"><button class="btn pri largo" data-b>${ic('baixar')} Baixar PDF</button>${comp ? `<button class="btn largo" data-c>Compartilhar</button>` : ''}</div>${faltas.length ? `<div class="cv-ft"><b>${ic('alerta')} Para o leitor automático entender melhor</b>${faltas.map(([t], i) => `<button type="button" data-ft="${i}"><span>${esc(t)}</span>${ic('dir')}</button>`).join('')}</div>` : ''}
    <p class="dica">${n} ${n === 1 ? 'página' : 'páginas'} · versão ${esc(v.nome)}${n > 2 ? '. Passou de duas: desmarque o que pesa menos nesta versão' : ''}</p>${perdidos.length ? `<p class="txt neg">Estes caracteres não entram no PDF: ${esc(perdidos.join(' '))}</p>` : ''}<div class="pags">${F.paginas.map((p) => paginaSvg(F, p)).join('')}</div>`, { titulo: 'Currículo em PDF', larga: true });
  el.querySelectorAll('[data-ft]').forEach((b) => { b.onclick = () => { fecharCamada(); setTimeout(faltas[+b.dataset.ft][1], 80); }; });
  el.querySelector('[data-b]').onclick = () => { const u = URL.createObjectURL(arq()); const a = Object.assign(document.createElement('a'), { href: u, download: nome }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); toast('PDF baixado'); };
  if (comp) el.querySelector('[data-c]').onclick = () => navigator.share({ files: [arq()] }).catch(() => {});
}

// ------------------------------------------------------------------ tela
const cvVersao = (q) => { const vs = cvVersoes(A.E, q.id); return vs.find((v) => v.id === A.cvV) || vs[0] || { id: null, nome: 'Geral', fora: [] }; };
const cvTexto = (r) => ({ exp: () => [r.cargo, [r.empresa, periodo(r, 'atual')].filter(Boolean).join(' · ')], form: () => [r.curso, [r.inst, periodo(r, 'em andamento')].filter(Boolean).join(' · ')], curso: () => [r.nome, [r.inst, r.ano].filter(Boolean).join(' · ')], hab: () => [r.nome, r.itens], idioma: () => [r.nome, r.nivel], conq: () => [frase(r), ''] })[r.s]();
function telaCurriculo(q) {
  const E = A.E; const vs = cvVersoes(E, q.id); const v = cvVersao(q); const D = cvDados(E, q.id); const fora = new Set(v.fora || []); const tem = E.curriculo.some((r) => r.q === q.id && !['versao', 'dados', 'cartao'].includes(r.s));
  const lin = (r, cls = '', trava) => { const [a, b] = cvTexto(r); const on = !fora.has(r.id) && !trava; return `<div class="item ${cls}${on ? '' : ' forav'}"><button class="cx${on ? ' on' : ''}" data-a="cv-entra" data-id="${esc(r.id)}" aria-pressed="${on}" ${trava ? 'disabled' : ''} aria-label="${on ? 'Tirar de' : 'Pôr em'} ${esc(v.nome)}: ${esc(a)}"><i>${ic('ok')}</i></button><button class="tx" data-a="cv-abrir" data-id="${esc(r.id)}"><b>${esc(a)}</b>${b ? `<small>${esc(b)}</small>` : ''}</button></div>`; };
  const contato = [D.cidade, D.fone, D.email].filter(Boolean).join(' · ');
  const chips = `<div class="chips" role="group" aria-label="Versão">${vs.map((x) => `<button class="chip${x.id === v.id ? ' on' : ''}" aria-pressed="${x.id === v.id}" data-a="cv-versao" data-v="${esc(x.id)}">${esc(x.nome)}</button>`).join('')}<button class="chip" data-a="cv-nova-versao">${ic('mais')} Versão</button></div>`;
  const dados = `<button class="btn pri largo mg" data-a="cv-pdf">Gerar PDF</button><div class="cv-ac"><button class="btn" data-a="cv-texto">LinkedIn</button><button class="btn" data-a="cv-vaga">Vaga</button><button class="btn" data-a="cv-visita">Cartão QR</button></div>
    <div class="lista"><button class="item sozinho" data-a="cv-dados"><span class="tx"><b>${esc(D.nome || 'Seus dados')}</b><small>${esc(contato || 'Nome, telefone, e-mail, LinkedIn')}</small></span>${ic('dir')}</button><button class="item sozinho" data-a="cv-editar-versao"><span class="tx"><b>${esc(v.titulo || 'Título e resumo')}</b><small>${esc(v.resumo || `Como você se apresenta na versão ${v.nome}`)}</small></span>${ic('dir')}</button></div>
    ${tem ? '' : `<p class="txt">Comece pelas experiências. Em cada uma, registre as conquistas com o número do resultado. Já tem um arquivo de currículo deste app? <label class="link em">Importar<input type="file" accept=".json,application/json" data-cv-arq hidden></label></p>`}`;
  const secs = CV_SEC.map(([s, nome, um]) => { const xs = cvLista(E, q.id, s); return `<h2 class="sec">${nome}</h2><div class="lista">${xs.map((r) => lin(r) + (s === 'exp' ? cvConq(E, q.id, r.id).map((c) => lin(c, 'conq', fora.has(r.id))).join('') + `<button class="add conq" data-a="cv-novo" data-s="conq" data-v="${esc(r.id)}">${ic('mais')} Conquista</button>` : '')).join('')}<button class="add base" data-a="cv-novo" data-s="${s}">${ic('mais')} ${um}</button></div>`; }); // na ordem de CV_SEC: experiência primeiro
  const n = colunas(); const [exp, ...resto] = secs; const corpo = n === 1 ? dados + secs.join('') : n === 3 ? emColunas(dados, exp, resto.join('')) : emColunas(dados + resto.join(''), exp);
  return `<div class="cvw">${chips}${corpo}</div>`;
}

// ------------------------------------------------------------------ formulários
const CV_CAMPOS = {
  exp: [['cargo', 'Cargo'], ['empresa', 'Empresa'], ['local', 'Cidade ou formato'], ['ini', 'Início', 'mes'], ['fim', 'Fim', 'mes', 'vazio = atual']],
  form: [['curso', 'Curso'], ['inst', 'Instituição'], ['sit', 'Situação ou grau'], ['ini', 'Início', 'mes'], ['fim', 'Conclusão', 'mes', 'vazio = em andamento']],
  curso: [['nome', 'Curso ou certificação'], ['inst', 'Instituição'], ['ano', 'Ano']], hab: [['nome', 'Grupo', '', 'Ferramentas'], ['itens', 'Habilidades', '', 'Excel, Power Query, Python']], idioma: [['nome', 'Idioma'], ['nivel', 'Nível', '', 'Intermediário']],
};
const campoMes = (rot, k, v, dica) => `<label class="rot">${rot}<input class="inp" data-k="${k}" data-mes inputmode="numeric" maxlength="7" placeholder="${dica || 'mm/aaaa'}" value="${esc(v || '')}" autocomplete="off"></label>`;
document.addEventListener('input', (e) => { if (e.target.dataset?.mes === undefined || e.inputType?.startsWith('delete')) return; const d = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = d.length >= 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; });
function editarCv(q, r) {
  const s = r.s; const novo = !r.id; const ed = clone(r); const um = s === 'conq' ? 'conquista' : CV_SEC.find((x) => x[0] === s)[2].toLowerCase(); const campos = CV_CAMPOS[s] || []; for (const c of campos) if (c[2] === 'mes') ed[c[0]] = mesAno(ed[c[0]]);
  const exps = cvLista(A.E, q.id, 'exp'); const fem = ['conq', 'exp', 'form', 'hab'].includes(s);
  const salvar = () => {
    const x = { ...ed }; for (const k of Object.keys(x)) if (typeof x[k] === 'string') x[k] = x[k].trim();
    if (s === 'conq' ? !x.txt : !x[campos[0][0]]) { toast(s === 'conq' ? 'Diga o que você fez' : `Preencha: ${campos[0][1]}`); return; }
    for (const c of campos) if (c[2] === 'mes') { const m = lerMes(x[c[0]]); if (m === null) { toast(`${c[1]}: use mm/aaaa, como 03/2024`); return; } x[c[0]] = m; }
    if (x.ini && x.fim && x.fim < x.ini) { toast('O fim está antes do início'); return; }
    fecharCamada(); alterar((E) => { let y = E.curriculo.find((z) => z.id === r.id); const c = s === 'conq' ? x.exp : s; if (!y) { y = { id: uid('V'), q: q.id, s }; E.curriculo.push(y); } if (y.c !== c) y.ord = proxOrd(E.curriculo.filter((z) => z.q === q.id && z.c === c)); Object.assign(y, x, { id: y.id, q: q.id, s, c }); }, `${um[0].toUpperCase() + um.slice(1)} ${novo ? 'adicionad' : 'atualizad'}${fem ? 'a' : 'o'}`);
  };
  const f = formulario(`${novo ? (fem ? 'Nova' : 'Novo') : 'Editar'} ${um}`, ed, () => `${s === 'conq' ? `<label class="rot">O que você fez<textarea class="inp" data-k="txt" rows="2" placeholder="Automatizei o relatório mensal">${esc(ed.txt)}</textarea></label><div class="duo">${campo('Antes', 'antes', ed.antes, 'placeholder="3 dias"')}${campo('Depois', 'depois', ed.depois, 'placeholder="4 horas"')}</div>${campo('Ganho', 'ganho', ed.ganho, 'placeholder="80% mais rápido"')}<p class="dica" data-frase>${esc(frase(ed) || 'Preencha só o que tiver. A frase do currículo aparece aqui.')}</p>${exps.length > 1 ? chipsDe('Experiência', exps.map((x) => [x.id, x.empresa ? `${x.cargo}, ${x.empresa}` : x.cargo]), ed.exp, 'exp') : ''}`
    : campos.filter((c) => c[2] !== 'mes').map((c) => campo(c[1], c[0], ed[c[0]], c[3] ? `placeholder="${esc(c[3])}"` : '')).join('') + (campos.some((c) => c[2] === 'mes') ? `<div class="duo">${campos.filter((c) => c[2] === 'mes').map((c) => campoMes(c[1], c[0], ed[c[0]], c[3])).join('')}</div>` : '')}
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button>${novo ? '' : `<div class="lk">${['exp', 'form'].includes(s) ? '' : `<button type="button" class="link" data-f="sobe">${ic('cima')} Subir na lista</button>`}<button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir</button></div>`}</div>`, { salvar, mudar: {
    ok: () => { salvar(); return false; }, sobe: () => { subir('curriculo', r); return false; }, excluir: () => { fecharCamada(); alterar((E) => { E.curriculo = E.curriculo.filter((x) => x.id !== r.id && !(s === 'exp' && x.exp === r.id)); }, s === 'exp' ? 'Experiência e conquistas excluídas' : `${um[0].toUpperCase() + um.slice(1)} excluíd${fem ? 'a' : 'o'}`); return false; } } });
  if (s === 'conq') f.corpo.addEventListener('input', () => { f.ler(); f.corpo.querySelector('[data-frase]').textContent = frase(ed) || 'Preencha só o que tiver. A frase do currículo aparece aqui.'; });
  if (novo) focar(f.corpo, '.inp');
}
function editarDadosCv(q) {
  const r = cvDados(A.E, q.id); const ed = { nome: '', cidade: '', fone: '', email: '', linkedin: '', site: '', ...clone(r) };
  const salvar = () => { fecharCamada(); alterar((E) => { let y = cvDe(E, q.id, 'dados')[0]; if (!y) { y = { id: `CV-${q.id}`, q: q.id, s: 'dados', c: 'dados', ord: 1 }; E.curriculo.push(y); } for (const k of ['nome', 'cidade', 'fone', 'email', 'linkedin', 'site']) y[k] = ed[k].trim(); }, 'Dados atualizados'); };
  formulario('Seus dados', ed, () => `${campo('Nome completo', 'nome', ed.nome)}${campo('Cidade e estado', 'cidade', ed.cidade)}${campo('Telefone', 'fone', ed.fone, 'inputmode="tel"')}${campo('E-mail', 'email', ed.email, 'inputmode="email" autocapitalize="off"')}${campo('LinkedIn', 'linkedin', ed.linkedin, 'inputmode="url" autocapitalize="off" placeholder="linkedin.com/in/voce"')}${campo('Site ou portfólio', 'site', ed.site, 'inputmode="url" autocapitalize="off"')}<p class="dica">Fica só neste aparelho e no notas.json do seu OneDrive.</p><div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button></div>`, { salvar, mudar: { ok: () => { salvar(); return false; } } });
}
function editarVersaoCv(q, v) {
  const novo = !v.id; const n = cvVersoes(A.E, q.id).length; const ed = { nome: '', titulo: '', resumo: '', fora: [], ...clone(v) };
  const salvar = () => { if (!ed.nome.trim()) { toast('Dê um nome à versão'); return; } const id = v.id || uid('V'); fecharCamada(); A.cvV = id; alterar((E) => { let y = E.curriculo.find((x) => x.id === id); if (!y) { y = { id, q: q.id, s: 'versao', c: 'versao', ord: proxOrd(cvDe(E, q.id, 'versao')), fora: ed.fora }; E.curriculo.push(y); } Object.assign(y, { nome: ed.nome.trim(), titulo: ed.titulo.trim(), resumo: ed.resumo.trim(), ...(ed.vaga ? { vaga: ed.vaga } : {}) }); }, novo ? 'Versão criada: desmarque o que não entra nela' : 'Versão atualizada'); };
  const f = formulario(novo ? 'Nova versão' : 'Título e resumo', ed, () => `${campo('Nome da versão (não sai no PDF)', 'nome', ed.nome, 'placeholder="Dados, Controladoria"')}${campo('Título profissional', 'titulo', ed.titulo, 'placeholder="Analista de Controladoria"')}<label class="rot">Resumo<textarea class="inp" data-k="resumo" rows="4" placeholder="Duas ou três frases sobre o que você faz e busca">${esc(ed.resumo)}</textarea></label>
    <div class="pe"><button type="button" class="btn pri largo" data-f="ok">Salvar</button>${!novo && n > 1 ? `<button type="button" class="link neg" data-f="excluir">${ic('lixo')} Excluir versão</button>` : ''}</div>`, { salvar, mudar: { ok: () => { salvar(); return false; }, excluir: () => { fecharCamada(); A.cvV = null; alterar((E) => { E.curriculo = E.curriculo.filter((x) => x.id !== v.id); }, 'Versão excluída'); return false; } } });
  if (novo) focar(f.corpo, '.inp');
}
function novoItemCv(q) {
  const exps = cvLista(A.E, q.id, 'exp'); const ops = [...(exps.length ? [['conq', 'Conquista']] : []), ...CV_SEC.map((x) => [x[0], x[2]])];
  const el = abrirCamada(`<div class="grade um">${ops.map((o) => `<button class="qd curta" data-s="${o[0]}"><span><b>${o[1]}</b></span></button>`).join('')}</div>`, { titulo: 'Adicionar ao currículo' });
  el.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { fecharCamada(); editarCv(q, { s: b.dataset.s, ...(b.dataset.s === 'conq' ? { exp: exps[0].id } : {}) }); }; });
}
/** Importa um arquivo {app:'hub-curriculo', dados, versoes, experiencias:[{..., conquistas:[]}], formacao, cursos, habilidades, idiomas}. */
function importarCv(q, J) {
  if (!J || J.app !== 'hub-curriculo') { toast('Esse arquivo não é um currículo deste app'); return; }
  const txt = (o, ks) => Object.fromEntries(ks.map((k) => [k, typeof o?.[k] === 'string' || typeof o?.[k] === 'number' ? String(o[k]).trim() : ''])); const arr = (x) => (Array.isArray(x) ? x.filter((y) => y && typeof y === 'object') : []); const mes = (o) => { for (const k of ['ini', 'fim']) o[k] = lerMes(o[k]) || (/^\d{4}-\d{2}$/.test(o[k]) ? o[k] : ''); return o; };
  alterar((E) => {
    const por = (s, c, o) => { const id = uid('V'); E.curriculo.push({ ...o, id, q: q.id, s, c, ord: proxOrd(E.curriculo.filter((x) => x.q === q.id && x.c === c)) }); return id; };
    if (J.dados) { const o = txt(J.dados, ['nome', 'cidade', 'fone', 'email', 'linkedin', 'site']); const y = cvDe(E, q.id, 'dados')[0]; if (y) { for (const k in o) if (o[k]) y[k] = o[k]; } else E.curriculo.push({ ...o, id: `CV-${q.id}`, q: q.id, s: 'dados', c: 'dados', ord: 1 }); }
    arr(J.versoes).forEach((v, i) => { const o = txt(v, ['nome', 'titulo', 'resumo']); const y = !i && cvVersoes(E, q.id)[0]; if (y && !y.titulo && !y.resumo) Object.assign(y, { ...o, nome: o.nome || y.nome }); else por('versao', 'versao', { ...o, nome: o.nome || 'Versão', fora: [] }); });
    for (const x of arr(J.experiencias)) { const id = por('exp', 'exp', mes(txt(x, ['cargo', 'empresa', 'local', 'ini', 'fim']))); for (const c of arr(x.conquistas)) por('conq', id, { ...txt(c, ['txt', 'antes', 'depois', 'ganho']), exp: id }); }
    for (const x of arr(J.formacao)) por('form', 'form', mes(txt(x, ['curso', 'inst', 'sit', 'ini', 'fim']))); for (const x of arr(J.cursos)) por('curso', 'curso', txt(x, ['nome', 'inst', 'ano'])); for (const x of arr(J.habilidades)) por('hab', 'hab', txt(x, ['nome', 'itens'])); for (const x of arr(J.idiomas)) por('idioma', 'idioma', txt(x, ['nome', 'nivel']));
  }, 'Currículo importado');
}
document.addEventListener('change', async (e) => { const i = e.target; if (i.dataset?.cvArq === undefined || !i.files[0]) return; const q = quadroAberto(); let J = null; try { J = JSON.parse(await i.files[0].text()); } catch { /* inválido */ } i.value = ''; if (q) importarCv(q, J); });
const AC_CV = {
  'cv-versao': (d) => { A.cvV = d.v; render(); }, 'cv-nova-versao': () => { const q = quadroAberto(); const v = cvVersao(q); editarVersaoCv(q, { titulo: v.titulo, resumo: v.resumo, fora: v.fora }); }, 'cv-editar-versao': () => editarVersaoCv(quadroAberto(), cvVersao(quadroAberto())), 'cv-dados': () => editarDadosCv(quadroAberto()), 'cv-vaga': () => verVaga(quadroAberto(), cvVersao(quadroAberto())), 'cv-visita': () => verVisita(quadroAberto(), cvVersao(quadroAberto())), 'cv-texto': () => verTextoCv(quadroAberto(), cvVersao(quadroAberto())), 'cv-pdf': () => verPdf(quadroAberto(), cvVersao(quadroAberto())),
  'cv-novo': (d) => editarCv(quadroAberto(), { s: d.s, ...(d.s === 'conq' ? { exp: d.v } : {}) }), 'cv-abrir': (d) => { const r = A.E.curriculo.find((x) => x.id === d.id); if (r) editarCv(quadroDe(A.E, r.q), r); },
  'cv-entra': (d) => { const v = cvVersao(quadroAberto()); if (!v.id) return; alterar((E) => { const y = E.curriculo.find((x) => x.id === v.id); const f = new Set(y.fora || []); if (f.has(d.id)) f.delete(d.id); else f.add(d.id); y.fora = [...f].filter((id) => E.curriculo.some((x) => x.id === id)); }); },
};
