import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { useAuth } from '../features/auth/AuthProvider';
import { useApi } from '../shared/api/useApi';
import { extrairMensagemErro } from '../shared/api/http';
import { buscarUsuarioAtual, listarLivros } from '../features/books/books.api';
import type { Livro, Usuario } from '../features/books/books.api';
import { rotaEditor, rotaHistorico, rotaPrazos } from '../app/routes';

type Props = {
  aoNavegar: (caminho: string) => void;
};

export function HomePage({ aoNavegar }: Props) {
  const { encerrarSessao } = useAuth();
  const api = useApi();

  const [saindo, definirSaindo] = useState(false);
  const [erroSaida, definirErroSaida] = useState<string | null>(null);
  const [carregando, definirCarregando] = useState(true);
  const [erroCarga, definirErroCarga] = useState<string | null>(null);
  const [usuario, definirUsuario] = useState<Usuario | null>(null);
  const [livros, definirLivros] = useState<Livro[]>([]);
  const [tentativa, definirTentativa] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    definirCarregando(true);
    definirErroCarga(null);

    Promise.all([
      buscarUsuarioAtual(api, controller.signal),
      listarLivros(api, controller.signal),
    ])
      .then(([perfil, lista]) => {
        if (controller.signal.aborted) return;
        definirUsuario(perfil);
        definirLivros(lista);
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErroCarga(extrairMensagemErro(falha, 'Não foi possível carregar suas obras.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregando(false);
        }
      });

    return () => controller.abort();
  }, [api, tentativa]);

  async function solicitarSaida() {
    definirSaindo(true);
    definirErroSaida(null);
    try {
      const resultado = await encerrarSessao();
      if (resultado.tipo === 'falhaComunicacao') definirErroSaida(resultado.mensagem);
    } finally {
      definirSaindo(false);
    }
  }

  function seguir(evento: MouseEvent<HTMLAnchorElement>, destino: string) {
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }
    evento.preventDefault();
    aoNavegar(destino);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <span className="brand-link">Gitbook</span>
          </div>
          <div className="topbar-right">
            {usuario && <span className="topbar-user">{usuario.nomeUsuario}</span>}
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
      </header>

      <main className="page-container">
        {erroSaida && (
          <div className="alert alert-error" role="alert">
            {erroSaida}
          </div>
        )}

        <header className="page-header">
          <div>
            <h1 className="page-title">Minhas Obras</h1>
            <p className="muted-text">
              Selecione uma obra para acessar o Editor, o Histórico de versões ou os Prazos.
            </p>
          </div>
        </header>

        {carregando ? (
          <section className="panel" role="status">
            <p className="muted-text">Carregando obras…</p>
          </section>
        ) : erroCarga ? (
          <section className="panel">
            <div className="alert alert-error" role="alert">
              {erroCarga}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => definirTentativa((n) => n + 1)}
            >
              Tentar novamente
            </button>
          </section>
        ) : livros.length === 0 ? (
          <section className="panel">
            <p className="muted-text">
              Você ainda não participa de nenhuma obra. Quando uma obra for criada no catálogo, ela aparecerá aqui.
            </p>
          </section>
        ) : (
          <div className="cards-grid">
            {livros.map((livro) => (
              <article key={livro.idLivro} className="card">
                <div className="card-head">
                  <h2 className="card-title">{livro.nomeLivro}</h2>
                  <span className="badge badge-info">v{livro.versao}</span>
                </div>
                {livro.descricao && <p className="card-desc">{livro.descricao}</p>}
                <div className="actions-row">
                  <a
                    href={rotaEditor(livro.idLivro)}
                    className="btn btn-primary btn-sm"
                    onClick={(e) => seguir(e, rotaEditor(livro.idLivro))}
                  >
                    Editor
                  </a>
                  <a
                    href={rotaHistorico(livro.idLivro)}
                    className="btn btn-secondary btn-sm"
                    onClick={(e) => seguir(e, rotaHistorico(livro.idLivro))}
                  >
                    Histórico
                  </a>
                  <a
                    href={rotaPrazos(livro.idLivro)}
                    className="btn btn-secondary btn-sm"
                    onClick={(e) => seguir(e, rotaPrazos(livro.idLivro))}
                  >
                    Prazos
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
