import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../../features/auth/AuthProvider';
import { buscarUsuarioAtual } from '../../features/books/books.api';
import type { CargoColab, Usuario } from '../../features/books/books.api';
import { useApi } from '../api/useApi';
import { limparCacheAbas } from '../cache/tabDataCache';
import { GitbookLogo } from './GitbookLogo';
import { ConfirmModal } from './ModalDialog';

type AuthenticatedShellProps = {
  usuarioAtual?: Usuario | null;
  papelNaObra?: CargoColab | null;
  aoNavegar?: (destino: string) => void;
  antesDeSair?: () => boolean;
  breadcrumb?: ReactNode;
  tabs?: ReactNode;
  mainClassName?: string;
  children: ReactNode;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const formatadorDataLonga = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

function formatarDataCriacao(valor?: string): string {
  if (!valor) return 'Indisponível';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : formatadorDataLonga.format(data);
}

function iniciaisUsuario(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function rotuloPapel(papel: CargoColab): string {
  switch (papel) {
    case 'GESTOR':
      return 'Gestor';
    case 'ESCRITOR':
      return 'Escritor';
    case 'REVISOR':
      return 'Revisor';
  }
}

function classePapel(papel: CargoColab): string {
  switch (papel) {
    case 'GESTOR':
      return 'badge badge-role-gestor';
    case 'ESCRITOR':
      return 'badge badge-role-escritor';
    case 'REVISOR':
      return 'badge badge-role-revisor';
  }
}

export function AuthenticatedShell({
  usuarioAtual,
  papelNaObra,
  aoNavegar,
  antesDeSair,
  breadcrumb,
  tabs,
  mainClassName,
  children,
}: AuthenticatedShellProps) {
  const { encerrarSessao } = useAuth();
  const api = useApi();
  const reduceMotion = useReducedMotion();

  const [usuarioLocal, definirUsuarioLocal] = useState<Usuario | null>(null);
  const [perfilAberto, definirPerfilAberto] = useState(false);
  const [idCopiado, definirIdCopiado] = useState(false);
  const [modalSaidaAberto, definirModalSaidaAberto] = useState(false);
  const [saindo, definirSaindo] = useState(false);
  const [erroSaida, definirErroSaida] = useState<string | null>(null);

  const perfilWrapRef = useRef<HTMLDivElement>(null);

  const usuario = usuarioAtual ?? usuarioLocal;

  useEffect(() => {
    if (usuarioAtual !== undefined) return;
    const controle = new AbortController();
    void buscarUsuarioAtual(api, controle.signal)
      .then((dados) => {
        if (!controle.signal.aborted) definirUsuarioLocal(dados);
      })
      .catch(() => {
        if (!controle.signal.aborted) definirUsuarioLocal(null);
      });
    return () => controle.abort();
  }, [api, usuarioAtual]);

  // Fecha o popover de perfil ao clicar fora ou apertar Escape
  useEffect(() => {
    if (!perfilAberto) return;

    function aoClicarFora(evento: globalThis.MouseEvent) {
      if (perfilWrapRef.current && !perfilWrapRef.current.contains(evento.target as Node)) {
        definirPerfilAberto(false);
      }
    }

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') definirPerfilAberto(false);
    }

    document.addEventListener('mousedown', aoClicarFora);
    window.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      window.removeEventListener('keydown', aoTeclar);
    };
  }, [perfilAberto]);

  function clicarMarca(evento: MouseEvent<HTMLAnchorElement>) {
    if (!aoNavegar) return;
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }
    evento.preventDefault();
    if (antesDeSair && !antesDeSair()) return;
    aoNavegar('/');
  }

  function abrirConfirmacaoSaida() {
    definirPerfilAberto(false);
    if (antesDeSair && !antesDeSair()) return;
    definirErroSaida(null);
    definirModalSaidaAberto(true);
  }

  async function confirmarSaida() {
    definirSaindo(true);
    definirErroSaida(null);
    try {
      limparCacheAbas();
      const resultado = await encerrarSessao();
      if (resultado.tipo === 'falhaComunicacao') {
        definirErroSaida(resultado.mensagem);
        definirModalSaidaAberto(false);
        return;
      }
      definirModalSaidaAberto(false);
      if (aoNavegar) {
        aoNavegar('/login');
      } else {
        window.history.replaceState(null, '', '/login');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    } finally {
      definirSaindo(false);
    }
  }

  function copiarIdConta() {
    if (!usuario) return;
    void navigator.clipboard?.writeText(usuario.idUsuario).then(() => {
      definirIdCopiado(true);
      window.setTimeout(() => definirIdCopiado(false), 1800);
    });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            {aoNavegar ? (
              <a href="/" className="brand-link brand-link-inverse" onClick={clicarMarca}>
                <GitbookLogo size={26} invert />
              </a>
            ) : (
              <span className="brand-link brand-link-inverse">
                <GitbookLogo size={26} invert />
              </span>
            )}
            {breadcrumb}
          </div>

          <div className="topbar-right">
            {usuario && (
              <div className="profile-menu-wrap" ref={perfilWrapRef}>
                <button
                  type="button"
                  className="topbar-user-pill"
                  aria-haspopup="dialog"
                  aria-expanded={perfilAberto}
                  aria-label={`Dados da conta de ${usuario.nomeUsuario}`}
                  onClick={() => definirPerfilAberto((aberto) => !aberto)}
                >
                  <span className="topbar-user-avatar" aria-hidden="true">
                    {iniciaisUsuario(usuario.nomeUsuario)}
                  </span>
                  <span className="topbar-user">{usuario.nomeUsuario}</span>
                  <svg
                    className={perfilAberto ? 'profile-chevron profile-chevron-open' : 'profile-chevron'}
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4.25 6.25L8 10L11.75 6.25"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                <AnimatePresence>
                  {perfilAberto && (
                    <motion.div
                      className="profile-popover"
                      role="dialog"
                      aria-label="Informações do perfil"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.95) translateY(-4px)' }}
                      animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96) translateY(-2px)' }}
                      transition={{ duration: reduceMotion ? 0.01 : 0.16, ease: EASE_OUT }}
                    >
                      <div className="profile-popover-head">
                        <div className="profile-popover-avatar" aria-hidden="true">
                          {iniciaisUsuario(usuario.nomeUsuario)}
                        </div>
                        <div className="profile-popover-identity">
                          <strong className="profile-popover-name">{usuario.nomeUsuario}</strong>
                          <span className="profile-popover-email">{usuario.email}</span>
                        </div>
                      </div>

                      <dl className="profile-popover-meta">
                        <div className="profile-popover-row">
                          <dt>Membro desde</dt>
                          <dd>{formatarDataCriacao(usuario.dataCriacao)}</dd>
                        </div>
                        {papelNaObra && (
                          <div className="profile-popover-row">
                            <dt>Papel nesta obra</dt>
                            <dd>
                              <span className={classePapel(papelNaObra)}>{rotuloPapel(papelNaObra)}</span>
                            </dd>
                          </div>
                        )}
                        <div className="profile-popover-row">
                          <dt>ID da conta</dt>
                          <dd className="profile-id-cell">
                            <code>{usuario.idUsuario.slice(0, 8)}</code>
                            <button
                              type="button"
                              className="profile-copy-btn"
                              onClick={copiarIdConta}
                            >
                              {idCopiado ? 'Copiado' : 'Copiar'}
                            </button>
                          </dd>
                        </div>
                      </dl>

                      <div className="profile-popover-footer">
                        {breadcrumb && aoNavegar && (
                          <a
                            href="/"
                            className="btn btn-secondary btn-sm"
                            onClick={(e) => {
                              definirPerfilAberto(false);
                              clicarMarca(e);
                            }}
                          >
                            Minhas obras
                          </a>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={abrirConfirmacaoSaida}
                        >
                          Sair da conta
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <button
              type="button"
              className="btn btn-topbar-ghost btn-sm"
              onClick={abrirConfirmacaoSaida}
              disabled={saindo}
            >
              {saindo ? 'Saindo…' : 'Sair'}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {tabs && (
            <motion.div
              key="shell-tabs"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-6px)' }}
              animate={{
                opacity: 1,
                transform: 'translateY(0px)',
                transition: { duration: reduceMotion ? 0.01 : 0.2, ease: EASE_OUT },
              }}
              exit={
                reduceMotion
                  ? { opacity: 0, transition: { duration: 0.01 } }
                  : {
                      opacity: 0,
                      transform: 'translateY(-4px)',
                      transition: { duration: 0.12, ease: EASE_OUT },
                    }
              }
            >
              {tabs}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className={mainClassName ? `page-container ${mainClassName}` : 'page-container'}>
        {erroSaida && (
          <div className="alert alert-error" role="alert">
            {erroSaida}
          </div>
        )}
        {children}
      </main>

      <ConfirmModal
        aberto={modalSaidaAberto}
        titulo="Sair da sua conta?"
        descricao="Sua sessão será encerrada e você será redirecionado para a tela de login."
        textoCancelar="Continuar aqui"
        textoConfirmar="Sair da conta"
        textoProcessando="Saindo…"
        processando={saindo}
        aoConfirmar={() => void confirmarSaida()}
        aoCancelar={() => definirModalSaidaAberto(false)}
      />
    </div>
  );
}
