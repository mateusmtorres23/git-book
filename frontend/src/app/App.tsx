import { useCallback, useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { useAuth } from '../features/auth/AuthProvider';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { HomePage } from '../pages/HomePage';
import { EditorPage } from '../features/editor/pages/EditorPage';
import { HistoryPage } from '../features/history/pages/HistoryPage';
import { DeadlinesPage } from '../features/deadlines/pages/DeadlinesPage';
import { MergesPlaceholderPage } from '../features/books/pages/MergesPlaceholderPage';
import { CAMINHO_CADASTRO, CAMINHO_LOGIN, interpretarRota } from './routes';

type CadastroConcluido = { email: string; contaCriada: true };

function lerNavegacao() {
  const pathname = window.location.pathname;
  const search = window.location.search;
  const rota = interpretarRota(pathname, search);
  const estado: unknown = window.history.state;
  const cadastro = pathname === CAMINHO_LOGIN && estado && typeof estado === 'object'
    && 'contaCriada' in estado && estado.contaCriada === true
    && 'email' in estado && typeof estado.email === 'string'
    ? { email: estado.email, contaCriada: true as const } : null;

  return { pathname, search, rota, cadastro };
}

export function App() {
  const [{ pathname, rota, cadastro }, definirNavegacao] = useState(lerNavegacao);
  const { verificacao, recuperarSessao } = useAuth();
  const rotaProtegida = rota.tipo !== 'cadastro' && rota.tipo !== 'login';
  const sessaoValida = verificacao.tipo === 'autenticado'
    && Date.parse(verificacao.sessao.expiraEm) > Date.now();

  useEffect(() => {
    function atualizarCaminho() {
      definirNavegacao(lerNavegacao());
    }

    window.addEventListener('popstate', atualizarCaminho);
    return () => window.removeEventListener('popstate', atualizarCaminho);
  }, []);

  useEffect(() => {
    if (!rotaProtegida || window.location.pathname !== pathname) return;

    if (verificacao.tipo === 'semSessao') {
      window.history.replaceState(null, '', CAMINHO_LOGIN);
      definirNavegacao(lerNavegacao());
    } else if (verificacao.tipo === 'verificando' || (verificacao.tipo === 'autenticado' && !sessaoValida)) {
      void recuperarSessao();
    }
  }, [pathname, rotaProtegida, verificacao.tipo, sessaoValida, recuperarSessao]);

  const navegarPara = useCallback((destino: string) => {
    window.history.pushState(null, '', destino);
    definirNavegacao(lerNavegacao());
  }, []);

  function seguirLink(evento: MouseEvent<HTMLAnchorElement>) {
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }

    evento.preventDefault();
    window.history.pushState(null, '', evento.currentTarget.href);
    definirNavegacao(lerNavegacao());
  }

  function abrirLoginAposCadastro(email: string) {
    if (window.location.pathname !== CAMINHO_CADASTRO) return;

    const estado: CadastroConcluido = { email, contaCriada: true };
    window.history.replaceState(estado, '', CAMINHO_LOGIN);
    definirNavegacao(lerNavegacao());
  }

  function abrirInicioAposLogin() {
    if (window.location.pathname !== CAMINHO_LOGIN) return;

    window.history.replaceState(null, '', '/');
    definirNavegacao(lerNavegacao());
  }

  if (rota.tipo === 'cadastro') {
    return <RegisterPage aoCadastrar={abrirLoginAposCadastro} />;
  }

  if (rota.tipo === 'login') {
    return (
      <LoginPage
        key={cadastro?.email}
        emailInicial={cadastro?.email}
        contaCriada={cadastro?.contaCriada}
        aoAbrirCadastro={seguirLink}
        aoAutenticar={abrirInicioAposLogin}
      />
    );
  }

  if (sessaoValida) {
    if (rota.tipo === 'obra') {
      switch (rota.aba) {
        case 'editor':
          return (
            <EditorPage
              key={`editor-${rota.idLivro}`}
              idLivro={rota.idLivro}
              branchInicial={rota.branchParam}
              aoNavegar={navegarPara}
            />
          );
        case 'history':
          return (
            <HistoryPage
              key={`history-${rota.idLivro}`}
              idLivro={rota.idLivro}
              branchInicial={rota.branchParam}
              aoNavegar={navegarPara}
            />
          );
        case 'deadlines':
          return (
            <DeadlinesPage
              key={`deadlines-${rota.idLivro}`}
              idLivro={rota.idLivro}
              aoNavegar={navegarPara}
            />
          );
        case 'merges':
          return (
            <MergesPlaceholderPage
              key={`merges-${rota.idLivro}`}
              idLivro={rota.idLivro}
              branchOrigem={rota.branchParam}
              aoNavegar={navegarPara}
            />
          );
      }
    }

    return <HomePage aoNavegar={navegarPara} />;
  }

  if (verificacao.tipo === 'erro') {
    return (
      <main className="page-container">
        <section className="panel">
          <p className="alert alert-error" role="alert">{verificacao.mensagem}</p>
          <button type="button" className="btn btn-primary" onClick={() => void recuperarSessao()}>
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="page-container">
      <p className="muted-text" role="status">Verificando sessão…</p>
    </main>
  );
}
