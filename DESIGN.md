---
name: Gitbook
description: Sistema visual editorial Warm Cream & Bordô para escrita colaborativa versionada de livros.
colors:
  deep-bordeaux: "#4D0909"
  deep-bordeaux-hover: "#3B0606"
  deep-bordeaux-active: "#2A0206"
  bordeaux-tint: "#F7E8EA"
  bordeaux-border: "#E5BBC2"
  sage-writer: "#446E5C"
  sage-writer-hover: "#37594A"
  sage-writer-bg: "#EDF5F1"
  sage-writer-border: "#C8DFD4"
  sage-writer-text: "#2D5242"
  soft-ochre: "#8C6B3E"
  soft-ochre-hover: "#75572F"
  soft-ochre-bg: "#F9F4EB"
  soft-ochre-border: "#E8DCC8"
  soft-ochre-text: "#6B4E26"
  muted-crimson: "#944242"
  muted-crimson-bg: "#FDF0F0"
  muted-crimson-border: "#E8C8C8"
  muted-crimson-text: "#782D2D"
  slate-info: "#4A6572"
  slate-info-bg: "#EDF2F5"
  slate-info-border: "#C8D7DF"
  slate-info-text: "#344852"
  warm-cream: "#FFFCF6"
  warm-cream-subtle: "#EFE7D8"
  cream-surface: "#FAF5EA"
  cream-surface-hover: "#F2EBDC"
  cream-surface-active: "#E8DEC9"
  cream-surface-secondary: "#EFE7D7"
  mineral-sand: "#E2D7C5"
  mineral-sand-subtle: "#EBE1D2"
  mineral-sand-hover: "#CFC1AC"
  mineral-sand-strong: "#8E7868"
  warm-espresso: "#2B2320"
  warm-taupe: "#6E635C"
  warm-stone: "#8C8077"
  inverse-white: "#FFFFFF"
typography:
  display:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.005em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  mono:
    fontFamily: "'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "18px"
  full: "9999px"
spacing:
  space-1: "0.25rem"
  space-2: "0.5rem"
  space-3: "0.75rem"
  space-4: "1rem"
  space-5: "1.25rem"
  space-6: "1.5rem"
  space-7: "2rem"
  space-8: "2.5rem"
  space-9: "3rem"
  space-10: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.deep-bordeaux}"
    textColor: "{colors.inverse-white}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 0.95rem"
    height: "2.5rem"
  button-primary-hover:
    backgroundColor: "{colors.deep-bordeaux-hover}"
    textColor: "{colors.inverse-white}"
  button-secondary:
    backgroundColor: "{colors.warm-cream}"
    textColor: "{colors.warm-espresso}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 0.95rem"
    height: "2.5rem"
  button-secondary-hover:
    backgroundColor: "{colors.cream-surface-hover}"
    textColor: "{colors.warm-espresso}"
  button-danger:
    backgroundColor: "{colors.muted-crimson-bg}"
    textColor: "{colors.muted-crimson-text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 0.95rem"
    height: "2.5rem"
  badge-gestor:
    backgroundColor: "{colors.bordeaux-tint}"
    textColor: "{colors.deep-bordeaux}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0.15rem 0.55rem"
  badge-escritor:
    backgroundColor: "{colors.sage-writer-bg}"
    textColor: "{colors.sage-writer-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0.15rem 0.55rem"
  badge-revisor:
    backgroundColor: "{colors.soft-ochre-bg}"
    textColor: "{colors.soft-ochre-text}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0.15rem 0.55rem"
  card:
    backgroundColor: "{colors.cream-surface}"
    textColor: "{colors.warm-espresso}"
    rounded: "{rounded.lg}"
    padding: "1.25rem"
  input:
    backgroundColor: "{colors.warm-cream}"
    textColor: "{colors.warm-espresso}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0.55rem 0.75rem"
    height: "2.5rem"
  nav-tab:
    backgroundColor: "{colors.warm-cream}"
    textColor: "{colors.warm-taupe}"
    typography: "{typography.label}"
    padding: "0.5rem 0.9rem"
    height: "2.75rem"
  nav-tab-active:
    backgroundColor: "{colors.warm-cream}"
    textColor: "{colors.deep-bordeaux}"
    typography: "{typography.label}"
    padding: "0.5rem 0.9rem"
    height: "2.75rem"
