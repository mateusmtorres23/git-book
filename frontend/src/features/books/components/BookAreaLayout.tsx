import { useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { caminhoObra, rotaEditor, rotaHistorico } from '../../../app/rotas';
import type { AbaObra } from '../../../app/rotas';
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

export function BookAreaLayout({
  idLivro,
  abaAtiva,
  contexto,
  aoNavegar,
  antesDeSair,
  children,
}: Props) {
  const { encerrarSessao } = useAuth();
  const [saindo, definirSaindo] = useState(false);
  const [erroSaida, definirErroSaida] = useState<string | null>(null);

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

  async function solicitarSaida() {
    if (antesDeSair && !antesDeSair()) {
      return;
    }
    definirSaindo(true);
    definirErroSaida(null);
    try {
      const resultado = await encerrarSessao();
      if (resultado.tipo === 'falhaComunicacao') {
        definirErroSaida(resultado.mensagem);
      }
    } finally {
      definirSaindo(false);
    }
  }

  const abas: { id: AbaObra | 'obra' | 'pull-requests'; rotulo: string; href: string }[] = [
    { id: 'obra', rotulo: 'Visão geral', href: caminhoObra(idLivro) },
    { id: 'editor', rotulo: 'Editor', href: rotaEditor(idLivro) },
    { id: 'history', rotulo: 'Histórico', href: rotaHistorico(idLivro) },
    { id: 'deadlines', rotulo: 'Prazos', href: caminhoObra(idLivro, 'prazos') },
    { id: 'pull-requests', rotulo: 'Pull Requests', href: caminhoObra(idLivro, 'pull-requests') },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <a
              href="/"
              className="brand-link"
              onClick={(e) => navegarComConfirmacao(e, '/')}
            >
              Gitbook
            </a>
            <span className="topbar-sep" aria-hidden="true">/</span>
            <span className="topbar-book-title">
              {contexto.livro ? contexto.livro.nomeLivro : 'Obra'}
            </span>
            {contexto.meuPapel && (
              <span className={classePapel(contexto.meuPapel)}>
                {rotuloPapel(contexto.meuPapel)}
              </span>
            )}
          </div>

          <div className="topbar-right">
            {contexto.usuarioAtual && (
              <span className="topbar-user">{contexto.usuarioAtual.nomeUsuario}</span>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void solicitarSaida()}
              disabled={saindo}
            >
              {saindo ? 'Saindo…' : 'Sair'}
            </button>
          </div>
        </div>

        <nav className="book-tabs" aria-label="Áreas da obra">
          <div className="book-tabs-inner">
            {abas.map((aba) => (
              <a
                key={aba.id}
                href={aba.href}
                className={aba.id === abaAtiva ? 'book-tab book-tab-active' : 'book-tab'}
                aria-current={aba.id === abaAtiva ? 'page' : undefined}
                onClick={(e) => navegarComConfirmacao(e, aba.href)}
              >
                {aba.rotulo}
              </a>
            ))}
          </div>
        </nav>
      </header>

      <main className="page-container">
        {erroSaida && (
          <div className="alert alert-error" role="alert">
            {erroSaida}
          </div>
        )}

        {contexto.carregando ? (
          <section className="panel" role="status">
            <p className="muted-text">Carregando dados da obra…</p>
          </section>
        ) : contexto.erro ? (
          <section className="panel">
            <div className="alert alert-error" role="alert">
              {contexto.erro}
            </div>
            <div className="actions-row">
              <button type="button" className="btn btn-primary" onClick={contexto.recarregar}>
                Tentar novamente
              </button>
              <a
                href="/"
                className="btn btn-secondary"
                onClick={(e) => navegarComConfirmacao(e, '/')}
              >
                Voltar às minhas obras
              </a>
            </div>
          </section>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
