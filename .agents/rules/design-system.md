---
trigger: glob
globs: frontend/**/*.{tsx,ts,css,html}
description: Regras do Design System Warm Cream & Bordô, acessibilidade e movimento reduzido para o front-end do Gitbook.
---

# Design System — Gitbook (Warm Cream & Bordô)

Referência oficial de tokens de cor, tipografia, espaçamento, bordas, sombras e transições do projeto:

@[Design System](docs/prototype/css/tokens.css)

## Regras Obrigatórias para Arquivos de Front-end

1. **Proibição de cores hardcoded fora da paleta:**
   - **Nunca** introduza valores hexadecimais, `rgb()`, `rgba()` ou `hsl()` arbitrários fora da paleta documentada acima.
   - Utilize sempre as variáveis CSS (`var(--color-*)`, `var(--font-*)`, etc.) definidas em `frontend/src/styles/global.css`. Se precisar de um token que já existe em `docs/prototype/css/tokens.css` e ainda não está em `frontend/src/styles/global.css`, declare-o primeiro em `:root` no `global.css` mantendo o valor exato da documentação.
   - Preserve a semântica visual por papel: **Gestor** (`#4D0909` bordô), **Escritor** (`#446E5C` / `#2D5242` verde eucalipto) e **Revisor** (`#8C6B3E` / `#6B4E26` ocre suave).

2. **Respeito rigoroso a `prefers-reduced-motion`:**
   - Toda transição, animação ou micro-interação deve respeitar `@media (prefers-reduced-motion: reduce)`.
   - Quando `prefers-reduced-motion: reduce` estiver ativo, desative animações de movimento/transformação e reduza durações de transição para `0.01ms` (mantendo apenas feedback instantâneo de estado, sem movimento).
   - Em modo normal, utilize apenas transições sutis baseadas nos tokens do projeto (`150ms`–`300ms` com `cubic-bezier(0.4, 0, 0.2, 1)`), animando preferencialmente `opacity`, `transform`, `background-color`, `border-color` e `box-shadow`.

3. **Stack de estilização:**
   - O front-end utiliza **CSS puro** com Custom Properties em `frontend/src/styles/global.css`. Não introduza Tailwind CSS, `shadcn/ui` ou bibliotecas externas de animação/UI sem aprovação explícita.

4. **Acessibilidade e estados de interface (`docs/requirements.md` — RNF-05, RNF-06, RNF-07):**
   - Preserve foco visível em todos os elementos interativos (`:focus-visible`) e operabilidade completa por teclado.
   - Nunca transmita erros, sucessos ou status apenas por cor — combine cor com rótulo textual claro e atributos ARIA adequados (`role="alert"`, `role="status"`, `aria-current`, `aria-invalid`).
   - Distinga visualmente os estados de carregamento, vazio, validação e erro.
   - Mantenha layout responsivo sem overflow horizontal de `360px`/`375px` até `1440px`.