---

# Design System: Gitbook

## Overview

**Creative North Star: "O Ateliê Editorial"**

O sistema visual do Gitbook traduz a calma de uma mesa de escrita e revisão literária para um fluxo de versionamento rigoroso inspirado no Git. A interface combina a leveza tátil de papel creme quente (`Warm Cream` e `Cream Surface`) com o peso autoral do bordô profundo (`Deep Bordeaux`), criando um ambiente de concentração prolongada para escrever capítulos, comparar versões e decidir Pull Requests sem fadiga ocular.

A densidade visual é equilibrada e funcional: painéis e listas organizam metadados de branches, hashes de commits, prazos e papéis com clareza estrutural, mas sem ruído decorativo. O sistema rejeita expressamente o branco puro (`#FFFFFF`) como fundo de página ou card, gradientes neon, sombras frias azuladas ou pretas puras, estéticas de dashboard SaaS genérico (roxo/azul elétrico) e animações chamativas ou elásticas que ignorem `prefers-reduced-motion`.

**Key Characteristics:**
- **Papel quente, nunca hospitalar:** toda a hierarquia de fundo e cartões vive na família Warm Cream, reservando o branco puro exclusivamente para texto inverso sobre `Deep Bordeaux`.
- **Sotaque editorial contido:** `Deep Bordeaux` conduz a marca, a ação primária e o estado ativo, enquanto tons pastéis desaturados diferenciam papéis (Gestor, Escritor, Revisor) e estados de revisão sem competir pelo foco.
- **Refinado e contido na interação:** superfícies repousam planas com bordas minerais de `1px`, ganhando sombra quente sutil apenas ao interagir ou elevar camadas flutuantes (modais e menus).
- **Clareza de estado e acessibilidade nativa:** foco de teclado inequívoco, contraste sólido em texto café/carvão quente e mensagens de estado (carregamento, vazio, validação, conflito e erro) sempre independentes de cor isolada.

## Colors

A paleta **Warm Cream & Bordô** — cuja fonte normativa está em `docs/prototype/css/tokens.css` e espelhada no frontmatter acima — combina um único acento primário profundo com dois tons semânticos desaturados de papel/estado sobre neutros quentes de papel e tinta café.

### Primary
- **Deep Bordeaux** (`deep-bordeaux`): Cor de identidade da marca, ação principal de cada tela, aba ativa, capítulo selecionado e papel **Gestor**. Evolui para **Deep Bordeaux Hover** (`deep-bordeaux-hover`) e **Deep Bordeaux Active** (`deep-bordeaux-active`) em resposta tátil de clique.
- **Bordeaux Tint** (`bordeaux-tint`) e **Bordeaux Border** (`bordeaux-border`): Fundo rosado pálido e borda delicada usados em badges do papel Gestor, itens selecionados na lista de capítulos/commits e realces sutis de contexto ativo.

### Secondary
- **Sage Writer** (`sage-writer`), **Sage Writer Hover** (`sage-writer-hover`), **Sage Writer Bg** (`sage-writer-bg`), **Sage Writer Border** (`sage-writer-border`) e **Sage Writer Text** (`sage-writer-text`): Cor do papel **Escritor**, estados **Aprovado / Sucesso** e linhas adicionadas em diffs de capítulos. Transmite progresso editorial estável sem parecer verde neon.

### Tertiary
- **Soft Ochre** (`soft-ochre`), **Soft Ochre Hover** (`soft-ochre-hover`), **Soft Ochre Bg** (`soft-ochre-bg`), **Soft Ochre Border** (`soft-ochre-border`) e **Soft Ochre Text** (`soft-ochre-text`): Cor do papel **Revisor**, estados **Pendente / Aguardando** e avisos de atenção em prazos ou revisão.
- **Muted Crimson** (`muted-crimson`, `muted-crimson-bg`, `muted-crimson-border`, `muted-crimson-text`): Reservado estritamente para erros de validação/servidor, Pull Requests rejeitados, linhas removidas em diffs, prazos atrasados e ações destrutivas (como remover capítulo ou colaborador).
- **Slate Info** (`slate-info`, `slate-info-bg`, `slate-info-border`, `slate-info-text`): Azul-ardósia acinzentado para avisos informativos neutros, como o banner de proteção somente leitura da branch `main`.

