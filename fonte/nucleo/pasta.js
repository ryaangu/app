// =====================================================================================
//  Escolha da pasta dos dados no OneDrive: abre no lugar, em Configurações e no Notas
// =====================================================================================
const nomePasta = (p) => (p ? p.split('/').join(' › ') : 'Raiz do OneDrive');
/** livre/travar: o módulo avisa se está sincronizando e para enquanto a pasta muda; pronto(p) roda no fim. */
function escolherPasta({ livre = () => true, travar = () => {}, pronto = () => {} } = {}) {
  let p = Nuvem.pasta().split('/').slice(0, -1).join('/'); let lista = null; let erro = ''; let ocupado = false; let vez = 0; let aviso = '';
  const el = abrirCamada('', { titulo: 'Escolher pasta' }); const corpo = el.querySelector('.fcorpo');
  const desenhar = () => {
    const atual = p === Nuvem.pasta();
    corpo.innerHTML = `<div class="onde">${p ? `<button class="ib" data-sobe aria-label="Pasta de cima">${ic('voltar')}</button>` : ''}<b>${esc(nomePasta(p))}</b></div>
      ${erro ? `<p class="txt neg">${esc(erro)}</p><button class="btn" data-de-novo>Tentar de novo</button>` : !lista ? '<p class="txt">Carregando pastas…</p>' : `<div class="pastas">${lista.pastas.map((n, i) => `<button class="item sozinho" data-i="${i}">${ic('pasta')}<span class="tx"><b>${esc(n)}</b>${(p ? p + '/' : '') + n === Nuvem.pasta() ? '<small>pasta atual</small>' : ''}</span>${ic('dir')}</button>`).join('') || '<p class="txt">Não há outras pastas aqui dentro.</p>'}</div>`}
      ${aviso ? `<p class="txt neg" role="alert">${esc(aviso)}</p>` : ''}<div class="pe"><button class="btn pri largo" data-usar ${!lista || atual || ocupado ? 'disabled' : ''}>${ocupado ? 'Mudando…' : atual ? 'Já é a pasta atual' : `Usar ${p ? `"${esc(p.split('/').pop())}"` : 'a raiz'}`}</button><button class="link" data-nova ${!lista || ocupado ? 'disabled' : ''}>${ic('mais')} Nova pasta aqui</button></div>`;
    corpo.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => ir((p ? p + '/' : '') + lista.pastas[+b.dataset.i]); });
    const lig = (s, f) => { const b = corpo.querySelector(s); if (b) b.onclick = f; };
    lig('[data-sobe]', () => ir(p.split('/').slice(0, -1).join('/'))); lig('[data-de-novo]', () => ir(p)); lig('[data-usar]', usar); lig('[data-nova]', nova);
  };
  const ir = async (novo) => { if (ocupado) return; p = novo; lista = null; erro = ''; aviso = ''; const v = ++vez; desenhar(); try { const l = await Nuvem.pastas(p); if (v === vez) lista = l; } catch (e) { if (v === vez) erro = e.codigo === 'entrar' ? 'Entre no OneDrive de novo.' : `Não consegui listar: ${e.message}.`; } if (v === vez) desenhar(); };
  const nova = () => {
    const j = abrirCamada('<label class="rot">Nome da pasta<input class="inp" autocomplete="off"></label><div class="pe"><button type="button" class="btn pri largo" data-ok>Criar pasta</button></div>', { titulo: 'Nova pasta' }); const inp = j.querySelector('input');
    const criar = async () => { const n = inp.value.trim(); if (!n) return; fecharCamada(); try { await Nuvem.criarPasta(p, n); await ir((p ? p + '/' : '') + n); } catch (e) { toast(`Não criei a pasta: ${e.message}`); } };
    j.querySelector('[data-ok]').onclick = criar; inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); criar(); } }; setTimeout(() => inp.focus(), 80);
  };
  const usar = async () => {
    if (ocupado || !livre()) { if (!ocupado) toast('Sincronizando: tente de novo em instantes'); return; }
    ocupado = true; travar(true); aviso = ''; desenhar(); let feito = false;
    try {
      const tem = await Nuvem.conferirDestino(p); const ruim = tem.find((x) => !x.ok);
      if (ruim) throw new Error(`essa pasta já tem um ${ruim.nome} que não é deste app. Escolha outra ou crie uma nova`);
      if (!tem.length || await confirmar('Juntar os dados', `Essa pasta já tem ${tem.map((x) => x.nome).join(' e ')}. O que está lá será juntado com os seus dados de agora.`, 'Juntar e usar esta pasta')) { await Nuvem.mudarPasta(p); feito = true; }
    } catch (e) { aviso = `Não mudei a pasta: ${e.codigo === 'entrar' ? 'entre no OneDrive de novo' : e.message}.`; }
    ocupado = false; travar(false);
    if (!feito) { desenhar(); return; }
    criarBanco('notas', 'notas:').gravar('ultimoBackup', null); // a pasta nova ganha o backup do dia
    setTimeout(() => { if (pilha.includes(el)) fecharCamada(); toast(`Pronto: seus dados agora ficam em ${nomePasta(p)}`); pronto(p); }, 60);
  };
  ir(p);
}
