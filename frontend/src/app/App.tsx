import { useCallback, useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { useAuth } from '../features/auth/AuthProvider';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { DeadlinesPage } from '../features/deadlines/pages/DeadlinesPage';
import { EditorPage } from '../features/editor/pages/EditorPage';
import { HistoryPage } from '../features/history/pages/HistoryPage';
import { AreaObraPage } from '../features/obras/AreaObraPage';
import { NovaObraPage } from '../features/obras/NovaObraPage';
import { HomePage } from '../pages/HomePage';
import { caminhoNovaObra, caminhoObra, caminhoPullRequest, destinoDepoisDoLogin, lerRotaObra } from './rotas';

const caminhoCadastro = '/cadastro';
const caminhoLogin = '/login';

type CadastroConcluido = { email: string; contaCriada: true; retorno: string };

function lerNavegacao() {
  const { pathname: caminho, search: busca } = window.location;
  const estado: unknown = window.history.state;
  const retorno = destinoDepoisDoLogin(
    estado && typeof estado === 'object' && 'retorno' in estado ? estado.retorno : null,
  );
  const cadastro = caminho === caminhoLogin && estado && typeof estado === 'object'
    && 'contaCriada' in estado && estado.contaCriada === true
    && 'email' in estado && typeof estado.email === 'string'
    ? { email: estado.email, contaCriada: true } : null;

  return { caminho, busca, cadastro, retorno };
}

export function App() {
  const [{ caminho, busca, cadastro, retorno }, definirNavegacao] = useState(lerNavegacao);
  const { verificacao, recuperarSessao } = useAuth();
  const rotaProtegida = caminho !== caminhoCadastro && caminho !== caminhoLogin;

  useEffect(() => {
    function atualizarCaminho() {
      definirNavegacao(lerNavegacao());
    }

    window.addEventListener('popstate', atualizarCaminho);
    return () => window.removeEventListener('popstate', atualizarCaminho);
  }, []);

  useEffect(() => {
    if (!rotaProtegida || window.location.pathname !== caminho) return;

    if (verificacao.tipo === 'semSessao') {
      const { pathname, search, hash } = window.location;
      const retorno = destinoDepoisDoLogin(pathname + search + hash);
      window.history.replaceState({ retorno }, '', caminhoLogin);
      definirNavegacao(lerNavegacao());
    } else if (verificacao.tipo === 'verificando') {
      void recuperarSessao();
    }
  }, [caminho, rotaProtegida, verificacao.tipo, recuperarSessao]);

  const navegarPara = useCallback((destino: string) => {
    window.history.pushState(null, '', destino);
    definirNavegacao(lerNavegacao());
  }, []);

  function seguirLink(evento: MouseEvent<HTMLAnchorElement>) {
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }

    const destino = new URL(evento.currentTarget.href);
    if (destino.origin !== window.location.origin) return;

    evento.preventDefault();
    const estado = destino.pathname === caminhoCadastro ? { retorno } : null;
    window.history.pushState(estado, '', destino);
    definirNavegacao(lerNavegacao());
  }

  function abrirLoginAposCadastro(email: string) {
    if (window.location.pathname !== caminhoCadastro) return;

    const estado: CadastroConcluido = { email, contaCriada: true, retorno };
    window.history.replaceState(estado, '', caminhoLogin);
    definirNavegacao(lerNavegacao());
  }

  function abrirInicioAposLogin() {
    if (window.location.pathname !== caminhoLogin) return;

    window.history.replaceState(null, '', retorno);
    definirNavegacao(lerNavegacao());
  }

  function continuarNoDestino(destino: string) {
    if (window.location.pathname !== caminho || window.location.search !== busca) return;

    window.history.replaceState(null, '', destino);
    definirNavegacao(lerNavegacao());
  }

  if (caminho === caminhoCadastro) {
    return <RegisterPage aoCadastrar={abrirLoginAposCadastro} />;
  }

  if (caminho === caminhoLogin) {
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

  if (verificacao.tipo === 'autenticado') {
    if (caminho.replace(/\/$/, '') === caminhoNovaObra) {
      return <NovaObraPage seguirLink={seguirLink} aoCriar={(idLivro) => continuarNoDestino(caminhoObra(idLivro))} />;
    }
    const rota = lerRotaObra(caminho, busca);
    if (rota) {
      const { idLivro, secao } = rota;
      const branch = new URLSearchParams(busca).get('branch')?.toLowerCase() ?? null;
      switch (secao) {
        case 'editor':
          return <EditorPage key={`${idLivro}/${branch ?? ''}`} idLivro={idLivro}
            branchInicial={branch} aoNavegar={navegarPara} />;
        case 'historico':
          return <HistoryPage key={`${idLivro}/${branch ?? ''}`} idLivro={idLivro}
            branchInicial={branch} aoNavegar={navegarPara} />;
        case 'prazos':
          return <DeadlinesPage key={idLivro} idLivro={idLivro} aoNavegar={navegarPara} />;
      }
      return <AreaObraPage key={rota.idLivro} rota={rota} seguirLink={seguirLink}
        aoAbrirPullRequest={(idPullRequest) => continuarNoDestino(caminhoPullRequest(rota.idLivro, idPullRequest))} />;
    }
    return <HomePage aoAbrirObra={seguirLink} />;
  }

  if (verificacao.tipo === 'erro') {
    return (
      <main>
        <p role="alert">{verificacao.mensagem}</p>
        <button type="button" onClick={() => void recuperarSessao()}>Tentar novamente</button>
      </main>
    );
  }

  return <main><p role="status">Verificando sessão…</p></main>;
}