### Neutral
- **Warm Cream** (`warm-cream`): Fundo principal da aplicação (`body`), áreas de leitura/escrita de capítulos e interior de campos de formulário.
- **Cream Surface** (`cream-surface`): Superfície padrão de cards, painéis, cabeçalho superior e modais, separando containers do fundo principal sem recorrer a sombras pesadas.
- **Cream Surface Hover** (`cream-surface-hover`), **Cream Surface Active** (`cream-surface-active`), **Cream Surface Secondary** (`cream-surface-secondary`) e **Warm Cream Subtle** (`warm-cream-subtle`): Camadas tonais de interação em listas, botões secundários, blocos `code` inline e fundos rebaixados.
- **Mineral Sand** (`mineral-sand`), **Mineral Sand Subtle** (`mineral-sand-subtle`) e **Mineral Sand Hover** (`mineral-sand-hover`): Bordas estruturais de `1px` para cards, divisórias e listas.
- **Mineral Sand Strong** (`mineral-sand-strong`): Borda de maior definição para controles interativos (inputs, selects, textareas, botões secundários e pílulas de filtro), garantindo contraste perceptível de alvo.
- **Warm Espresso** (`warm-espresso`): Texto principal de títulos, prosa de capítulos e rótulos.
- **Warm Taupe** (`warm-taupe`) e **Warm Stone** (`warm-stone`): Metadados, descrições secundárias, datas, rótulos auxiliares e textos de apoio menos proeminentes.
- **Inverse White** (`inverse-white`): Uso exclusivo para texto e ícones sobre fundos escuros `Deep Bordeaux` (botões primários e pílulas/abas preenchidas ativas).

### Named Rules
**The No Pure White Canvas Rule.** Nunca use `inverse-white` (`#FFFFFF`) como fundo de página, card, modal ou campo de texto. Toda superfície clara pertence à família Warm Cream (`warm-cream` e `cream-surface`); o branco puro existe apenas como tinta inversa sobre `deep-bordeaux`.

**The Bordeaux Restraint Rule.** `Deep Bordeaux` deve ocupar no máximo cerca de 10% da área visível de qualquer tela — reservado para a marca, a ação principal, o indicador de aba ativa e o papel Gestor. Sua escassez preserva a serenidade do ateliê editorial.

**The Role & State Consistency Rule.** Cada cor semântica carrega significado fixo em todo o produto: `Deep Bordeaux` = Gestor/ação primária, `Sage Writer` = Escritor/aprovado/adição no diff, `Soft Ochre` = Revisor/pendente/aviso, `Muted Crimson` = erro/rejeição/remoção e `Slate Info` = aviso informativo. Toda informação de estado deve ser acompanhada por rótulo textual claro (`RNF-06`).

## Typography

**Display Font:** Georgia (com fallback `'Times New Roman', serif`)
**Body Font:** System UI Sans (`-apple-system, BlinkMacSystemFont, 'Inter', 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`)
**Label/Mono Font:** JetBrains Mono (com fallback `'SF Mono', ui-monospace, Menlo, Monaco, Consolas, monospace`)

**Character:** O contraste entre a serifa literária (`Georgia`) nos títulos de obra, capítulos e marca e a sans-serif limpa nos controles e metadados aproxima o Gitbook de um livro bem diagramado com ferramentas modernas de edição. A fonte monoespaçada confere precisão técnica imediata a nomes de branches, hashes de commits e identificadores de versão.

### Hierarchy
- **Display** (`700`, `1.875rem` / `clamp(1.75rem, 6vw, 2.5rem)` em telas de autenticação e `clamp(1.375rem, 3vw, 1.875rem)` em cabeçalhos de página, line-height `1.25`): Títulos principais de tela, nome do livro em destaque e cabeçalho de entrada.
- **Headline** (`700`, `1.35rem`–`1.5rem`, line-height `1.25`–`1.3`): Títulos de versão no histórico, títulos de capítulos no leitor/editor e cabeçalhos de seções secundárias.
- **Title** (`600`–`700`, `1.05rem`–`1.125rem`, line-height `1.3`): Títulos de cards de obras, painéis do editor e cabeçalhos de modais.
- **Body** (`400`, `1rem` com variação `0.9375rem` em descrições de cards e alertas, line-height `1.5` na UI e `1.6`–`1.65` em leitura/escrita de capítulos): Prosa dos capítulos, descrições de obras, comentários de revisão e alertas. Manter largura confortável de leitura (idealmente `65–75ch` em áreas de texto contínuo).
- **Label** (`600`, `0.78rem`–`0.9rem`, line-height `1.4`): Rótulos de campos de formulário, botões, abas de navegação, pílulas de filtro e badges de papel/status.
- **Mono** (`500`, `0.8rem`–`0.875rem`, line-height `1.5`): Nomes de branches (`main`, `feat/...`), hashes curtos de commit, contagem ordinal de capítulos e trechos inline em `<code>`.

