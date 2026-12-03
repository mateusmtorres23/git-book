import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent, MouseEventHandler, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { buscarUsuarioAtual } from '../features/books/books.api';
import type { CargoColab, Usuario } from '../features/books/books.api';
import { BookTabsBar } from '../features/books/components/BookTabsBar';
import { BookWorkspace, resolverAbaAtiva } from '../features/books/components/BookWorkspace';
import { useBookContext } from '../features/books/useBookContext';
import { NovaObraPage } from '../features/obras/NovaObraPage';
import { HomePage } from '../pages/HomePage';
import { useApi } from '../shared/api/useApi';
import { AuthenticatedShell } from '../shared/components/AuthenticatedShell';
import { caminhoNovaObra, caminhoObra, caminhoPullRequest, lerRotaObra } from './rotas';

type AuthenticatedAreaProps = {
  caminho: string;
  busca: string;
  navegarPara: (destino: string) => void;
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
  continuarNoDestino: (destino: string) => void;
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

export function AuthenticatedArea({
  caminho,
  busca,
  navegarPara,
  seguirLink,
  continuarNoDestino,
}: AuthenticatedAreaProps) {
  const api = useApi();
  const reduceMotion = useReducedMotion();
  const [usuarioGlobal, definirUsuarioGlobal] = useState<Usuario | null>(null);
  const antesDeSairRef = useRef<(() => boolean) | null>(null);

  const registrarAntesDeSair = useCallback((fn: (() => boolean) | null) => {
    antesDeSairRef.current = fn;
  }, []);

  const confirmarAntesDeSair = useCallback(() => {
    return antesDeSairRef.current ? antesDeSairRef.current() : true;
  }, []);

  // Carrega o perfil do usuário uma única vez enquanto a área autenticada estiver montada
  useEffect(() => {
    const controle = new AbortController();
    void buscarUsuarioAtual(api, controle.signal)
      .then((dados) => {
        if (!controle.signal.aborted) definirUsuarioGlobal(dados);
      })
      .catch(() => {
        if (!controle.signal.aborted) definirUsuarioGlobal(null);
      });
    return () => controle.abort();
  }, [api]);

  const ehNovaObra = caminho.replace(/\/$/, '') === caminhoNovaObra;
  const rotaObra = ehNovaObra ? null : lerRotaObra(caminho, busca);
  const contextoObra = useBookContext(rotaObra ? rotaObra.idLivro : null);

  function navegarComConfirmacao(evento: MouseEvent<HTMLAnchorElement>, destino: string) {
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }
    evento.preventDefault();
    if (!confirmarAntesDeSair()) return;
    navegarPara(destino);
  }

  let breadcrumb: ReactNode = null;
  let tabs: ReactNode = null;
  let chaveVista: string;
  let conteudoVista: ReactNode;

  if (ehNovaObra) {
    chaveVista = 'nova-obra';
    breadcrumb = (
      <>
        <span className="topbar-sep" aria-hidden="true">/</span>
        <span className="topbar-book-title">Nova obra</span>
      </>
    );
    conteudoVista = (
      <NovaObraPage
        seguirLink={seguirLink}
        aoNavegar={navegarPara}
        aoCriar={(idLivro) => continuarNoDestino(caminhoObra(idLivro))}
      />
    );
  } else if (rotaObra) {
    const abaAtiva = resolverAbaAtiva(rotaObra);
    chaveVista = `obra-${rotaObra.idLivro}`;
    breadcrumb = (
      <>
        <span className="topbar-sep" aria-hidden="true">/</span>
        <a
          href={caminhoObra(rotaObra.idLivro)}
          className="topbar-book-link"
          onClick={(e) => navegarComConfirmacao(e, caminhoObra(rotaObra.idLivro))}
        >
          {contextoObra.livro ? contextoObra.livro.nomeLivro : 'Obra'}
        </a>
        {contextoObra.meuPapel && (
          <span className={classePapelTopbar(contextoObra.meuPapel)}>
            {rotuloPapel(contextoObra.meuPapel)}
          </span>
        )}
      </>
    );
    tabs = (
      <BookTabsBar
        idLivro={rotaObra.idLivro}
        abaAtiva={abaAtiva}
        meuPapel={contextoObra.meuPapel}
        aoNavegar={navegarPara}
        antesDeSair={confirmarAntesDeSair}
      />
    );
    conteudoVista = (
      <BookWorkspace
        key={rotaObra.idLivro}
        rota={rotaObra}
        busca={busca}
        contexto={contextoObra}
        aoNavegar={navegarPara}
        seguirLink={seguirLink}
        aoAbrirPullRequest={(idPullRequest) => continuarNoDestino(caminhoPullRequest(rotaObra.idLivro, idPullRequest))}
        registrarAntesDeSair={registrarAntesDeSair}
      />
    );
  } else {
    chaveVista = 'home';
    conteudoVista = <HomePage aoAbrirObra={seguirLink} />;
  }

  return (
    <AuthenticatedShell
      usuarioAtual={contextoObra.usuarioAtual ?? usuarioGlobal}
      papelNaObra={rotaObra ? contextoObra.meuPapel : null}
      aoNavegar={navegarPara}
      antesDeSair={confirmarAntesDeSair}
      breadcrumb={breadcrumb}
      tabs={tabs}
    >
      <AnimatePresence
        mode="wait"
        initial={false}
        onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}
      >
        <motion.div
          key={chaveVista}
          className="book-tab-stage"
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'translateY(10px)', filter: 'blur(2px)' }
          }
          animate={{
            opacity: 1,
            transform: 'translateY(0px)',
            filter: 'blur(0px)',
            transition: { duration: reduceMotion ? 0.01 : 0.24, ease: EASE_OUT },
            transitionEnd: { transform: 'none', filter: 'none' },
          }}
          exit={
            reduceMotion
              ? { opacity: 0, transition: { duration: 0.01 } }
              : {
                  opacity: 0,
                  transform: 'translateY(-6px)',
                  filter: 'blur(2px)',
                  transition: { duration: 0.14, ease: EASE_OUT },
                }
          }
        >
          {conteudoVista}
        </motion.div>
      </AnimatePresence>
    </AuthenticatedShell>
  );
}
