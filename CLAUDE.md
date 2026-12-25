# Ecossistema de apps pessoais

Repositório PÚBLICO, publicado no GitHub Pages em https://ryaangu.github.io/app/ (branch main, raiz).
Nunca gravar aqui dados pessoais, saldos, `financas.json`, senhas ou tokens. Responder ao dono em português.

## O que existe
- **Publicado (não editar à mão, sai do build):** raiz = casa do hub (`index.html`: perfil, módulos, entrar e sair), `financas/index.html`, `notas/index.html`, `config/index.html`, `sw.js`, `manifest.webmanifest` (nome do app: Hub), `hub.svg` (ícone da aba e do app instalado).
- `python3 fonte/build.py` monta tudo e grava na raiz; dar push publica. `python3 fonte/build.py --exemplo ARQUIVO` gera uma prévia do Notas com dados inventados.
- `fonte/financas/`: código do Finanças (`core.js` cálculo; `nuvem.js` OneDrive; `app.js` estado e componentes; `telas.js`; `form.js`; `gastos.js` gastos por categoria: mapa de blocos em Totais, faixa em Saldos e na fatura, janela da categoria; ícones e cores em `CAT_VISUAL`; `lancamentos.js` busca, filtros, ordem, agrupamento, troca de categoria pelo ícone e seleção em lote (`A.ui.sel`); `cartoes.js` deck de cartões, linha do tempo das faturas e quadros por vencimento (também em Totais); `porquinhos.js` Economias (deck, linha do tempo, metas); `inicio.js` topo de Saldos, próximos 7 dias, linha de visão (previsões, socorro, contas), ocultar valores e lançamentos frequentes; `previsto.js` saldo previsto em barras por semana (Saldos, Horizonte e "posso comprar?"); `mes.js` troca de mês pelo canto de baixo, por deslize e pela janela de meses; `volta.js` botão de voltar para o mesmo ponto, com o caminho feito; `plano.js` plano para sair do vermelho (simula com o próprio motor e aplica exatamente o que simulou); `fechamento.js` fechamento do mês, conferência com o banco e opções dos frequentes; `leque.js` atalhos do "+", em arco no celular e em deck no PC, e o deck do "menu" no celular; `style.css`). `nuvem.json`: ID do aplicativo na Microsoft (público, não é segredo).
- `fonte/nucleo/`: base dos módulos novos (`nucleo.js` datas, ícones, janelas, calendário, OneDrive; `nucleo.css`, `cores.css`), o seletor de módulos em deck (`hub.css`, `seletor.js`: hover no PC, toque no celular), `proprio.js` (em todas as páginas: menu do botão direito `menuHub`, aviso de campo obrigatório e dicas no lugar dos do navegador; desliga as sugestões de preenchimento em todo campo), `hub.js` (só no Finanças: segue a pasta dos dados), o `sw.js` e `icones/` (Notas e Hub, mesma paleta da carteira do Finanças; módulo novo ganha um ali). O Finanças não usa o núcleo: tem a própria cópia.
- `fonte/nucleo/teclado.js` e `teclado.css`: teclado de números próprio, em tela de toque. **Todo campo numérico de todo módulo usa ele**, automático pelo `inputmode` (`decimal` tem calculadora; `numeric`, `tel`), `type="number"`, `data-faixa` ou `data-mes`. Módulo novo com campo numérico inclui o arquivo e trata `Teclado.aberto()` no `popstate`.
- `fonte/hub/`: a casa do hub; `fonte/config/`: módulo Configurações (os dois usam o núcleo).
- `fonte/nucleo/ajustes.js`: configurações globais (`window.Ajustes`: tema, cor de destaque, primeira tela), no `<head>` de todas as páginas; guardadas em `localStorage` `hub:ajustes` e em `hub-config.json` no OneDrive. Configuração que vale para todos entra ali e no módulo Configurações; a que é só de um módulo fica nele. As cores ficam em `CORES`, no `build.py`.
- `fonte/nucleo/transicao.js` (também no `<head>`) e o fim do `hub.css`: animação da troca de módulo (View Transitions entre páginas). Espera a tela nova ter conteúdo; tela de módulo novo precisa ser `#raiz`.
- `fonte/notas/`: módulo Notas (`dados.js` dados e regras sem tela; `app.js` estado, desfazer, sincronização; `telas.js`; `acoes.js` formulários e cliques; `menu.js` botão direito e toque longo; `pdf.js` gerador de PDF próprio, sem biblioteca; `cv.js` currículo; `style.css`).

