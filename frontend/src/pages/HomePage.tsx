import { useEffect, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { caminhoNovaObra } from '../app/rotas';
import { useAuth } from '../features/auth/AuthProvider';
import { buscarUsuarioAtual } from '../features/books/books.api';
import { CatalogoObras } from '../features/obras/CatalogoObras';
import { useApi } from '../shared/api/useApi';

export function HomePage({ aoAbrirObra }: { aoAbrirObra: MouseEventHandler<HTMLAnchorElement> }) {
  const { encerrarSessao } = useAuth();
  const api = useApi();
  const [saindo, definirSaindo] = useState(false);
  const [erro, definirErro] = useState<string | null>(null);
  const [nomeUsuario, definirNomeUsuario] = useState<string | null>(null);

  useEffect(() => {
    const controle = new AbortController();
    void buscarUsuarioAtual(api, controle.signal).then((usuario) => {
      if (!controle.signal.aborted) definirNomeUsuario(usuario.nomeUsuario);
    }).catch(() => {
      if (!controle.signal.aborted) definirNomeUsuario(null);
    });
    return () => controle.abort();
  }, [api]);

  async function solicitarSaida() {
    definirSaindo(true);
    definirErro(null);
    try {
      const resultado = await encerrarSessao();
      if (resultado.tipo === 'falhaComunicacao') definirErro(resultado.mensagem);
    } finally {
      definirSaindo(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <h1 className="brand-link">Gitbook</h1>
          <div className="topbar-right">
            {nomeUsuario && <span className="topbar-user">{nomeUsuario}</span>}
            <button type="button" className="btn btn-secondary btn-sm" onClick={solicitarSaida} disabled={saindo}>
              {saindo ? 'Saindo…' : 'Sair'}
            </button>
          </div>
        </div>
      </header>
      <main className="catalogo-pagina page-container">
        <div className="obra-acoes">
          <a className="obra-primario" href={caminhoNovaObra} onClick={aoAbrirObra}>Nova obra</a>
        </div>
        {erro && <p role="alert">{erro}</p>}
        <CatalogoObras aoAbrirObra={aoAbrirObra} />
      </main>
    </div>
  );
}