### Named Rules
**The Editorial Serif Voice Rule.** Use `Georgia` (serifa) exclusivamente para a voz editorial: marca Gitbook, títulos de página, títulos de obras/capítulos e cabeçalhos de leitura histórica. Controles de UI, formulários, botões e tabelas usam sempre a fonte sans-serif para manter escaneabilidade rápida.

**The Monospace Technical Anchor Rule.** Identificadores de versionamento — nomes de branch, hashes de commit e índices de ordem de capítulo — devem sempre usar a pilha monoespaçada para separar visualmente o que é metadado técnico de Git do texto literário.

## Layout

O layout do Gitbook adota um contêiner centralizado com largura máxima confortável de `78rem` (`1248px`) e respiro horizontal fluido (`clamp(0.75rem, 3vw, 1.5rem)`), sustentado por uma escala espacial em múltiplos de `4px` (`space-1` = `0.25rem` até `space-10` = `4rem`).

- **Shell persistente da obra:** cabeçalho horizontal (`topbar`) em `Cream Surface` com marca, breadcrumb da obra, badge do papel do usuário e ação de saída, seguido por uma barra de abas (`book-tabs`) em `Warm Cream` com rolagem horizontal segura em telas estreitas.
- **Grade adaptativa de catálogo e prazos:** `repeat(auto-fill, minmax(min(100%, 19rem), 1fr))` com espaçamento uniforme de `1rem` (`space-4`), garantindo de 1 coluna em mobile (`360px`–`375px`) até 3–4 colunas em desktop (`1280px`–`1440px`) sem quebrar o alinhamento.
- **Mesa de trabalho do Editor (3 colunas em desktop):** lista de capítulos (`minmax(14.5rem, 17.5rem)`), área principal de escrita (`minmax(0, 1fr)`) e painel de commit (`minmax(15.5rem, 19rem)`). Abaixo de `1024px`, colapsa para coluna única vertical com seletor de branch ocupando `100%` da largura.
- **Visualização de Histórico (2 colunas em desktop):** lista rolável de commits (`minmax(17rem, 22rem)`) ao lado do leitor de snapshot (`minmax(0, 1fr)`). Abaixo de `900px`, empilha em coluna única com altura contida para a lista de commits (`20rem`).
- **Modais e Formulários:** largura máxima entre `28rem` (padrão/autenticação) e `34rem` (modais de duas colunas como prazos), empilhando linhas de 2 colunas abaixo de `600px`.
- **Responsividade garantida (`RNF-07`):** nenhuma viewport entre `360px` e `1440px+` pode apresentar overflow horizontal de página; textos longos usam `overflow-wrap: anywhere` e blocos extensos (diffs, leitores e abas) usam rolagem local controlada.

### Named Rules
**The Zero Horizontal Bleed Rule.** Toda tela deve operar sem rolagem horizontal global de `360px` a `1440px+`. Quando um elemento for naturalmente largo (como barra de abas ou comparação de capítulos), a rolagem deve ficar confinada ao próprio contêiner, nunca empurrando o `body`.

## Elevation & Depth

O sistema segue uma filosofia **Híbrida Contida**: superfícies em repouso são planas e distinguem-se por camadas tonais de creme (`Warm Cream` → `Cream Surface` → `Cream Surface Hover`) delimitadas por bordas finas de `1px` em `Mineral Sand`. As sombras quentes definidas em `docs/prototype/css/tokens.css` (tingidas com café `#2B2421` e bordô `#4D0909`, nunca preto puro ou azul frio) entram em cena apenas quando há resposta interativa ou elevação funcional de camadas sobrepostas.

