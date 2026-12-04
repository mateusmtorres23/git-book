# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Equipes que escrevem e revisam livros de forma colaborativa, organizadas em três papéis por obra:

- **Gestor (dono do livro):** cria e administra a obra, gerencia colaboradores e prazos, acompanha o histórico e decide quais alterações entram na versão oficial (`main`).
- **Escritor:** trabalha em branches independentes de sua responsabilidade, cria/edita/reordena/exclui capítulos via commits, propõe Pull Requests para a `main` e atualiza o andamento das próprias entregas.
- **Revisor:** consulta a obra, analisa Pull Requests, propõe ou retira sugestões em trechos específicos dos capítulos propostos e pode aprovar ou rejeitar Pull Requests.

## Product Purpose

Organizar a escrita colaborativa de livros em um fluxo versionado, rastreável e auditável inspirado no Git — evitando sobrescrita acidental, perda de versões anteriores e revisões desorganizadas por troca manual de arquivos.

O projeto é desenvolvido como trabalho acadêmico da disciplina de Desenvolvimento Web (equipe de 3 integrantes). O sucesso da entrega é comprovado pela execução ponta a ponta com persistência real em PostgreSQL: cadastrar usuários, autenticar, criar livro, gerenciar colaboradores, escrever em branch isolada, registrar commits com proteção contra conflito, abrir e revisar Pull Requests (com diff por capítulo e sugestões), consolidar alterações na `main`, consultar o histórico imutável e acompanhar prazos.

## Positioning

Aplica o modelo real de versionamento do Git diretamente à escrita de capítulos: cada obra possui uma `main` oficial protegida (que só muda mediante aprovação de Pull Request sem conflitos e sem sugestões pendentes), branches independentes com origem rastreável, commits imutáveis em formato delta com exclusão lógica (*tombstones*), detecção de concorrência via `idCommitBase` e revisão editorial vinculada à versão exata submetida no Pull Request.

## Operating Context

- **Ambiente técnico existente:** aplicação web SPA (React 19 + TypeScript + Vite 7 em `frontend/`) integrada a uma API REST (Spring Boot 4.1.1 + Java 17 + Flyway + PostgreSQL 16 em `backend/`).
- **Fluxos já presentes no código:** cadastro/login/renovação/logout (JWT RS256 em memória + refresh token em cookie `HttpOnly`/`Secure`/`SameSite=Strict` + CSRF), catálogo e criação de obras (`/`, `/obras/nova`), área da obra (`/obras/:id`), gestão de colaboradores (`/obras/:id/colaboradores`), editor com branches e commits (`/obras/:id/editor`), histórico e leitura de versões antigas (`/obras/:id/historico`), prazos e entregas (`/obras/:id/prazos`) e Pull Requests com comparação por capítulo e sugestões (`/obras/:id/pull-requests`).
- **Contexto de demonstração:** ambiente local reproduzível (desenvolvimento via Vite/Spring Boot e containerização Docker com banco vazio via migrations Flyway `V1`–`V5`).

## Capabilities and Constraints

- **Regras de negócio invioláveis (aplicadas no backend e refletidas na UI):**
  - Autorização por livro e por papel em todas as operações protegidas (`RN-01`, `RNF-01`); vínculo único `(id_usuario, id_livro)` (`RN-02`).
  - A `main` nunca aceita commits diretos — nem do Gestor (`RN-03`, `RN-05`).
  - Commits são imutáveis e preservam autoria e conteúdo histórico (`RN-06`); conflitos de edição concorrente (`409` via `idCommitBase`) não devem descartar silenciosamente o rascunho do escritor (`US-09 CA-04`).
  - Pull Requests com conflito ou sugestões ativas (`PENDENTE`) não podem ser aprovados (`RN-09`, `RN-12`); rejeição ou conflito preserva a `main` e os commits do escritor (`RN-10`).
  - Somente o Gestor administra prazos; o responsável (ou o Gestor) atualiza o andamento das próprias entregas (`RN-13`).
- **Fora do escopo inicial:** edição simultânea em tempo real, sincronização com Git externo, exportação PDF/ePub, notificações, recuperação de senha por e-mail, publicação comercial/planos pagos, múltiplos gestores por livro e resolução automática de conflitos.
- **Flexibilidade técnica de front-end:** o projeto atualmente usa CSS puro em `frontend/`, mas o time está aberto a adotar outras ferramentas de estilização/UI no front-end caso faça sentido para evoluir a interface.
- **Idioma e terminologia:** interface 100% em português brasileiro (`pt-BR`), mantendo termos consagrados do domínio editorial/Git utilizados no projeto (`main`, `branch`, `commit`, `Pull Request`).

## Brand Commitments

- **Nome oficial:** Gitbook.
- **Voz:** editorial, sóbria, clara e direta em português brasileiro.
- **Compromisso vinculante de paleta:** preservar a paleta de cores já documentada em `docs/prototype/css/tokens.css` (*Warm Cream & Bordô*).

## Evidence on Hand

- Catálogo de requisitos e regras de negócio: `docs/requirements.md` e `docs/user-stories.md`.
- Protótipo estático de referência e tokens documentados: `docs/prototype/` e `docs/prototype/css/tokens.css`.
- Implementação integrada real de backend e frontend em `backend/` e `frontend/`.
- **Ausências que futuras entregas NÃO devem fabricar:** não existem depoimentos de clientes, logotipos de empresas parceiras, métricas públicas de usuários, benchmarks, planos de preço ou licenciamento comercial.

## Product Principles

1. **Segurança da versão oficial em primeiro lugar:** deixar sempre evidente a fronteira entre rascunho local, commit confirmado em branch de trabalho e versão oficial (`main`).
2. **Permissões visíveis e sem surpresas:** cada papel (Gestor, Escritor, Revisor) enxerga com clareza o que pode ler, editar ou decidir, sem ocultar a regra quando uma ação é bloqueada.
3. **Preservação do trabalho do autor:** nenhum erro, conflito de versão (`409`) ou rejeição de revisão deve apagar o texto escrito sem confirmação explícita.
4. **Honestidade de estado:** distinguir claramente carregamento, estado vazio, validação de formulário e falha de comunicação — nunca simular sucesso nem mascarar erro como lista vazia.

## Accessibility & Inclusion

Requisitos estabelecidos em `docs/requirements.md`:

- **RNF-05:** a interface deve distinguir carregamento, vazio, validação e falha em livros, commits, Pull Requests e sugestões; erros nunca podem aparecer como sucesso.
- **RNF-06:** fluxos principais operáveis por teclado, com rótulos associados, foco visível e mensagens independentes de cor.
- **RNF-07:** interface utilizável em larguras de `360px` a `1280px+` (incluindo `375px`, `768px` e `1440px`), sem overflow horizontal e com rolagem controlada em comparações extensas.
- Respeito a `prefers-reduced-motion` em qualquer animação ou transição.
