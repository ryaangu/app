// =====================================================================================
//  Restaurar backup (Finanças e Notas). Os módulos gravam uma cópia por dia em backups/ e mantêm as 14 últimas
//  Voltar ao arquivo antigo não basta: os outros aparelhos juntariam as versões mais novas por cima. Por isso o que volta ganha "upd" novo e o que sai vira marca em "excluidos"
//  Antes de restaurar, o estado atual é guardado em backups/<app>-antes-<data e hora>.json e aparece na mesma lista
// =====================================================================================
const Motor = { notas: (() => {
/*__DADOS__*/
  return { COLECOES, VERSAO, normalizar, juntar };
}), financas: (() => {
/*__CORE__*/
  return { COLECOES, VERSAO: 2, normalizar, juntar };
}) };
const clone = (x) => JSON.parse(JSON.stringify(x)); const motores = {}; const motor = (app) => (motores[app] ||= Motor[app]());
const BancoDe = { notas: criarBanco('notas', 'notas:'), financas: BancoLogin }; const NOME_APP = { financas: 'Finanças', notas: 'Notas' };
const NOME_COL = { itens: ['cartão', 'cartões'], quadros: ['quadro', 'quadros'], habitos: ['hábito', 'hábitos'], checks: ['check-in', 'check-ins'], exercicios: ['exercício', 'exercícios'], sessoes: ['treino feito', 'treinos feitos'], curriculo: ['item do currículo', 'itens do currículo'], blocos: ['bloco', 'blocos'], comentarios: ['comentário', 'comentários'], modelos: ['modelo', 'modelos'], arquivo: ['arquivado', 'arquivados'], contas: ['conta', 'contas'], cartoes: ['cartão', 'cartões'], porquinhos: ['economia', 'economias'], lancamentos: ['lançamento', 'lançamentos'], series: ['repetição', 'repetições'], orcamento: ['limite', 'limites'], checkins: ['registro', 'registros'] };
const semUpd = (r) => { const { upd, criado, ...x } = r; return JSON.stringify(Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && v !== null).sort(([a], [b]) => (a < b ? -1 : 1)))); };
const nomeReg = (c, r) => (c === 'lancamentos' ? `${r.descricao || 'Lançamento'} (${ddmm(r.data)})` : c === 'orcamento' ? `${r.categoria} (${r.mes?.slice(5)}/${r.mes?.slice(0, 4)})` : c === 'comentarios' ? r.t : r.nome || r.descricao || r.cargo || r.curso || r.txt || r.div || '').toString().slice(0, 90);
/** O que muda se voltar: volta (excluídos depois), muda (alterados depois), sai (criados depois). Cada um: [coleção, registro]. */
function compararBackup(app, agora, velho) {
  const out = { volta: [], muda: [], sai: [], config: false }; for (const c of motor(app).COLECOES) { const a = new Map(agora[c].map((r) => [r.id, r])); const v = new Map(velho[c].map((r) => [r.id, r])); for (const [id, r] of v) { const x = a.get(id); if (!x) out.volta.push([c, r]); else if (semUpd(x) !== semUpd(r)) out.muda.push([c, r]); } for (const [id, r] of a) if (!v.has(id)) out.sai.push([c, r]); }
  if (app === 'financas') out.config = semUpd(agora.config || {}) !== semUpd(velho.config || {}); return out;
}
/** Estado restaurado, pronto para gravar e para vencer nos outros aparelhos. */
function restaurado(app, agora, velho, dif, tudo) {
  const E = clone(agora); const t = agoraISO(); const dep = (u) => (u && u >= t ? new Date(Date.parse(u) + 1).toISOString() : t);
  for (const [c, r] of dif.volta) { E[c].push({ ...clone(r), upd: dep(E.excluidos[r.id]) }); delete E.excluidos[r.id]; }
  if (tudo) { for (const [c, r] of dif.muda) { const i = E[c].findIndex((x) => x.id === r.id); E[c][i] = { ...clone(r), upd: dep(E[c][i].upd) }; } for (const [c, r] of dif.sai) { E[c] = E[c].filter((x) => x.id !== r.id); E.excluidos[r.id] = dep(r.upd); } if (dif.config) E.config = { ...clone(velho.config), upd: dep(agora.config?.upd) }; }
  E.atualizado = t; return E;
}
const arqDe = (app) => (app === 'financas' ? (Nuvem.cfg?.caminho || 'financas.json').split('/').pop() : 'notas.json'); const enderecoDe = (app) => `${Nuvem.pasta()}/${arqDe(app)}`.replace(/^\//, ''); const pastaBk = () => `${Nuvem.pasta()}/backups`.replace(/^\//, '');
/** O mais atual: o deste aparelho junto com o do OneDrive. */
async function estadoAgora(app) {
  const M = motor(app); const local = await BancoDe[app].ler('estado'); const L = local && Array.isArray(local[M.COLECOES[0]]) ? M.normalizar(clone(local)) : null; if (!Nuvem.ativo()) return { E: L || M.normalizar(null), eTag: null };
  const r = await Nuvem.lerTexto(enderecoDe(app)); const d = r?.texto.trim() ? JSON.parse(r.texto) : null; if (d && d.app !== app) throw new Error(`o ${arqDe(app)} do OneDrive não é deste app`); if (d && d.versao > M.VERSAO) throw new Error('o arquivo é de uma versão mais nova do app. Atualize antes'); const R = d ? M.normalizar(d) : null; return { E: R && L ? M.juntar(L, R) : R || L || M.normalizar(null), eTag: r?.eTag || null };
}
async function gravarRestaurado(app, velho, tudo) {
  const M = motor(app); const put = (cam, corpo, h = {}) => Nuvem.pedir(`${Nuvem.local(cam)}:/content`, { method: 'PUT', body: corpo, headers: { 'Content-Type': 'application/json', ...h } });
  for (let i = 0; i < 4; i++) {
    const { E: agora, eTag } = await estadoAgora(app); const dif = compararBackup(app, agora, velho); const novo = restaurado(app, agora, velho, dif, tudo); let r = null;
    if (Nuvem.ativo()) { if (!i) { const d = new Date(); const g = await put(`${pastaBk()}/${app}-antes-${hojeISO()}-${pad2(d.getHours())}${pad2(d.getMinutes())}.json`, JSON.stringify(agora)); if (!g.ok) throw new Error('não consegui guardar o estado atual antes; nada foi mudado'); }
      r = await put(enderecoDe(app), JSON.stringify(novo), eTag ? { 'If-Match': eTag } : {}); if (r.status === 412) continue; if (!r.ok) throw new Error(`OneDrive respondeu ${r.status}`); }
    else await BancoDe[app].gravar('antesDeRestaurar', agora);
    await BancoDe[app].gravar('estado', { ...M.normalizar(novo), app, versao: agora.versao || M.VERSAO }); limparAntes(app).catch(() => {}); return dif;
  }
  throw new Error('outro aparelho está gravando ao mesmo tempo');
}
/** Só as 5 cópias "antes" mais novas ficam. */
async function limparAntes(app) { if (!Nuvem.ativo()) return; const l = await (await Nuvem.pedir(`${Nuvem.local(pastaBk())}:/children?$select=id,name&$top=200`)).json(); for (const v of (l.value || []).filter((x) => x.name.startsWith(`${app}-antes-`)).sort((a, b) => b.name.localeCompare(a.name)).slice(5)) await Nuvem.pedir(`/me/drive/items/${v.id}`, { method: 'DELETE' }); }

function telaBackups() {
  let app = 'notas'; let lista = null; let erro = ''; const el = abrirCamada('<div class="bk"></div>', { titulo: 'Backups', larga: true }); const c = el.querySelector('.bk'); const on = Nuvem.ativo();
  const rotulo = (n) => { const m = n.match(/^(\w+)-(antes-)?(\d{4}-\d{2}-\d{2})(?:-(\d{2})(\d{2}))?\.json$/); return m && { nome: n, dia: m[3], t: m[2] ? 'Antes de restaurar' : m[3] === hojeISO() ? 'Hoje' : m[3] === addDias(hojeISO(), -1) ? 'Ontem' : ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][diaSemana(m[3])], s: `${ddmm(m[3])}/${m[3].slice(0, 4)}${m[4] ? ` às ${m[4]}:${m[5]}` : ''}`, ord: m[3] + (m[4] || '00') + (m[5] || '00') }; };
  const pinta = () => { c.innerHTML = `<div class="chips" role="group" aria-label="Módulo">${Object.entries(NOME_APP).map(([k, n]) => `<button type="button" class="chip${app === k ? ' on' : ''}" aria-pressed="${app === k}" data-k="${k}">${n}</button>`).join('')}</div>
      ${!on ? '<p class="txt">As cópias diárias ficam no OneDrive. Sem conta neste aparelho, dá para restaurar de um arquivo.</p>' : erro ? `<p class="txt neg">Não consegui abrir os backups: ${esc(erro)}</p>` : !lista ? '<p class="txt">Procurando as cópias…</p>' : lista.length ? `<p class="dica">Toque em um dia para comparar com agora. Nada muda antes de você confirmar.</p><div class="lista">${lista.map((x) => `<button type="button" class="item sozinho" data-n="${esc(x.nome)}"><span class="bol">${ic('sync')}</span><span class="tx"><b>${x.t}</b><small>${x.s}</small></span>${ic('dir')}</button>`).join('')}</div>` : '<p class="txt">Ainda não há cópias deste módulo. A primeira é feita na próxima sincronização.</p>'}
      <label class="btn largo">${ic('pasta')} Restaurar de um arquivo<input type="file" accept=".json,application/json" hidden></label>`; };
  const buscar = async () => { if (!on) return; const meu = app; lista = null; erro = ''; pinta(); try { const r = await Nuvem.pedir(`${Nuvem.local(pastaBk())}:/children?$select=id,name&$top=200`); const xs = r.status === 404 ? [] : r.ok ? (await r.json()).value || [] : (() => { throw new Error(`OneDrive respondeu ${r.status}`); })(); if (meu !== app) return; lista = xs.map((x) => x.name.startsWith(`${meu}-`) && rotulo(x.name)).filter(Boolean).sort((a, b) => (a.ord < b.ord ? 1 : -1)); } catch (e) { erro = e.message; } if (el.isConnected) pinta(); };
  const abrir = async (texto, rot) => { let d = null; try { d = JSON.parse(texto); } catch { /* inválido */ } if (!NOME_APP[d?.app] || !Array.isArray(d[motor(d.app).COLECOES[0]])) { toast('Esse arquivo não é um backup do Hub'); return; } if (d.versao > motor(d.app).VERSAO) { toast('Esse backup é de uma versão mais nova do app'); return; } try { const { E } = await estadoAgora(d.app); verDiferenca(d.app, E, motor(d.app).normalizar(d), rot); } catch (e) { toast(`Não consegui comparar: ${e.message}`); } };
  pinta(); buscar(); c.addEventListener('click', async (e) => { const b = e.target.closest('[data-k], [data-n]'); if (!b) return; if (b.dataset.k) { app = b.dataset.k; pinta(); buscar(); return; } const x = lista.find((y) => y.nome === b.dataset.n); b.disabled = true; try { const r = await Nuvem.lerTexto(`${pastaBk()}/${x.nome}`); if (!r) throw new Error('a cópia não está mais lá'); await abrir(r.texto, `${x.t}, ${x.s}`); } catch (er) { toast(`Não consegui abrir: ${er.message}`); } b.disabled = false; });
  c.addEventListener('change', async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) abrir(await f.text(), f.name); });
}
function verDiferenca(app, agora, velho, rot) {
  const d = compararBackup(app, agora, velho); const nada = !d.volta.length && !d.muda.length && !d.sai.length && !d.config; const conta = (xs) => { const m = new Map(); for (const [c] of xs) m.set(c, (m.get(c) || 0) + 1); return [...m].map(([c, n]) => `${n} ${NOME_COL[c]?.[n === 1 ? 0 : 1] || c}`).join(', '); };
  const bloco = (t, sub, xs) => (xs.length ? `<details class="bk-d"><summary><b>${xs.length}</b><span>${t}<small>${conta(xs)}</small></span>${ic('baixo')}</summary>${xs.filter(([c]) => c !== 'checks').slice(0, 40).map(([c, r]) => `<p><small>${NOME_COL[c]?.[0] || c}</small> ${esc(nomeReg(c, r) || 'sem nome')}</p>`).join('')}${xs.length > 40 ? `<p>e mais ${xs.length - 40}</p>` : ''}<p class="dica">${sub}</p></details>` : '');
  const el = abrirCamada(`<div class="bk"><p class="txt">${NOME_APP[app]}, cópia de <b>${esc(rot)}</b>, comparada com agora.</p>${nada ? '<p class="txt">Está tudo igual: não há o que restaurar.</p>' : `${bloco('excluídos depois da cópia', 'Voltam nas duas opções.', d.volta)}${bloco('alterados depois da cópia', 'Só voltam ao que eram em "Voltar tudo".', d.muda)}${bloco('criados depois da cópia', 'Só saem em "Voltar tudo".', d.sai)}${d.config ? '<p class="dica">As configurações do Finanças também mudaram depois. Só voltam em "Voltar tudo".</p>' : ''}
    <div class="pe">${d.volta.length ? `<button type="button" class="btn pri largo" data-r="so">Trazer só ${d.volta.length === 1 ? 'o que foi excluído' : `os ${d.volta.length} excluídos`}</button><p class="dica">O que você fez depois continua como está.</p>` : ''}<button type="button" class="btn largo" data-r="tudo">Voltar tudo para esta cópia</button><p class="dica">O estado de agora fica guardado${Nuvem.ativo() ? ' na lista de backups' : ' neste aparelho'} antes.</p></div>`}</div>`, { titulo: 'Restaurar', larga: true });
  el.querySelector('.bk').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-r]'); if (!b) return; const tudo = b.dataset.r === 'tudo'; if (tudo && !(await confirmar('Voltar tudo', `O ${NOME_APP[app]} volta para ${rot} em todos os aparelhos. ${d.sai.length ? `${d.sai.length === 1 ? '1 item criado' : `${d.sai.length} itens criados`} depois ${d.sai.length === 1 ? 'sai' : 'saem'}.` : ''}`, 'Voltar tudo'))) return;
    el.querySelectorAll('button').forEach((x) => { x.disabled = true; }); const t0 = b.textContent; b.textContent = 'Restaurando…'; try { await gravarRestaurado(app, velho, tudo); while (pilha.length) { fecharCamada(); await new Promise((ok) => setTimeout(ok, 40)); } toast(tudo ? `${NOME_APP[app]} restaurado` : 'Excluídos de volta'); } catch (er) { toast(`Não restaurou: ${er.message}`); el.querySelectorAll('button').forEach((x) => { x.disabled = false; }); b.textContent = t0; }
  });
}