### Shadow Vocabulary
- **Subtle Rest / Hover Lift (`--shadow-sm`)** (`box-shadow: 0 1px 3px rgba(43, 36, 33, 0.04), 0 1px 2px rgba(43, 36, 33, 0.02)`): Elevação quase imperceptível para controles clicáveis ou cards interativos ao receber hover.
- **Interactive Hover (`--shadow-md`)** (`box-shadow: 0 4px 12px rgba(43, 36, 33, 0.05), 0 1px 3px rgba(43, 36, 33, 0.02)`): Usada em cards de obra e itens de commit no estado hover ou em barras de ferramentas fixas ao rolar.
- **Floating Surface (`--shadow-lg`)** (`box-shadow: 0 10px 24px rgba(77, 9, 9, 0.06), 0 3px 8px rgba(43, 36, 33, 0.03)`): Menus suspensos, popovers e notificações toast flutuantes.
- **Modal Dialog (`--shadow-xl`)** (`box-shadow: 0 20px 40px rgba(77, 9, 9, 0.08), 0 6px 16px rgba(43, 36, 33, 0.04)`): Janelas modais sobre o backdrop translúcido quente (`rgba(40, 26, 23, 0.45)`).
- **Primary Focus / Emphasis Glow (`--shadow-glow-primary`)** (`box-shadow: 0 4px 16px rgba(77, 9, 9, 0.15)`): Realce discreto reservado exclusivamente para o hover do botão primário `Deep Bordeaux` em pontos de ação de alta relevância.

### Named Rules
**The Flat-By-Default Rule.** Cards, painéis e barras de navegação são planos em repouso — sustentados por contraste tonal creme e bordas `1px` em `Mineral Sand`. Sombras só aparecem em resposta a estado (hover em elementos clicáveis) ou em camadas genuinamente flutuantes (dropdowns, modais e toasts).

**The Warm Shadow Tint Rule.** Toda sombra do sistema deve ser tingida com a base café (`rgba(43, 36, 33, ...)`) ou bordô (`rgba(77, 9, 9, ...)`). Sombras cinza-frias ou preto puro (`rgba(0, 0, 0, ...)`) sujam a superfície Warm Cream e são proibidas.

## Shapes

A linguagem formal do Gitbook combina **cantos suavemente arredondados** e **bordas contínuas de `1px`**, transmitindo precisão editorial sem rigidez industrial nem exagero lúdico:

- **Micro-elementos (`xs` = `4px`):** trechos `code` inline, pequenos botões de ícone (reordenar/excluir capítulo) e indicadores compactos.
- **Controles de ação e entrada (`sm` = `6px`):** botões primários, secundários e destrutivos, campos de texto, selects, textareas e abas internas de capítulo (`0.375rem`–`0.45rem` na implementação atual; padronizar sobre `6px` / `--radius-sm`).
- **Containers intermediários (`md` = `10px`):** alertas, cartões internos de commit, blocos de resumo de versão e leitores de snapshot.
- **Cards, painéis e modais (`lg` = `14px` e `xl` = `18px`):** painéis estruturais, cards do catálogo de obras, cards de prazo e diálogos modais (`12px`–`16px` no código atual; padronizar sobre `14px` / `--radius-lg` e `18px` / `--radius-xl` para cartões de destaque como autenticação).
- **Badges e pílulas (`full` = `9999px`):** chips de papel (Gestor, Escritor, Revisor), badges de status e pílulas de filtro.

## Components

Os componentes seguem o caráter **Refinado e contido**: hierarquia legível, alvos táteis confortáveis (`min-block-size` entre `2.5rem` e `2.75rem`), foco de teclado de alta visibilidade (`outline: 3px solid var(--color-primary); outline-offset: 2px`) e transições curtas (`150ms`–`200ms cubic-bezier(0.4, 0, 0.2, 1)`) desativadas automaticamente sob `prefers-reduced-motion: reduce`.

