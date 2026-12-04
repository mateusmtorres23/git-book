import type { MouseEvent, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { caminhoObra, rotaEditor, rotaHistorico } from '../../../app/rotas';
import type { AbaObra } from '../../../app/rotas';
import { AuthenticatedShell } from '../../../shared/components/AuthenticatedShell';
import { StatePanel } from '../../../shared/components/StatePanel';
import type { CargoColab } from '../books.api';
import type { ContextoObra } from '../useBookContext';

type Props = {
  idLivro: string;
  abaAtiva: AbaObra;
  contexto: ContextoObra;
  aoNavegar: (caminho: string) => void;
  antesDeSair?: () => boolean;
  children: ReactNode;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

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

function classePapelTopbar(papel: CargoColab): string {
  switch (papel) {
    case 'GESTOR':
      return 'badge topbar-role-badge topbar-role-gestor';
    case 'ESCRITOR':
      return 'badge topbar-role-badge topbar-role-escritor';
    case 'REVISOR':
      return 'badge topbar-role-badge topbar-role-revisor';
  }
}

function IconeAba({ id }: { id: AbaObra }) {
  switch (id) {
    case 'obra':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 6.2C9.8 4.9 6.7 4.75 3.8 5.6A1 1 0 0 0 3 6.55V17.4A1 1 0 0 0 4.05 18.35C6.8 17.6 9.8 17.85 12 19.2C14.2 17.85 17.2 17.6 19.95 18.35A1 1 0 0 0 21 17.4V6.55A1 1 0 0 0 20.2 5.6C17.3 4.75 14.2 4.9 12 6.2Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 6.2V19.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'editor':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15.5 4.5L19.5 8.5L9.2 18.8L4.5 19.5L5.2 14.8L15.5 4.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13.5 6.5L17.5 10.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'history':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
          <path d="M12 3V9M12 15V21" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'deadlines':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
          <path d="M8 3V6.5M16 3V6.5M3.5 10H20.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'pull-requests':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="6.5" cy="6.5" r="2.25" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="6.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="17.5" cy="17.5" r="2.25" stroke="currentColor" strokeWidth="1.75" />
          <path
            d="M6.5 8.75V15.25M17.5 15.25V9.5C17.5 7.7 16.1 6.5 14.25 6.5H12.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path d="M14.25 4.25L12 6.5L14.25 8.75" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'colaboradores':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="9.5" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.75" />
          <path d="M4 19C4.7 15.9 6.9 14.5 9.5 14.5C12.1 14.5 14.3 15.9 15 19" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="16.5" cy="9.5" r="2.25" stroke="currentColor" strokeWidth="1.75" />
          <path d="M16.5 14.5C18.3 14.6 19.7 15.7 20.2 18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
  }
}

export function BookAreaLayout({
  idLivro,
  abaAtiva,
  contexto,
  aoNavegar,
  antesDeSair,
  children,
}: Props) {
  const reduceMotion = useReducedMotion();

  function navegarComConfirmacao(evento: MouseEvent<HTMLAnchorElement>, destino: string) {
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }
    evento.preventDefault();
    if (antesDeSair && !antesDeSair()) {
      return;
    }
    aoNavegar(destino);
  }

  const abas: { id: AbaObra; rotulo: string; href: string }[] = [
    { id: 'obra', rotulo: 'Visão geral', href: caminhoObra(idLivro) },
    { id: 'editor', rotulo: 'Editor', href: rotaEditor(idLivro) },
    { id: 'history', rotulo: 'Histórico', href: rotaHistorico(idLivro) },
    { id: 'deadlines', rotulo: 'Prazos', href: caminhoObra(idLivro, 'prazos') },
    { id: 'pull-requests', rotulo: 'Pull Requests', href: caminhoObra(idLivro, 'pull-requests') },
  ];

  if (contexto.meuPapel === 'GESTOR') {
    abas.push({
      id: 'colaboradores',
      rotulo: 'Colaboradores',
      href: caminhoObra(idLivro, 'colaboradores'),
    });
  }

  const breadcrumb = (
    <>
      <span className="topbar-sep" aria-hidden="true">/</span>
      <a
        href={caminhoObra(idLivro)}
        className="topbar-book-link"
        onClick={(e) => navegarComConfirmacao(e, caminhoObra(idLivro))}
      >
        {contexto.livro ? contexto.livro.nomeLivro : 'Obra'}
      </a>
      {contexto.meuPapel && (
        <span className={classePapelTopbar(contexto.meuPapel)}>
          {rotuloPapel(contexto.meuPapel)}
        </span>
      )}
    </>
  );

  const barraAbas = (
    <nav className="book-tabs" aria-label="Áreas da obra">
      <div className="book-tabs-inner">
        {abas.map((aba) => {
          const ativa = aba.id === abaAtiva;
          return (
            <a
              key={aba.id}
              href={aba.href}
              className={ativa ? 'book-tab book-tab-active' : 'book-tab'}
              aria-current={ativa ? 'page' : undefined}
              onClick={(e) => navegarComConfirmacao(e, aba.href)}
            >
              {ativa && (
                <motion.span
                  layoutId={reduceMotion ? undefined : 'book-tab-pill'}
                  className="book-tab-pill"
                  transition={{ duration: reduceMotion ? 0.01 : 0.2, ease: EASE_OUT }}
                />
              )}
              <span className="book-tab-content">
                <IconeAba id={aba.id} />
                <span>{aba.rotulo}</span>
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );

  return (
    <AuthenticatedShell
      usuarioAtual={contexto.usuarioAtual}
      papelNaObra={contexto.meuPapel}
      aoNavegar={aoNavegar}
      antesDeSair={antesDeSair}
      breadcrumb={breadcrumb}
      tabs={barraAbas}
    >
      {contexto.carregando ? (
        <StatePanel tipo="loading" mensagem="Carregando dados da obra…" />
      ) : contexto.erro ? (
        <StatePanel
          tipo="error"
          titulo="Não foi possível abrir esta obra"
          mensagem={contexto.erro}
          acao={
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={contexto.recarregar}>
                Tentar novamente
              </button>
              <a
                href="/"
                className="btn btn-secondary btn-sm"
                onClick={(e) => navegarComConfirmacao(e, '/')}
              >
                Voltar às minhas obras
              </a>
            </>
          }
        />
      ) : (
        children
      )}
    </AuthenticatedShell>
  );
}
