import type { MouseEventHandler, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { GitbookLogo } from '../../../shared/components/GitbookLogo';
import '../auth.css';

export type ModoAuth = 'login' | 'cadastro';

type AuthLayoutProps = {
  modo: ModoAuth;
  titulo: string;
  subtitulo: string;
  aoNavegar: MouseEventHandler<HTMLAnchorElement>;
  children: ReactNode;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function AuthLayout({ modo, titulo, subtitulo, aoNavegar, children }: AuthLayoutProps) {
  const reduceMotion = useReducedMotion();
  const direcao = modo === 'cadastro' ? 1 : -1;

  return (
    <div className="auth-split">
      <aside className="auth-showcase" aria-label="Apresentação do Gitbook">
        <a
          href="/"
          className="auth-showcase-brand"
          onClick={aoNavegar}
          aria-label="Voltar para a página inicial do Gitbook"
        >
          <GitbookLogo size={30} invert />
        </a>

        <div className="auth-showcase-body">
          {modo === 'login' ? (
            <>
              <p className="auth-showcase-quote">
                De volta à sua <em>mesa de escrita.</em>
              </p>
              <p className="auth-showcase-lead">
                Retome seus capítulos exatamente do último commit.
              </p>
            </>
          ) : (
            <>
              <p className="auth-showcase-quote">
                Sua primeira edição <em>começa aqui.</em>
              </p>
              <p className="auth-showcase-lead">
                Organize obras, revisões e entregas em um só lugar.
              </p>
            </>
          )}

          <div className="auth-branch-plate" aria-hidden="true">
            <svg
              className="auth-branch-svg"
              viewBox="0 0 360 94"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Linha main */}
              <motion.path
                d="M22 68 H338"
                stroke="var(--color-bg)"
                strokeOpacity="0.45"
                strokeWidth="2"
                strokeLinecap="round"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.7, ease: EASE_OUT }}
              />
              {/* Ramo da branch saindo e voltando em Pull Request */}
              <motion.path
                d="M78 68 C108 68 118 26 154 26 H228 C262 26 274 68 304 68"
                stroke="var(--color-primary-border)"
                strokeWidth="2.25"
                strokeLinecap="round"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: reduceMotion ? 0.01 : 0.85,
                  delay: reduceMotion ? 0 : 0.14,
                  ease: EASE_OUT,
                }}
              />
              {/* Nós na main */}
              <circle cx="28" cy="68" r="5" fill="var(--color-bg)" />
              <circle cx="78" cy="68" r="5.5" fill="var(--color-primary)" stroke="var(--color-bg)" strokeWidth="2.2" />
              <circle cx="304" cy="68" r="6" fill="var(--color-bg)" />
              <circle cx="336" cy="68" r="4" fill="var(--color-bg)" fillOpacity="0.55" />
              {/* Nós na branch */}
              <circle cx="158" cy="26" r="5" fill="var(--color-primary)" stroke="var(--color-primary-border)" strokeWidth="2.2" />
              <circle cx="224" cy="26" r="5" fill="var(--color-primary-border)" />
            </svg>
            <div className="auth-branch-legend">
              <span>branch · commit · Pull Request</span>
              <span className="auth-branch-pill">main</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="auth-panel">
        <div className="auth-form-shell">
          <a href="/" className="auth-back-link" onClick={aoNavegar}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Voltar ao início</span>
          </a>

          <nav className="auth-switcher" aria-label="Alternar entre entrar e criar conta">
            <a
              href="/login"
              className={
                modo === 'login'
                  ? 'auth-switcher-link auth-switcher-link-active'
                  : 'auth-switcher-link'
              }
              aria-current={modo === 'login' ? 'page' : undefined}
              onClick={aoNavegar}
            >
              {modo === 'login' && (
                <motion.span
                  layoutId={reduceMotion ? undefined : 'auth-switcher-indicator'}
                  className="auth-switcher-indicator"
                  transition={{ duration: reduceMotion ? 0.01 : 0.22, ease: EASE_OUT }}
                />
              )}
              <span className="auth-switcher-label">Entrar</span>
            </a>

            <a
              href="/cadastro"
              className={
                modo === 'cadastro'
                  ? 'auth-switcher-link auth-switcher-link-active'
                  : 'auth-switcher-link'
              }
              aria-current={modo === 'cadastro' ? 'page' : undefined}
              onClick={aoNavegar}
            >
              {modo === 'cadastro' && (
                <motion.span
                  layoutId={reduceMotion ? undefined : 'auth-switcher-indicator'}
                  className="auth-switcher-indicator"
                  transition={{ duration: reduceMotion ? 0.01 : 0.22, ease: EASE_OUT }}
                />
              )}
              <span className="auth-switcher-label">Criar conta</span>
            </a>
          </nav>

          <div className="auth-stage">
            <AnimatePresence mode="wait" initial={false}>
              <motion.section
                key={modo}
                aria-labelledby="auth-titulo"
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: `translateX(${direcao * 10}px)` }
                }
                animate={{
                  opacity: 1,
                  transform: 'translateX(0px)',
                  transition: { duration: reduceMotion ? 0.01 : 0.2, ease: EASE_OUT },
                }}
                exit={
                  reduceMotion
                    ? { opacity: 0, transition: { duration: 0.01 } }
                    : {
                        opacity: 0,
                        transform: `translateX(${direcao * -8}px)`,
                        transition: { duration: 0.12, ease: EASE_OUT },
                      }
                }
              >
                <div className="auth-form-header">
                  <h1 id="auth-titulo" className="auth-form-title">{titulo}</h1>
                  <p className="auth-form-subtitle">{subtitulo}</p>
                </div>
                {children}
              </motion.section>
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