### Buttons
Botões comunicam prioridade pela saturação contida e pela nitidez da borda, evitando efeitos espalhafatosos.
- **Shape:** Cantos suavemente arredondados (`6px` / `--radius-sm`), altura mínima de `2.5rem` (`2.75rem` em formulários principais de autenticação; `2.15rem` na variante compacta).
- **Primary:** Fundo `Deep Bordeaux`, borda `Deep Bordeaux`, texto `Inverse White`, peso `600`, preenchimento `0.5rem 0.95rem`.
- **Hover / Focus:** Transição suave de `150ms` para `Deep Bordeaux Hover` com elevação sutil opcional (`--shadow-glow-primary` apenas em CTAs principais); foco visível com anel externo de `3px` em `Deep Bordeaux` e `2px` de afastamento. Estado desabilitado reduz opacidade para `0.6` e bloqueia o cursor.
- **Secondary:** Fundo `Warm Cream`, borda `1px solid` `Mineral Sand Strong`, texto `Warm Espresso`; hover escurece suavemente para `Cream Surface Hover`.
- **Danger:** Fundo `Muted Crimson Bg`, borda `1px solid` `Muted Crimson Border`, texto `Muted Crimson Text` — nunca um bloco vermelho berrante sólido por padrão, preservando a sobriedade do ateliê.

### Chips
Badges de papel, status e pílulas de filtro entregam leitura instantânea de permissões e andamento sem poluir a tela.
- **Style:** Formato pílula (`9999px` / `--radius-full`), borda `1px solid` no tom correspondente, texto `0.78rem`–`0.875rem` semibold, sem quebra de linha (`white-space: nowrap`).
- **State:** Badges de papel e status são informativos (Gestor em `Bordeaux Tint` / `Deep Bordeaux`, Escritor e Aprovado em `Sage Writer Bg` / `Sage Writer Text`, Revisor e Pendente em `Soft Ochre Bg` / `Soft Ochre Text`, Rejeitado/Erro em `Muted Crimson Bg` / `Muted Crimson Text`, Informativo em `Slate Info Bg` / `Slate Info Text`). Pílulas de filtro iniciam em `Warm Cream` com borda `Mineral Sand Strong`, mudam para `Cream Surface Hover` no hover e preenchem em `Deep Bordeaux` com texto `Inverse White` quando ativas.

### Cards / Containers
Painéis e cards estruturam a mesa de trabalho agrupando obras, capítulos, commits e prazos com ritmo previsível.
- **Corner Style:** Bordas arredondadas generosas porém sóbrias (`14px` / `--radius-lg`; `18px` / `--radius-xl` no cartão de autenticação).
- **Background:** `Cream Surface` sobre o fundo `Warm Cream` da página; sub-blocos internos (como leitor de snapshot e metadados de commit) voltam para `Warm Cream` criando alternância tonal clara.
- **Shadow Strategy:** Planos em repouso (conforme *The Flat-By-Default Rule*); cards clicáveis (como cartões de obra ou itens de commit) ganham `Mineral Sand Hover`/`Mineral Sand Strong` na borda e `--shadow-sm` ou `--shadow-md` no hover.
- **Border:** `1px solid` `Mineral Sand` em repouso (`Muted Crimson Border` para destacar prazos vencidos; `Deep Bordeaux` para item selecionado).
- **Internal Padding:** Fluido entre `1rem` e `1.35rem` (`clamp(1rem, 2.5vw, 1.35rem)`), com `gap` interno de `0.75rem` a `1rem`.

### Inputs / Fields
Campos oferecem conforto de digitação prolongada com fronteira clara contra o painel creme.
- **Style:** Fundo `Warm Cream` sobre painéis `Cream Surface`, borda `1px solid` `Mineral Sand Strong`, raio `6px` (`--radius-sm`), altura mínima `2.5rem` (`2.75rem` na autenticação) e preenchimento `0.55rem 0.75rem`. O título de capítulo no editor adota `Georgia` `1.15rem` bold, e o textarea principal reserva altura mínima de `22rem` com `line-height: 1.6`.
- **Focus:** Anel de foco de `3px solid` `Deep Bordeaux` com `outline-offset: 2px` (`:focus-visible`), claramente distinguível na navegação por teclado.
- **Error / Disabled:** Campos inválidos (`aria-invalid="true"`) trocam a borda para `Muted Crimson` e exibem mensagem textual associada abaixo do campo em `Muted Crimson Text`; campos desabilitados/somente leitura sinalizam visualmente o bloqueio sem apagar o texto.

