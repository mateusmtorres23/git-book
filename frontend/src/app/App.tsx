import { useCallback, useEffect, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { useAuth } from '../features/auth/AuthProvider';
import { AuthLayout } from '../features/auth/components/AuthLayout';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { LandingPage } from '../features/landing/LandingPage';
import { PageTransition } from '../shared/components/PageTransition';
import { StatePanel } from '../shared/components/StatePanel';
import { AuthenticatedArea } from './AuthenticatedArea';
import { destinoDepoisDoLogin } from './rotas';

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
  const rotaInicial = caminho === '/';
  const rotaPublica = caminho === caminhoCadastro || caminho === caminhoLogin;
  const rotaProtegida = !rotaPublica && !rotaInicial;

  useEffect(() => {
    function atualizarCaminho() {
      definirNavegacao(lerNavegacao());
    }

    window.addEventListener('popstate', atualizarCaminho);
    return () => window.removeEventListener('popstate', atualizarCaminho);
  }, []);

  useEffect(() => {
    if (rotaPublica || window.location.pathname !== caminho) return;

    if (verificacao.tipo === 'verificando') {
      void recuperarSessao();
    } else if (verificacao.tipo === 'semSessao' && rotaProtegida) {
      const { pathname, search, hash } = window.location;
      const retorno = destinoDepoisDoLogin(pathname + search + hash);
      window.history.replaceState({ retorno }, '', caminhoLogin);
      definirNavegacao(lerNavegacao());
    }
  }, [caminho, rotaPublica, rotaProtegida, verificacao.tipo, recuperarSessao]);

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
    const estado = destino.pathname === caminhoCadastro || destino.pathname === caminhoLogin
      ? { retorno }
      : null;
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

  let chavePagina: string;
  let conteudoPagina: ReactNode;

  if (caminho === caminhoCadastro || caminho === caminhoLogin) {
    const modo = caminho === caminhoCadastro ? 'cadastro' : 'login';
    chavePagina = 'auth';
    conteudoPagina = (
      <AuthLayout
        modo={modo}
        titulo={modo === 'cadastro' ? 'Criar conta' : 'Entrar'}
        subtitulo={
          modo === 'cadastro'
            ? 'Preencha seus dados para começar a escrever e revisar obras.'
            : 'Acesse suas obras, branches e revisões em andamento.'
        }
        aoNavegar={seguirLink}
      >
        {modo === 'cadastro' ? (
          <RegisterPage aoCadastrar={abrirLoginAposCadastro} aoAbrirLogin={seguirLink} />
        ) : (
          <LoginPage
            key={cadastro?.email}
            emailInicial={cadastro?.email}
            contaCriada={cadastro?.contaCriada}
            aoAbrirCadastro={seguirLink}
            aoAutenticar={abrirInicioAposLogin}
          />
        )}
      </AuthLayout>
    );
  } else if (verificacao.tipo === 'autenticado') {
    chavePagina = 'app';
    conteudoPagina = (
      <AuthenticatedArea
        caminho={caminho}
        busca={busca}
        navegarPara={navegarPara}
        seguirLink={seguirLink}
        continuarNoDestino={continuarNoDestino}
      />
    );
  } else if (rotaInicial) {
    chavePagina = 'landing';
    conteudoPagina = <LandingPage aoNavegar={seguirLink} />;
  } else if (verificacao.tipo === 'erro') {
    chavePagina = 'sessao-erro';
    conteudoPagina = (
      <main className="session-gate-shell">
        <StatePanel
          tipo="error"
          titulo="Falha ao verificar sua sessão"
          mensagem={verificacao.mensagem}
          acao={(
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void recuperarSessao()}
            >
              Tentar novamente
            </button>
          )}
        />
      </main>
    );
  } else {
    chavePagina = 'sessao-verificando';
    conteudoPagina = (
      <main className="session-gate-shell">
        <StatePanel tipo="loading" mensagem="Verificando sessão…" />
      </main>
    );
  }

  return (
    <MotionConfig key={verificacao.tipo === 'autenticado' ? verificacao.idCache : 'publico'} reducedMotion="user">
      <AnimatePresence
        mode="wait"
        initial={false}
        onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}
      >
        <PageTransition key={chavePagina}>{conteudoPagina}</PageTransition>
      </AnimatePresence>
    </MotionConfig>
  );
}
