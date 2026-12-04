import { useState } from 'react';
import type { MouseEvent, MouseEventHandler } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { GitbookLogo } from '../../shared/components/GitbookLogo';
import './landing.css';

type VistaVitrine = 'editor' | 'pr' | 'historico';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const VISTAS: { id: VistaVitrine; rotulo: string; papel: string; classePapel: string }[] = [
  { id: 'editor', rotulo: 'Editor (branch)', papel: 'Escritor', classePapel: 'badge badge-role-escritor' },
  { id: 'pr', rotulo: 'Pull Request #04', papel: 'Revisor', classePapel: 'badge badge-role-revisor' },
  { id: 'historico', rotulo: 'Histórico (main)', papel: 'Gestor', classePapel: 'badge badge-role-gestor' },
];

type LandingPageProps = {
  aoNavegar: MouseEventHandler<HTMLAnchorElement>;
};

export function LandingPage({ aoNavegar }: LandingPageProps) {
  const [vistaAtiva, definirVistaAtiva] = useState<VistaVitrine>('editor');
  const reduceMotion = useReducedMotion();

  const vistaAtual = VISTAS.find((v) => v.id === vistaAtiva) ?? VISTAS[0];

  function rolarParaTopo(evento: MouseEvent<HTMLAnchorElement>) {
    evento.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
    if (window.location.hash) {
      window.history.replaceState(null, '', '/');
    }
  }

  function rolarParaSecao(evento: MouseEvent<HTMLAnchorElement>, idSecao: string) {
    const destino = document.getElementById(idSecao);
    if (!destino) return;
    evento.preventDefault();
    destino.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    window.history.replaceState(null, '', `#${idSecao}`);
  }

  const transicaoHero = (atraso: number, duracao: number) => ({
    duration: reduceMotion ? 0.01 : duracao,
    delay: reduceMotion ? 0 : atraso,
    ease: EASE_OUT,
  });

  const inicialHero = (deslocamentoPx: number) =>
    reduceMotion
      ? { opacity: 0 }
      : { opacity: 0, transform: `translateY(${deslocamentoPx}px)` };

  const entradaScroll = {
    initial: reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(12px)' },
    whileInView: { opacity: 1, transform: 'translateY(0px)' },
    viewport: { once: true, amount: 0.18 as const },
    transition: { duration: reduceMotion ? 0.01 : 0.45, ease: EASE_OUT },
  };

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-container landing-header-inner">
          <a href="/" className="brand-link" onClick={rolarParaTopo} aria-label="Voltar ao início da página">
            <GitbookLogo size={28} />
          </a>

          <nav className="landing-nav" aria-label="Seções da apresentação">
            <a className="landing-nav-link" href="#fluxo" onClick={(e) => rolarParaSecao(e, 'fluxo')}>
              Fluxo editorial
            </a>
            <a className="landing-nav-link" href="#papeis" onClick={(e) => rolarParaSecao(e, 'papeis')}>
              Papéis na obra
            </a>
            <a className="landing-nav-link" href="#garantias" onClick={(e) => rolarParaSecao(e, 'garantias')}>
              Segurança de versão
            </a>
          </nav>

          <div className="landing-header-actions">
            <a href="/login" className="btn btn-secondary btn-sm" onClick={aoNavegar}>
              Entrar
            </a>
            <a href="/cadastro" className="btn btn-primary btn-sm" onClick={aoNavegar}>
              Criar conta
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero" aria-labelledby="landing-titulo">
          <div className="landing-container">
            <div className="landing-hero-copy">
              <motion.h1
                id="landing-titulo"
                className="landing-headline"
                initial={inicialHero(14)}
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                transition={transicaoHero(0, 0.52)}
              >
                Escreva livros em equipe <em>sem perder uma única versão.</em>
              </motion.h1>

              <motion.p
                className="landing-subhead"
                initial={inicialHero(10)}
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                transition={transicaoHero(0.09, 0.46)}
              >
                Branches independentes, commits imutáveis por capítulo e revisão de Pull Requests
                para manter a versão oficial <code>main</code> sempre protegida.
              </motion.p>

              <motion.ul
                className="landing-rule-strip"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={transicaoHero(0.13, 0.38)}
              >
                <li>
                  <span className="landing-rule-dot" aria-hidden="true" />
                  <span><code>main</code> oficial protegida</span>
                </li>
                <li>
                  <span className="landing-rule-dot" aria-hidden="true" />
                  <span>Commits imutáveis em delta</span>
                </li>
                <li>
                  <span className="landing-rule-dot" aria-hidden="true" />
                  <span>Revisão por papel e sugestões</span>
                </li>
              </motion.ul>
            </div>

            <motion.div
              className="landing-showcase"
              aria-label="Prévia interativa da mesa de trabalho do Gitbook"
              initial={inicialHero(12)}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={transicaoHero(0.165, 0.5)}
            >
              <div className="showcase-chrome">
                <div className="showcase-book-id">
                  <span className="showcase-book-name">Cadernos do Atlântico</span>
                  <span className={vistaAtual.classePapel}>{vistaAtual.papel}</span>
                </div>

                <div className="showcase-tabs" role="tablist" aria-label="Alternar vista da prévia">
                  {VISTAS.map((vista) => {
                    const ativa = vista.id === vistaAtiva;
                    return (
                      <button
                        key={vista.id}
                        type="button"
                        role="tab"
                        aria-selected={ativa}
                        className={ativa ? 'showcase-tab showcase-tab-active' : 'showcase-tab'}
                        onClick={() => definirVistaAtiva(vista.id)}
                      >
                        {vista.rotulo}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="showcase-stage">
                <AnimatePresence mode="popLayout" initial={false}>
                  {vistaAtiva === 'editor' && (
                    <motion.div
                      key="editor"
                      className="preview-editor-grid"
                      role="tabpanel"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(4px)' }}
                      animate={{ opacity: 1, transform: 'translateY(0px)' }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-3px)' }}
                      transition={{ duration: reduceMotion ? 0.01 : 0.2, ease: EASE_OUT }}
                    >
                      <aside className="preview-pane" aria-label="Capítulos da branch">
                        <p className="preview-pane-title">
                          <span>Capítulos (3)</span>
                          <code>feat/cap-3</code>
                        </p>
                        <ul className="preview-chapters">
                          <li className="preview-chapter">
                            <span className="preview-chapter-num">01</span>
                            <span>Prólogo do cais</span>
                          </li>
                          <li className="preview-chapter">
                            <span className="preview-chapter-num">02</span>
                            <span>Cartas de maré</span>
                          </li>
                          <li className="preview-chapter preview-chapter-active">
                            <span className="preview-chapter-num">03</span>
                            <span>O diário de bordo</span>
                          </li>
                        </ul>
                      </aside>

                      <article className="preview-manuscript">
                        <div className="preview-manuscript-head">
                          <h2 className="preview-manuscript-title">Capítulo 3: O diário de bordo</h2>
                          <span className="badge badge-success">Rascunho pronto para commit</span>
                        </div>
                        <p className="preview-prose">
                          Antes que a neblina fechasse o canal, o escrivão abriu o caderno de capa
                          bordô e anotou a hora exata em que a embarcação deixou o estaleiro. Cada
                          emenda ficava registrada à margem, com data e assinatura, para que nenhum
                          relato posterior apagasse o original.
                        </p>
                        <p className="preview-prose preview-prose-muted">
                          Na revisão da tarde, duas passagens foram reorganizadas sem tocar no texto
                          publicado na edição oficial.
                        </p>
                      </article>

                      <aside className="preview-pane" aria-label="Metadados do commit">
                        <p className="preview-pane-title">Registrar Commit</p>
                        <dl className="preview-meta-list">
                          <div className="preview-meta-row">
                            <dt>Branch</dt>
                            <dd><code>feat/cap-3</code></dd>
                          </div>
                          <div className="preview-meta-row">
                            <dt>Base atual</dt>
                            <dd><code>a4f8c1</code></dd>
                          </div>
                          <div className="preview-meta-row">
                            <dt>Delta</dt>
                            <dd><span className="badge badge-success">1 editado</span></dd>
                          </div>
                        </dl>
                        <p className="preview-delta-note">
                          Se outro commit avançar esta branch antes do envio, o rascunho é preservado
                          com aviso explícito de conflito.
                        </p>
                      </aside>
                    </motion.div>
                  )}

                  {vistaAtiva === 'pr' && (
                    <motion.div
                      key="pr"
                      className="preview-pr-grid"
                      role="tabpanel"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(4px)' }}
                      animate={{ opacity: 1, transform: 'translateY(0px)' }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-3px)' }}
                      transition={{ duration: reduceMotion ? 0.01 : 0.2, ease: EASE_OUT }}
                    >
                      <div className="preview-diff-card">
                        <div className="preview-diff-head">
                          <span>Comparação: <code>feat/cap-3</code> → <code>main</code></span>
                          <span className="badge badge-warning">1 sugestão pendente</span>
                        </div>
                        <div className="preview-diff-lines">
                          <div className="preview-diff-line preview-diff-ctx">
                            &nbsp; Capítulo 3: O diário de bordo
                          </div>
                          <div className="preview-diff-line preview-diff-rem">
                            - Antes que a chuva fechasse o porto, o escrivão guardou o livro.
                          </div>
                          <div className="preview-diff-line preview-diff-add">
                            + Antes que a neblina fechasse o canal, o escrivão abriu o caderno de capa bordô e anotou a hora exata.
                          </div>
                          <div className="preview-diff-line preview-diff-ctx">
                            &nbsp; Cada emenda ficava registrada à margem, com data e assinatura.
                          </div>
                        </div>
                      </div>

                      <aside className="preview-suggestion-box" aria-label="Sugestão editorial">
                        <div className="preview-pane-title">
                          <span>Sugestão de revisão</span>
                          <span className="badge badge-role-revisor">Revisor</span>
                        </div>
                        <blockquote className="preview-suggestion-quote">
                          “Trocar <em>hora exata</em> por <em>maré exata</em> para manter a coerência
                          com o Capítulo 2.”
                        </blockquote>
                        <p className="preview-suggestion-rule">
                          Enquanto existir sugestão pendente ou conflito detectado, o Pull Request não
                          pode ser aprovado para a <code>main</code>.
                        </p>
                      </aside>
                    </motion.div>
                  )}

                  {vistaAtiva === 'historico' && (
                    <motion.div
                      key="historico"
                      className="preview-history-grid"
                      role="tabpanel"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(4px)' }}
                      animate={{ opacity: 1, transform: 'translateY(0px)' }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-3px)' }}
                      transition={{ duration: reduceMotion ? 0.01 : 0.2, ease: EASE_OUT }}
                    >
                      <ul className="preview-commit-list" aria-label="Lista de commits da obra">
                        <li className="preview-commit-item preview-commit-item-active">
                          <div className="preview-commit-top">
                            <code>9c2e14</code>
                            <span className="badge badge-info">main</span>
                          </div>
                          <span className="preview-commit-msg">Consolida PR #03: Cartas de maré</span>
                          <span className="preview-commit-author">Helena · Gestor</span>
                        </li>
                        <li className="preview-commit-item">
                          <div className="preview-commit-top">
                            <code>a4f8c1</code>
                            <span className="badge badge-role-escritor">feat/cap-3</span>
                          </div>
                          <span className="preview-commit-msg">Reescreve abertura do capítulo 3</span>
                          <span className="preview-commit-author">Mateus · Escritor</span>
                        </li>
                        <li className="preview-commit-item">
                          <div className="preview-commit-top">
                            <code>3d7b09</code>
                            <span className="badge badge-info">main</span>
                          </div>
                          <span className="preview-commit-msg">Publica prólogo revisado</span>
                          <span className="preview-commit-author">Helena · Gestor</span>
                        </li>
                      </ul>

                      <div className="preview-manuscript">
                        <div className="alert alert-info" role="note">
                          A branch <code>main</code> representa a versão oficial da obra e só é
                          atualizada pela aprovação de um Pull Request.
                        </div>
                        <h2 className="preview-manuscript-title">Snapshot imutável · <code>9c2e14</code></h2>
                        <p className="preview-prose">
                          Qualquer colaborador autorizado pode abrir um commit anterior em modo de
                          leitura para inspecionar o texto exato daquela versão, seus capítulos
                          alterados e a autoria registrada.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="showcase-caption">
                <span>Obra fictícia para demonstração. Alterne as abas acima para explorar o fluxo.</span>
                <span>Editor · Pull Requests · Histórico</span>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="fluxo" className="landing-bordeaux-band" aria-labelledby="fluxo-titulo">
          <div className="landing-container">
            <motion.div className="bordeaux-band-grid" {...entradaScroll}>
              <div>
                <h2 id="fluxo-titulo" className="bordeaux-band-title">
                  A <code>main</code> oficial nunca muda por acidente.
                </h2>
                <p className="bordeaux-band-body">
                  Cada obra separa os rascunhos em andamento da edição consolidada. Nem mesmo o
                  Gestor edita direto na <code>main</code>: toda alteração precisa passar por
                  revisão.
                </p>
              </div>

              <ol className="workflow-steps">
                <li className="workflow-step">
                  <span className="workflow-step-token">1. branch</span>
                  <div className="workflow-step-copy">
                    <strong>Ramifique a partir da versão oficial</strong>
                    <span>Cada escritor cria uma branch isolada com origem rastreável na obra.</span>
                  </div>
                </li>
                <li className="workflow-step">
                  <span className="workflow-step-token">2. commit</span>
                  <div className="workflow-step-copy">
                    <strong>Registre deltas imutáveis por capítulo</strong>
                    <span>Adições, edições, reordenações e exclusões lógicas ficam gravadas com autoria.</span>
                  </div>
                </li>
                <li className="workflow-step">
                  <span className="workflow-step-token">3. Pull Request</span>
                  <div className="workflow-step-copy">
                    <strong>Compare capítulo a capítulo e receba sugestões</strong>
                    <span>Revisores apontam ajustes em trechos específicos antes da decisão final.</span>
                  </div>
                </li>
                <li className="workflow-step">
                  <span className="workflow-step-token">4. main</span>
                  <div className="workflow-step-copy">
                    <strong>Consolide sem conflitos nem pendências</strong>
                    <span>Aprovação limpa promove a revisão; rejeição preserva o trabalho na branch.</span>
                  </div>
                </li>
              </ol>
            </motion.div>
          </div>
        </section>

        <section id="papeis" className="landing-section" aria-labelledby="papeis-titulo">
          <div className="landing-container">
            <motion.div className="section-header-split" {...entradaScroll}>
              <h2 id="papeis-titulo" className="landing-h2">
                Três papéis claros por obra, sem permissões ambíguas.
              </h2>
              <p className="landing-section-lead">
                Cada pessoa entra na obra com um papel definido, validado pelo servidor em todas as
                ações.
              </p>
            </motion.div>

            <motion.div className="roles-index" {...entradaScroll}>
              <article className="role-row">
                <div className="role-row-head">
                  <span className="badge badge-role-gestor">Gestor</span>
                  <h3 className="role-row-name">Dono da obra</h3>
                </div>
                <p className="role-row-summary">
                  Administra a obra, a equipe e os prazos.
                </p>
                <p className="role-row-details">
                  Gerencia colaboradores e metas de entrega, acompanha o histórico e decide quais
                  Pull Requests entram na <code>main</code>.
                </p>
              </article>

              <article className="role-row">
                <div className="role-row-head">
                  <span className="badge badge-role-escritor">Escritor</span>
                  <h3 className="role-row-name">Autor em branch</h3>
                </div>
                <p className="role-row-summary">
                  Escreve em branches próprias sem alterar a edição oficial.
                </p>
                <p className="role-row-details">
                  Cria, edita, reordena e remove capítulos por commits, abre Pull Requests e atualiza
                  o andamento das próprias entregas.
                </p>
              </article>

              <article className="role-row">
                <div className="role-row-head">
                  <span className="badge badge-role-revisor">Revisor</span>
                  <h3 className="role-row-name">Crítica editorial</h3>
                </div>
                <p className="role-row-summary">
                  Revisa as mudanças na versão exata enviada no Pull Request.
                </p>
                <p className="role-row-details">
                  Compara capítulos lado a lado, registra ou retira sugestões em trechos específicos
                  e aprova ou rejeita propostas.
                </p>
              </article>
            </motion.div>
          </div>
        </section>

        <section id="garantias" className="landing-section landing-section-subtle" aria-labelledby="garantias-titulo">
          <div className="landing-container">
            <motion.div className="section-header-split" {...entradaScroll}>
              <h2 id="garantias-titulo" className="landing-h2">
                Regras feitas para proteger o texto.
              </h2>
              <p className="landing-section-lead">
                Travas diretas no fluxo impedem perda de rascunhos e aprovações inconsistentes.
              </p>
            </motion.div>

            <motion.div className="guarantees-grid" {...entradaScroll}>
              <article className="guarantee-block guarantee-wide">
                <div>
                  <h3 className="guarantee-title">Conflito nunca apaga seu rascunho</h3>
                  <p className="guarantee-text">
                    Se a branch mudar antes do seu envio, o sistema avisa o conflito via{' '}
                    <code>idCommitBase</code> e mantém o texto aberto no editor.
                  </p>
                </div>
                <div className="guarantee-artifact">
                  <code>idCommitBase</code>
                  <span className="badge badge-error">409 · Rascunho preservado</span>
                </div>
              </article>

              <article className="guarantee-block guarantee-narrow">
                <div>
                  <h3 className="guarantee-title">Histórico imutável</h3>
                  <p className="guarantee-text">
                    Capítulos removidos usam exclusão lógica e continuam legíveis nas versões
                    anteriores.
                  </p>
                </div>
                <div className="guarantee-artifact">
                  <span>Exclusão lógica</span>
                  <span className="badge badge-info">Versões intactas</span>
                </div>
              </article>

              <article className="guarantee-block guarantee-narrow">
                <div>
                  <h3 className="guarantee-title">Prazos dentro da obra</h3>
                  <p className="guarantee-text">
                    Metas, datas e responsáveis ficam junto do editor, com filtros por status e
                    atraso.
                  </p>
                </div>
                <div className="guarantee-artifact">
                  <span>Controle por responsável</span>
                  <span className="badge badge-warning">Entregas visíveis</span>
                </div>
              </article>

              <article className="guarantee-block guarantee-wide">
                <div>
                  <h3 className="guarantee-title">Aprovação bloqueada com pendências</h3>
                  <p className="guarantee-text">
                    Sugestões abertas ou conflitos contra a <code>main</code> travam o merge. Em caso
                    de rejeição, seus commits continuam salvos na branch.
                  </p>
                </div>
                <div className="guarantee-artifact">
                  <span>Revisão vinculada ao commit</span>
                  <span className="badge badge-success">Merge seguro na main</span>
                </div>
              </article>
            </motion.div>
          </div>
        </section>

        <section className="landing-closing" aria-labelledby="closing-titulo">
          <div className="landing-container">
            <motion.div className="landing-closing-card" {...entradaScroll}>
              <div className="landing-closing-inner">
                <h2 id="closing-titulo" className="landing-closing-title">
                  Comece sua próxima obra com histórico organizado.
                </h2>
                <p className="landing-closing-subhead">
                  Crie sua conta para iniciar um livro como Gestor ou entre para continuar nas obras
                  em que você colabora.
                </p>
                <div className="landing-hero-ctas">
                  <a
                    href="/cadastro"
                    className="btn landing-cta-primary landing-cta-inverse"
                    onClick={aoNavegar}
                  >
                    Criar conta
                  </a>
                  <a
                    href="/login"
                    className="btn landing-cta-secondary landing-cta-outline-light"
                    onClick={aoNavegar}
                  >
                    Entrar
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span className="landing-footer-brand">
            <GitbookLogo size={20} />
          </span>
          <span className="landing-footer-sep" aria-hidden="true">·</span>
          <span>Projeto acadêmico de Desenvolvimento Web</span>
        </div>
      </footer>
    </div>
  );
}
