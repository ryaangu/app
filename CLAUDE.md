# Ecossistema de apps pessoais

Repositório PÚBLICO, publicado no GitHub Pages em https://ryaangu.github.io/app/ (branch main, raiz).
Nunca gravar aqui dados pessoais, saldos, `financas.json`, senhas ou tokens. Responder ao dono em português.

## O que existe
- Raiz: app Finanças já compilado (`index.html`, `sw.js`, `manifest.webmanifest`, `icone.svg`). Não editar à mão.
- `fonte/financas/`: código-fonte. `python3 build.py` gera `dist/`; copiar os 4 arquivos de `dist/` para a raiz e dar push publica.
  - `src/core.js` motor de cálculo; `nuvem.js` OneDrive (OAuth PKCE + Microsoft Graph); `app.js` estado, ícones, componentes; `telas.js` telas; `form.js` formulários, ações e gestos; `style.css`.
  - `nuvem.json`: ID do aplicativo na Microsoft (público, não é segredo).

## Hub (a construir)
- Mesmo app, módulos separados por dentro: Finanças, e depois check-ins/hábitos, treinos, to-dos. Seletor de módulo no topo; não misturar com a tela de Saldos.
- Núcleo comum (visual, componentes, sincronização) separado do módulo de finanças.
- Um arquivo de dados por módulo: `financas.json` continua só de finanças; a rotina vai para outro arquivo (ex.: `rotina.json`).
- Só alterar o módulo Finanças quando o dono pedir isso claramente.

## Cuidados
- O endereço de retorno cadastrado na Microsoft é `https://ryaangu.github.io/app/`, com a barra. Mudar o endereço quebra o login até cadastrar o novo.
- Os dados locais ficam no IndexedDB do navegador; não renomear o banco sem migrar.
- Registros têm `upd`; exclusões viram marcas em `excluidos`; `juntar` fica com a versão mais recente. Não sobrescrever o arquivo da nuvem sem juntar.
- Uso principal da rotina é no celular (Android); PC também.

## Preferências de interface
- Nada nativo do navegador (popups, menus, seletores, calendário, dicas): tudo no estilo do app.
- Ícones de traço, sem emojis. Cores suaves. Texto alinhado à esquerda.
- Gráficos sem grades nem eixos, com rótulos de dados.
- Enxuto: poucas opções, sem redundância. CSV com `;`. Valores com R$ e centavos.