### Navigation
A navegação acompanha o modelo mental de obra e suas áreas (Visão Geral, Editor, Histórico, Prazos, Pull Requests e Colaboradores).
- **Style & Typography:** Barra superior em `Cream Surface` com borda inferior `1px solid` `Mineral Sand`; marca `Gitbook` em `Georgia` `1.25rem` bold `Deep Bordeaux`, separador e título da obra com badge de papel à esquerda, nome do usuário e botão `Sair` à direita. Abaixo, faixa de abas em `Warm Cream` com fonte sans-serif `0.9375rem` semibold e altura mínima de `2.75rem`.
- **States:** Aba em repouso em `Warm Taupe` com borda inferior transparente de `2px`; hover escurece o texto para `Warm Espresso` sobre `Cream Surface`; aba ativa destaca texto e borda inferior de `2px` em `Deep Bordeaux`.
- **Mobile treatment:** Barra superior envolve elementos com `flex-wrap: wrap` e espaçamento uniforme; a faixa de abas mantém itens em linha única (`white-space: nowrap`) com rolagem horizontal local suave, sem estourar a viewport.

### Editorial Version & Diff Banners
Componente de assinatura do Gitbook que deixa explícita a fronteira entre rascunho local, branch de trabalho e versão oficial (`main`), além da revisão de Pull Requests.
- **Protection Banner (`main` somente leitura):** Alerta em `Slate Info Bg` com borda `Slate Info Border` e texto `Slate Info Text`, nome `main` em `<code>` monoespaçado e CTA direto em `Deep Bordeaux` para criar branch de trabalho.
- **Diff & Review Blocks:** Adições de capítulo usam `Sage Writer Bg` com texto `Sage Writer Text`; remoções usam `Muted Crimson Bg` com texto `Muted Crimson Text`; conflitos (`409`) e sugestões pendentes usam alertas de erro/aviso que preservam o rascunho do escritor e explicam a regra bloqueadora.

## Do's and Don'ts

### Do:
- **Do** usar exclusivamente os tokens semânticos de `docs/prototype/css/tokens.css` (e consolidar desvios pontuais em `frontend/src/styles/global.css` ou CSS de features para a fonte canônica de tokens sem alterar a paleta).
- **Do** manter a hierarquia tonal `Warm Cream` (fundo de página e interior de campos) → `Cream Surface` (cards, painéis, topbar e modais) com bordas `1px` em `Mineral Sand`.
- **Do** preservar a separação tipográfica: `Georgia` para títulos editoriais/marca, sans-serif para controles e leitura de interface, e monoespaçada para branches, hashes e ordenação de capítulos.
- **Do** aplicar transições sutis (`150ms`–`200ms cubic-bezier(0.4, 0, 0.2, 1)`) e sempre incluir `@media (prefers-reduced-motion: reduce)` para desativar animações e deslocamentos quando solicitado pelo usuário.
- **Do** garantir estados explícitos de carregamento, vazio, validação e erro com texto claro (nunca dependendo apenas de cor) e foco visível de teclado (`3px solid` `Deep Bordeaux`) em todos os elementos interativos.
- **Do** validar todo ajuste visual em `375px` (mobile), `768px` (tablet) e `1440px` (desktop) garantindo zero overflow horizontal global (`RNF-07`).

### Don't:
- **Don't** usar branco puro (`#FFFFFF`) como fundo de página, card, modal ou campo de texto — reserve `inverse-white` exclusivamente para texto/ícones sobre `Deep Bordeaux`.
- **Don't** introduzir cores fora da paleta Warm Cream & Bordô (como azuis elétricos, roxos de SaaS genérico, verdes neon ou cinzas frios azulados) nem gradientes chamativos.
- **Don't** aplicar sombras pretas puras (`rgba(0, 0, 0, ...)`) ou elevar todos os cards em repouso; respeite *The Flat-By-Default Rule* e *The Warm Shadow Tint Rule*.
- **Don't** usar animações elásticas (`bounce`/`spring` exagerado), transições lentas que atrasem o fluxo de escrita ou efeitos visuais que ignorem `prefers-reduced-motion`.
- **Don't** aplicar `Deep Bordeaux` em grandes blocos de fundo ou em múltiplos botões competindo pela mesma hierarquia na tela — respeite *The Bordeaux Restraint Rule*.
- **Don't** mascarar erros de API ou conflitos de versão (`409`) como estado vazio ou descartar silenciosamente o rascunho do escritor.
