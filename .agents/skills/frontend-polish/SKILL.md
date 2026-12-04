---
name: frontend-polish
description: >-
  Audits and refines responsiveness (375px mobile, 768px tablet, 1440px desktop with zero
  horizontal overflow), visual polish, and subtle CSS micro-interactions while strictly following
  the Gitbook Warm Cream & Bordô design system and prefers-reduced-motion. Use when asked to
  polish UI, fix layout/responsiveness issues, or add subtle animations in frontend/.
---

# Frontend Polish — Responsividade, Polimento Visual e Micro-interações

Use este procedimento ao auditar ou polir telas e componentes de `frontend/`, seguindo sempre `.agents/rules/design-system.md` e os tokens de `docs/prototype/css/tokens.css`.

## 1. Auditoria de Responsividade (Zero Overflow Horizontal)

Inspecione a tela ou componente nos seguintes breakpoints (além de `360px` e `1280px` previstos no RNF-07 do projeto):
- **Mobile (`375px` / `360px`)**: colunas empilhadas em 1 coluna, botões/inputs sem estourar largura (`min-inline-size: 0`, `inline-size: 100%` quando necessário), barra de abas com rolagem horizontal controlada apenas dentro do container próprio e texto longo com `overflow-wrap: anywhere`.
- **Tablet (`768px`)**: transição suave entre layout mobile e desktop, sem cards espremidos nem modais cortados nas bordas.
- **Desktop (`1440px` / `1280px`)**: largura máxima confortável, alinhamento consistente entre cabeçalho, abas e conteúdo, e rolagem contida em listas longas (commits, capítulos, leitor de texto).

**Critério obrigatório:** `document.documentElement.scrollWidth <= window.innerWidth` em todos os viewports auditados.

## 2. Polimento Visual (Fidelidade à Paleta)

- Verifique se todas as cores usam `var(--color-*)` de `frontend/src/styles/global.css` (zero cores hardcoded fora de `docs/prototype/css/tokens.css`).
- Padronize espaçamentos, raios de borda e sombras sutis conforme a escala de `docs/prototype/css/tokens.css` (`--shadow-sm`, `--shadow-md`, `--radius-*`).
- Garanta hierarquia clara entre títulos (`var(--font-serif)`), texto funcional (`var(--font-sans)`) e hashes/nomes de branch (`var(--font-mono)`).
- Confirme alvos interativos confortáveis (mínimo ~`40px–44px` de altura em ações principais no mobile) e contraste legível em todos os badges e alertas.

## 3. Micro-interações Sutis (CSS Puro + Movimento Reduzido)

- Aplique transições curtas e discretas (`150ms–200ms cubic-bezier(0.4, 0, 0.2, 1)`) em hover/focus/active de botões, cards clicáveis, abas e abertura de modais.
- Anime apenas propriedades de baixo custo (`opacity`, `transform`, `background-color`, `border-color`, `box-shadow`). Evite animar `width`, `height`, `top` ou `left`.
- **Obrigatório:** inclua ou preserve um bloco `@media (prefers-reduced-motion: reduce)` que desative animações (`animation-duration: 0.01ms !important`) e transições de movimento (`transition-duration: 0.01ms !important`, `transform: none !important`).

## 4. Validação

1. Execute `npm run build` em `frontend/` e confirme `tsc --noEmit && vite build` sem erros.
2. Valide navegação por teclado (`Tab`, `Enter`, `Esc` em modais) e foco visível (`:focus-visible`).
3. Confirme ausência de overflow horizontal nos viewports `375px`, `768px` e `1440px` e comportamento correto com `prefers-reduced-motion: reduce`.
