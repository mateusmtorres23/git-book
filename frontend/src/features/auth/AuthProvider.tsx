import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { criarApiAutenticada } from '../../api/apiAutenticada';
import type { ApiAutenticada } from '../../api/apiAutenticada';
import { renovarSessao, sair } from './auth.api';
import type { ResultadoLogout, SessaoAutenticada } from './auth.api';
import { lerIdUsuario } from './usuarioSessao';

type VerificacaoSessao =
  | { tipo: 'verificando' }
  | { tipo: 'autenticado'; sessao: SessaoAutenticada }
  | { tipo: 'semSessao' }
  | { tipo: 'erro'; mensagem: string };

type EstadoAuth = {
  sessao: SessaoAutenticada | null;
  verificacao: VerificacaoSessao;
  iniciarSessao: (sessao: SessaoAutenticada) => void;
  recuperarSessao: () => Promise<void>;
  obterTokenValido: (tokenRecusado?: string) => Promise<string | null>;
  encerrarSessao: () => Promise<ResultadoLogout>;
  api: ApiAutenticada;
};

const AuthContext = createContext<EstadoAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [verificacao, definirVerificacao] = useState<VerificacaoSessao>({ tipo: 'verificando' });
  const sessaoAtual = useRef<SessaoAutenticada | null>(null);
  const versaoSessao = useRef(0);
  const renovacaoEmAndamento = useRef<Promise<SessaoAutenticada | null> | null>(null);
  const logoutEmAndamento = useRef<Promise<ResultadoLogout> | null>(null);

  const iniciarSessao = useCallback((sessao: SessaoAutenticada) => {
    versaoSessao.current += 1;
    sessaoAtual.current = sessao;
    definirVerificacao({ tipo: 'autenticado', sessao });
  }, []);

  const recuperar = useCallback((emSegundoPlano: boolean, tokenRecusado?: string): Promise<SessaoAutenticada | null> => {
    const sessao = sessaoAtual.current;
    if (logoutEmAndamento.current || (emSegundoPlano && !sessao)) return Promise.resolve(null);

    if (sessao && tokenRecusado && tokenRecusado !== sessao.token) {
      const idUsuario = lerIdUsuario(tokenRecusado);
      if (!idUsuario || idUsuario !== lerIdUsuario(sessao.token)) return Promise.resolve(null);
    }

    if (sessao && sessao.token !== tokenRecusado && Date.parse(sessao.expiraEm) > Date.now()) {
      return Promise.resolve(sessao);
    }

    if (renovacaoEmAndamento.current) {
      return renovacaoEmAndamento.current;
    }

    const versao = versaoSessao.current;
    if (!emSegundoPlano) definirVerificacao({ tipo: 'verificando' });

    const renovacao = renovarSessao().then((resultado) => {
      if (versao !== versaoSessao.current || logoutEmAndamento.current) return null;

      if (resultado.tipo === 'autenticado') {
        const idUsuario = sessao && lerIdUsuario(sessao.token);
        if (!emSegundoPlano || (idUsuario && idUsuario === lerIdUsuario(resultado.sessao.token))) {
          iniciarSessao(resultado.sessao);
          return resultado.sessao;
        }
      }

      if (resultado.tipo === 'falhaComunicacao') {
        if (!emSegundoPlano) definirVerificacao({ tipo: 'erro', mensagem: resultado.mensagem });
      } else {
        sessaoAtual.current = null;
        definirVerificacao({ tipo: 'semSessao' });
      }

      return null;
    }).finally(() => {
      renovacaoEmAndamento.current = null;
    });

    renovacaoEmAndamento.current = renovacao;
    return renovacao;
  }, [iniciarSessao]);

  const recuperarSessao = useCallback(async () => {
    await recuperar(false);
  }, [recuperar]);
  const obterTokenValido = useCallback(async (tokenRecusado?: string) => (
    (await recuperar(true, tokenRecusado))?.token ?? null
  ), [recuperar]);
  const api = useMemo(
    () => criarApiAutenticada(obterTokenValido),
    [obterTokenValido],
  );

  const encerrarSessao = useCallback((): Promise<ResultadoLogout> => {
    if (logoutEmAndamento.current) return logoutEmAndamento.current;

    const logout = (async () => {
      await renovacaoEmAndamento.current;
      const versao = versaoSessao.current;
      const resultado = await sair();

      if (resultado.tipo === 'encerrado' && versao === versaoSessao.current) {
        versaoSessao.current += 1;
        sessaoAtual.current = null;
        definirVerificacao({ tipo: 'semSessao' });
      }

      return resultado;
    })().finally(() => {
      logoutEmAndamento.current = null;
    });

    logoutEmAndamento.current = logout;
    return logout;
  }, []);

  const sessao = verificacao.tipo === 'autenticado' ? verificacao.sessao : null;

  return (
    <AuthContext.Provider value={{ sessao, verificacao, iniciarSessao, recuperarSessao,
      obterTokenValido, encerrarSessao, api }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): EstadoAuth {
  const auth = useContext(AuthContext);
  if (auth === null) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return auth;
}
