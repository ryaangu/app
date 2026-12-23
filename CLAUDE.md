# Ecossistema de apps pessoais

Repositório PÚBLICO, publicado no GitHub Pages em https://ryaangu.github.io/app/ (branch main, raiz).
Nunca gravar aqui dados pessoais, saldos, `financas.json`, senhas ou tokens. Responder ao dono em português.

## O que existe
- **Publicado (não editar à mão, sai do build):** raiz = Finanças com o seletor (`index.html`), `notas/index.html`, `sw.js`, `manifest.webmanifest` (nome do app: Hub), `icone.svg`.
- `python3 fonte/build.py` monta tudo e grava na raiz; dar push publica. `python3 fonte/build.py --exemplo ARQUIVO` gera uma prévia do Notas com dados inventados.
- `fonte/financas/`: código do Finanças (`core.js` cálculo; `nuvem.js` OneDrive; `app.js` estado e componentes; `telas.js`; `form.js`; `style.css`). `nuvem.json`: ID do aplicativo na Microsoft (público, não é segredo).
- `fonte/nucleo/`: base dos módulos novos (`nucleo.js` datas, ícones, janelas, calendário, OneDrive; `nucleo.css`, `cores.css`), o seletor (`hub.css`, `hub.js`) e o `sw.js`. O Finanças não usa o núcleo: tem a própria cópia.
- `fonte/notas/`: módulo Notas (`dados.js` dados e regras sem tela; `app.js` estado, desfazer, sincronização; `telas.js`; `acoes.js` formulários e cliques; `pdf.js` gerador de PDF próprio, sem biblioteca; `cv.js` currículo; `style.css`).

## Hub
- O seletor é posto por fora, no build. Só alterar `fonte/financas/` quando o dono pedir isso claramente.
- Cada módulo é uma página do mesmo app, com banco local e arquivo próprios no OneDrive: `financas.json` e `notas.json` (mesma pasta; cópias diárias em `backups/`).
- Notas: tudo é cartão; com data aparece em Hoje. Modelos de quadro: Kanban, check-ins, treino, currículo, SWOT, Eisenhower, retrospectiva e em branco. Check-ins, treino e currículo ficam dentro do Notas, não são módulos separados.
- Currículo: cadastro único (coleção `curriculo`) e versões que guardam só o que fica de fora (`fora`). PDF em A4, uma coluna, Helvetica, texto selecionável. Importa arquivo `{app:'hub-curriculo'}` (formato em `importarCv`). Nunca gravar currículo ou contato do dono no repositório.
- Assunto Pessoal/Trabalho: do quadro, ou da nota quando ela não tem quadro.
- Login único: o Notas lê e renova o login guardado pelo Finanças (banco `financas`, chave `onedrive`). O login pedido no Notas volta pela raiz e o `hub.js` devolve para o Notas.
- Pasta dos dados: o dono escolhe em Notas (toque na linha do OneDrive) ou no Finanças (Dados e sincronização, Mudar pasta). Os arquivos são copiados, a pasta antiga fica com `hub-pasta.json` apontando para a nova, e os outros aparelhos seguem o aviso (`Nuvem.seguirPasta` no núcleo e `hub.js` no Finanças). Aparelho novo começa na pasta de `nuvem.json` e segue o aviso.
- Ao mudar o formato do `notas.json` de modo incompatível, subir `VERSAO` em `dados.js`: versões antigas param de gravar em vez de estragar o arquivo.

## Cuidados
- O endereço de retorno cadastrado na Microsoft é `https://ryaangu.github.io/app/`, com a barra. Mudar o endereço quebra o login até cadastrar o novo.
- Os dados locais ficam no IndexedDB do navegador (`financas` e `notas`); não renomear os bancos sem migrar.
- Registros têm `upd`; exclusões viram marcas em `excluidos`; `juntar` fica com a versão mais recente. Não sobrescrever o arquivo da nuvem sem juntar.
- Uso principal da rotina é no celular (Android); PC também.

## Preferências de interface
- Nada nativo do navegador (popups, menus, seletores, calendário, dicas): tudo no estilo do app.
- Ícones de traço, sem emojis. Cores suaves. Texto alinhado à esquerda.
- Gráficos sem grades nem eixos, com rótulos de dados.
- Enxuto: poucas opções, sem redundância. CSV com `;`. Valores com R$ e centavos.
