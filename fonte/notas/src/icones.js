// =====================================================================================
//  Notas: ícones de quadros, colunas, cartões e blocos. Desenhos, cores e sugestão pelo nome são os do Finanças (o build copia de lá)
//  Guardado no registro: ic (nome do desenho) e icor (cor)
// =====================================================================================
/*__ICONES__*/
for (const k in ICF) if (!IC[k]) IC[k] = ICF[k];
const ICONES = [['Vida', ['casa', 'coracao', 'pessoa', 'camisa', 'pata', 'cafe', 'talher', 'musica', 'ingresso', 'sol', 'lua', 'chama']], ['Metas e trabalho', ['alvo', 'fluxo', 'lampada', 'relatorio', 'curriculo', 'quadros', 'lista', 'cal', 'relogio', 'ampulheta', 'idioma', 'lapis']],
  ['Saúde e estudo', ['halter', 'corrida', 'bike', 'gota', 'cruz', 'remedio', 'livro', 'estudo', 'nota', 'foto', 'visao', 'olho']], ['Dinheiro e lugares', ['cifrao', 'porco', 'cartao', 'banco', 'cesta', 'sacola', 'bomba', 'carro', 'pino', 'celular', 'etiqueta', 'porcento']], ['Sinais', ['ok', 'alerta', 'info', 'ajuda', 'boia', 'floco', 'liga', 'repete', 'transferir', 'historico', 'arquivo', 'grade4']]];
/** Sugestão pelo nome, com as mesmas regras das categorias do Finanças. null = não reconheceu. */
function sugerirIcone(nome) { const meu = Ajustes.cat(nome); if (meu && IC[meu.ic]) return { ic: meu.ic, icor: meu.cor }; const k = norm(nome); const v = [...CAT_VISUAL, [/treino|academia|exerc/, 'halter', '#CC6A63'], [/meta|sonho|objetiv|20\d\d/, 'alvo', '#8A75CC'], [/livro|leitura|ler\b/, 'livro', '#8A75CC'], [/ideia/, 'lampada', '#B0903A'], [/trabalho|projeto|area/, 'relatorio', '#5B8FC9'], [/ingles|idioma|frances|espanhol/, 'idioma', '#6C7FD0'], [/quarto|reforma|arrumar/, 'casa', '#7D92B5'], [/famil|filh/, 'coracao', '#C46A9A']].find(([r]) => r.test(k)); return v ? { ic: v[1], icor: v[2] } : null; }
const azulejo = (r, cls = '') => `<span class="cat-ic ${cls}" style="--c:${cor(r.icor || r.cor || CORES_CAT[0])}">${ic(r.ic)}</span>`;
/** Ícone pequeno, na frente de um título. */
const iconinho = (r) => (r?.ic ? `<span class="ict" style="--c:${cor(r.icor || CORES_CAT[0])}">${ic(r.ic)}</span>` : '');
/** Botão do ícone num formulário (data-f="icone"; data-v diz qual linha, quando há várias). */
const botaoIcone = (r, v = '') => `<button type="button" class="bt-ic${r.ic ? '' : ' sem'}" data-f="icone" data-v="${esc(v)}" aria-label="${r.ic ? 'Trocar ícone' : 'Escolher ícone'}">${r.ic ? azulejo(r) : ic('grade4')}</button>`;
/** Janela de ícones. Devolve {ic, icor}, {ic: null} para tirar ou undefined se fechou sem escolher. */
function escolherIcone(atual, nome = '') {
  return new Promise((ok) => {
    let r; const s = sugerirIcone(nome); let c = atual.icor || s?.icor || CORES_CAT[0]; const el = abrirCamada('', { titulo: 'Ícone', aoFechar: () => setTimeout(() => ok(r), 0) }); const corpo = el.querySelector('.fcorpo');
    const pinta = () => { corpo.innerHTML = `<div class="cores ic-cores" role="group" aria-label="Cor">${CORES_CAT.map((x, i) => `<button type="button" class="${x === c ? 'on' : ''}" aria-pressed="${x === c}" aria-label="Cor ${i + 1}" data-tinta="${x}" style="--c:${x}"></button>`).join('')}</div>${s ? `<div class="gr"><span class="rot">Sugestão pelo nome</span><div class="ic-g"><button type="button" data-ic="${s.ic}" aria-label="${s.ic}">${azulejo({ ic: s.ic, icor: c })}</button></div></div>` : ''}${ICONES.map(([n, xs]) => `<div class="gr"><span class="rot">${n}</span><div class="ic-g">${xs.map((k) => `<button type="button" class="${k === atual.ic ? 'on' : ''}" data-ic="${k}" aria-label="${k}">${azulejo({ ic: k, icor: c })}</button>`).join('')}</div></div>`).join('')}${atual.ic ? `<div class="pe"><button type="button" class="btn pri largo" data-a="fechar">Pronto</button><button type="button" class="link neg" data-sem>${ic('fechar')} Tirar ícone</button></div>` : ''}`; };
    pinta(); corpo.addEventListener('click', (e) => { const x = e.target.closest('[data-tinta]'); if (x) { c = x.dataset.tinta; if (atual.ic) r = { ic: atual.ic, icor: c }; const y = corpo.scrollTop; pinta(); corpo.scrollTop = y; return; } const i = e.target.closest('[data-ic]'); if (i) r = { ic: i.dataset.ic, icor: c }; else if (e.target.closest('[data-sem]')) r = { ic: null, icor: null }; else return; fecharCamada(); });
  });
}
/** Ação "icone" de um formulário: de(v) diz em qual objeto gravar. */
const mudarIcone = (f, de, nome = (o) => o.nome) => ({ icone: (v) => { f().ler(); const o = de(v); escolherIcone(o, nome(o)).then((r) => { if (r) { f().ler(); Object.assign(de(v), r); f().desenhar(); } }); return false; } });
const guardarIcone = (x, o) => { if (o.ic) { x.ic = o.ic; x.icor = o.icor || CORES_CAT[0]; } else { delete x.ic; delete x.icor; } };
