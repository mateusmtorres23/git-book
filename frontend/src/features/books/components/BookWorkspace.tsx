import { useRef } from 'react';
import type { MouseEventHandler, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AbaObra, RotaObra } from '../../../app/rotas';
import { StatePanel } from '../../../shared/components/StatePanel';
import { DeadlinesPage } from '../../deadlines/pages/DeadlinesPage';
import { EditorPage } from '../../editor/pages/EditorPage';
import { HistoryPage } from '../../history/pages/HistoryPage';
import { AreaObraPage } from '../../obras/AreaObraPage';
import type { ContextoObra } from '../useBookContext';
import { ORDEM_ABAS } from './BookTabsBar';

type BookWorkspaceProps = {
  rota: RotaObra;
  busca: string;
  contexto: ContextoObra;
  aoNavegar: (caminho: string) => void;
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
  aoAbrirPullRequest: (idPullRequest: string) => void;
  registrarAntesDeSair: (fn: (() => boolean) | null) => void;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function resolverAbaAtiva(rota: RotaObra): AbaObra {
  switch (rota.secao) {
    case 'editor':
      return 'editor';
    case 'historico':
      return 'history';
    case 'prazos':
      return 'deadlines';
    case 'colaboradores':
      return 'colaboradores';
    case 'pull-requests':
    case 'novoPullRequest':
    case 'pullRequest':
      return 'pull-requests';
    case 'obra':
      return 'obra';
  }
}

const variantesAba = {
  enter: ({ direcao, reduzido }: { direcao: number; reduzido: boolean }) => (
    reduzido
      ? { opacity: 0 }
      : { opacity: 0, transform: `translateX(${direcao * 14}px)` }
  ),
  center: ({ reduzido }: { direcao: number; reduzido: boolean }) => ({
    opacity: 1,
    transform: 'translateX(0px)',
    transition: { duration: reduzido ? 0.01 : 0.22, ease: EASE_OUT },
    transitionEnd: { transform: 'none' },
  }),
  exit: ({ direcao, reduzido }: { direcao: number; reduzido: boolean }) => (
    reduzido
      ? { opacity: 0, transition: { duration: 0.01 } }
      : {
          opacity: 0,
          transform: `translateX(${direcao * -12}px)`,
          transition: { duration: 0.12, ease: EASE_OUT },
        }
  ),
};

export function BookWorkspace({
  rota,
  busca,
  contexto,
  aoNavegar,
  seguirLink,
  aoAbrirPullRequest,
  registrarAntesDeSair,
}: BookWorkspaceProps) {
  const { idLivro, secao } = rota;
  const reduceMotion = Boolean(useReducedMotion());

  const abaAtiva = resolverAbaAtiva(rota);
  const indiceAtual = ORDEM_ABAS.indexOf(abaAtiva);
  const ultimoIndiceRef = useRef(indiceAtual);
  const direcaoRef = useRef(1);

  if (indiceAtual !== ultimoIndiceRef.current) {
    direcaoRef.current = indiceAtual > ultimoIndiceRef.current ? 1 : -1;
    ultimoIndiceRef.current = indiceAtual;
  }

  const branch = new URLSearchParams(busca).get('branch')?.toLowerCase() ?? null;
  const chaveAba = rota.secao === 'pullRequest' ? `pr-${rota.idPullRequest}` : rota.secao;

  if (contexto.carregando) {
    return <StatePanel tipo="loading" mensagem="Carregando dados da obra…" />;
  }

  if (contexto.erro) {
    return (
      <StatePanel
        tipo="error"
        titulo="Não foi possível abrir esta obra"
        mensagem={contexto.erro}
        acao={
          <>
            <button type="button" className="btn btn-primary btn-sm" onClick={contexto.recarregar}>
              Tentar novamente
            </button>
            <a href="/" className="btn btn-secondary btn-sm" onClick={seguirLink}>
              Voltar às minhas obras
            </a>
          </>
        }
      />
    );
  }

  let conteudo: ReactNode;
  switch (secao) {
    case 'editor':
      conteudo = (
        <EditorPage
          key={`${idLivro}/${branch ?? ''}`}
          idLivro={idLivro}
          branchInicial={branch}
          contexto={contexto}
          aoNavegar={aoNavegar}
          registrarAntesDeSair={registrarAntesDeSair}
        />
      );
      break;
    case 'historico':
      conteudo = (
        <HistoryPage
          key={`${idLivro}/${branch ?? ''}`}
          idLivro={idLivro}
          branchInicial={branch}
          contexto={contexto}
          aoNavegar={aoNavegar}
        />
      );
      break;
    case 'prazos':
      conteudo = (
        <DeadlinesPage
          key={idLivro}
          idLivro={idLivro}
          contexto={contexto}
          aoNavegar={aoNavegar}
        />
      );
      break;
    default:
      conteudo = (
        <AreaObraPage
          key={rota.idLivro}
          rota={rota}
          contexto={contexto}
          seguirLink={seguirLink}
          aoAbrirPullRequest={aoAbrirPullRequest}
        />
      );
      break;
  }

  const customMotion = { direcao: direcaoRef.current, reduzido: reduceMotion };

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      custom={customMotion}
      onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}
    >
      <motion.div
        key={chaveAba}
        className="book-tab-stage"
        custom={customMotion}
        variants={variantesAba}
        initial="enter"
        animate="center"
        exit="exit"
      >
        {conteudo}
      </motion.div>
    </AnimatePresence>
  );
}