## Hub
- O seletor é posto por fora, no build. Só alterar `fonte/financas/` quando o dono pedir isso claramente.
- Cada módulo é uma página do mesmo app, com banco local e arquivo próprios no OneDrive: `financas.json` e `notas.json` (mesma pasta; cópias diárias em `backups/`).
- Notas: tudo é cartão; com data aparece em Hoje. Modelos de quadro: Kanban, check-ins, treino, currículo, SWOT, Eisenhower, retrospectiva e em branco. Check-ins, treino e currículo ficam dentro do Notas, não são módulos separados.
- Currículo: cadastro único (coleção `curriculo`) e versões que guardam só o que fica de fora (`fora`). PDF em A4, uma coluna, Helvetica, texto selecionável. Importa arquivo `{app:'hub-curriculo'}` (formato em `importarCv`). Nunca gravar currículo ou contato do dono no repositório.
- Tags livres em cartões e quadros (`tags: [nome]`); o cartão herda as do quadro no filtro. Substituíram o assunto Pessoal/Trabalho (`area`), convertido em `normalizar`.
- Login único, guardado no banco `financas`, chave `onedrive` (nome e foto em `perfil`). O retorno do login é sempre a raiz: `hub/app.js` troca o código pelos tokens e devolve para o módulo que pediu (`hub:volta`). `saiu: true` impede a entrada automática depois de sair.
- Endereços antigos do Finanças na raiz (`#saldos`, `#novo=...`) são levados para `financas/`.
- Pasta dos dados: o dono escolhe em Configurações (`nucleo/pasta.js`; a mesma janela abre no Notas, e o Finanças leva a `config/#pasta`). Os arquivos são copiados, a pasta antiga fica com `hub-pasta.json` apontando para a nova, e os outros aparelhos seguem o aviso (`Nuvem.seguirPasta` no núcleo e `hub.js` no Finanças). Aparelho novo começa na pasta de `nuvem.json` e segue o aviso.
- Ao mudar o formato do `notas.json` de modo incompatível, subir `VERSAO` em `dados.js`: versões antigas param de gravar em vez de estragar o arquivo.

## Cuidados
- O `sw.js` abre tudo do aparelho e baixa a versão nova em segundo plano; ela vale na próxima navegação. Só chega se o `sw.js` mudar, então publicar sempre pelo build.
- O endereço de retorno cadastrado na Microsoft é `https://ryaangu.github.io/app/`, com a barra. Mudar o endereço quebra o login até cadastrar o novo.
- Os dados locais ficam no IndexedDB do navegador (`financas` e `notas`); não renomear os bancos sem migrar.
- Desfazer/refazer guarda só os registros que mudaram (`Historico` no Finanças, `alterar`/`desfazer` no Notas); nunca voltar o estado inteiro, que apagaria o que chegou de outro aparelho.
- Registros têm `upd`; exclusões viram marcas em `excluidos`; `juntar` fica com a versão mais recente. Não sobrescrever o arquivo da nuvem sem juntar.
- Finanças: janela que mostra números (fatura, dia) usa `abrirViva`: continua aberta ao incluir, editar ou excluir e se redesenha a cada `render`.
- Socorro automático é só plano: o saldo não o conta, a não ser com "ver com o socorro" ligado (`A.ui.verSocorro`, não é guardado). `A.socorroAuto` alimenta os avisos e Economias sempre.
- `saldoPorquinho` conta só o que está pago; atrasado e a pagar ficam fora do guardado, do economizado e do quanto o socorro pode tirar (`disponivelPorquinho`).
- Valor na tela sempre por `brl`, `brlSinal` ou `curto`: são eles que escondem tudo com o olho (`Oculto.on`). Nunca escrever valor direto no HTML; só os campos de digitar mostram o número.
- No celular, Saldos mostra de ontem a 7 dias à frente, com "ver o mês inteiro"; no PC, o mês todo.
- Navegação do Finanças: cada tela no histórico tem um número (`history.state.n`) e `Volta` guarda rolagem e `A.ui` de cada uma. Ao usar `history.replaceState`, manter o `state`. Janela entra no histórico por `marcarCamada()` e troca de tela é sempre por `irPara()`, que espera a janela sair. A barra de baixo e a lateral começam um caminho novo.
- Finanças no celular: o que se usa muito fica embaixo (mês à esquerda, voltar à direita, acima da barra). Saldos e Totais não têm cabeçalho no celular.
- Previsão com limite (`orcamento`): a categoria limitada usa o que falta gastar, pesando no cartão ou na conta em que costuma ser paga; as demais continuam pela média, calculada sem ela. Limite em uma categoria nunca pode apagar a previsão das outras.
- `E.config` também guarda `fechados`, `conferido` e `frequentes`.
- Uso principal da rotina é no celular (Android); PC também.

## Preferências de interface
- Tela inteira em todo módulo, sem teto de largura. **PC** é tela de 1000 px ou mais **com mouse** (`pointer: fine`): barra lateral, 2 colunas, 3 a partir de 1840 px. **Toque** (celular ou tablet, em pé ou deitado) é sempre o desenho do celular: 1 coluna, 2 a partir de 700 px, 3 a partir de 1100 px. A regra está em `pc()` e `colunas()` (uma cópia no Finanças, em `telas.js`, outra no `nucleo.js`) e nas `@media`; tela nova monta as colunas com `emColunas(...)` ou `principalELado(...)`, e lista simples usa `class="lista larga"`. Janela fica no centro, com até 620 px.
- Sem zoom e sem a página andar para o lado no celular (`hub.css` e `viewport`): toda tela cabe na largura; só listas próprias rolam de lado.
- Nada nativo do navegador (popups, menus, seletores, calendário, dicas): tudo no estilo do app.
- Ícones de traço, sem emojis. Cores suaves. Texto alinhado à esquerda.
- Gráficos sem grades nem eixos, com rótulos de dados.
- Enxuto: poucas opções, sem redundância. CSV com `;`. Valores com R$ e centavos.
