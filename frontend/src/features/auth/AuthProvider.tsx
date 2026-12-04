import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { criarApiAutenticada, ErroApi } from '../../api/apiAutenticada';
import type { ApiAutenticada } from '../../api/apiAutenticada';
import { criarCacheAbas } from '../../shared/cache/tabDataCache';
import type { CacheAbas } from '../../shared/cache/tabDataCache';
import { renovarSessao, sair } from './auth.api';
import type { ResultadoLogout, SessaoAutenticada } from './auth.api';
import { lerIdUsuario } from './usuarioSessao';

type VerificacaoSessao =
  | { tipo: 'verificando' }
  | { tipo: 'autenticado'; sessao: SessaoAutenticada; idCache: number }
  | { tipo: 'semSessao' }
  | { tipo: 'erro'; mensagem: string };

type EstadoAuth = {
  sessao: SessaoAutenticada | null;
  verificacao: VerificacaoSessao;
  iniciarSessao: (sessao: SessaoAutenticada) => void;
  recuperarSessao: () => Promise<void>;
  obterTokenValido: (tokenRecusado?: string) => Promise<string | null>;
  invalidarToken: (tokenRecusado: string) => void;
  encerrarSessao: () => Promise<ResultadoLogout>;
  api: ApiAutenticada;
  cacheAbas: CacheAbas | null;
};

const AuthContext = createContext<EstadoAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [verificacao, definirVerificacao] = useState<VerificacaoSessao>({ tipo: 'verificando' });
  const sessaoAtual = useRef<SessaoAutenticada | null>(null);
  const tokenAtualRecusado = useRef(false);
  const versaoSessao = useRef(0);
  const cacheSessao = useRef<{ id: number; cache: CacheAbas } | null>(null);
  const renovacaoEmAndamento = useRef<{
    versao: number;
    promessa: Promise<SessaoAutenticada | null>;
  } | null>(null);
  const logoutEmAndamento = useRef<Promise<ResultadoLogout> | null>(null);

  const descartarCache = useCallback(() => {
    cacheSessao.current?.cache.descartar();
    cacheSessao.current = null;
  }, []);

  const aplicarSessao = useCallback((sessao: SessaoAutenticada, manterCache: boolean) => {
    versaoSessao.current += 1;
    if (!manterCache) descartarCache();
    cacheSessao.current ??= { id: versaoSessao.current, cache: criarCacheAbas() };
    sessaoAtual.current = sessao;
    tokenAtualRecusado.current = false;
    definirVerificacao({ tipo: 'autenticado', sessao, idCache: cacheSessao.current.id });
  }, [descartarCache]);

  const iniciarSessao = useCallback((sessao: SessaoAutenticada) => {
    aplicarSessao(sessao, false);
  }, [aplicarSessao]);

  const invalidarToken = useCallback((tokenRecusado: string) => {
    if (logoutEmAndamento.current || sessaoAtual.current?.token !== tokenRecusado) return;

    versaoSessao.current += 1;
    sessaoAtual.current = null;
    descartarCache();
    definirVerificacao({ tipo: 'semSessao' });
  }, [descartarCache]);

  const recuperar = useCallback((emSegundoPlano: boolean, tokenRecusado?: string): Promise<SessaoAutenticada | null> => {
    const sessao = sessaoAtual.current;
    if (logoutEmAndamento.current || (emSegundoPlano && !sessao)) return Promise.resolve(null);

    if (sessao && tokenRecusado && tokenRecusado !== sessao.token) {
      const idUsuario = lerIdUsuario(tokenRecusado);
      if (!idUsuario || idUsuario !== lerIdUsuario(sessao.token)) return Promise.resolve(null);
    }
    if (sessao && tokenRecusado === sessao.token) tokenAtualRecusado.current = true;

    const versao = versaoSessao.current;
    const emAndamento = renovacaoEmAndamento.current;
    if (emAndamento?.versao === versao) return emAndamento.promessa;

    if (sessao && !tokenAtualRecusado.current && Date.parse(sessao.expiraEm) > Date.now()) {
      return Promise.resolve(sessao);
    }

    if (!emSegundoPlano) definirVerificacao({ tipo: 'verificando' });

    const renovacao = renovarSessao().then((resultado) => {
      if (versao !== versaoSessao.current || logoutEmAndamento.current) return null;

      if (resultado.tipo === 'autenticado') {
        const idUsuario = sessao && lerIdUsuario(sessao.token);
        if (!emSegundoPlano || (idUsuario && idUsuario === lerIdUsuario(resultado.sessao.token))) {
          aplicarSessao(resultado.sessao, Boolean(idUsuario && idUsuario === lerIdUsuario(resultado.sessao.token)));
          return resultado.sessao;
        }
      }

      if (resultado.tipo === 'falhaComunicacao' && emSegundoPlano) {
        throw new ErroApi(0, resultado.mensagem);
      }

      sessaoAtual.current = null;
      descartarCache();
      definirVerificacao(resultado.tipo === 'falhaComunicacao'
        ? { tipo: 'erro', mensagem: resultado.mensagem }
        : { tipo: 'semSessao' });

      return null;
    }).finally(() => {
      if (renovacaoEmAndamento.current?.promessa === renovacao) renovacaoEmAndamento.current = null;
    });

    renovacaoEmAndamento.current = { versao, promessa: renovacao };
    return renovacao;
  }, [aplicarSessao, descartarCache]);

  const recuperarSessao = useCallback(async () => {
    await recuperar(false);
  }, [recuperar]);
  const obterTokenValido = useCallback(async (tokenRecusado?: string) => (
    (await recuperar(true, tokenRecusado))?.token ?? null
  ), [recuperar]);
  const api = useMemo(
    () => criarApiAutenticada(obterTokenValido, invalidarToken),
    [obterTokenValido, invalidarToken],
  );

  const encerrarSessao = useCallback((): Promise<ResultadoLogout> => {
    if (logoutEmAndamento.current) return logoutEmAndamento.current;

    const logout = (async () => {
      await renovacaoEmAndamento.current?.promessa.catch(() => null);
      const versao = versaoSessao.current;
      const resultado = await sair();

      if (resultado.tipo === 'encerrado' && versao === versaoSessao.current) {
        versaoSessao.current += 1;
        sessaoAtual.current = null;
        descartarCache();
        definirVerificacao({ tipo: 'semSessao' });
      }

      return resultado;
    })().finally(() => {
      logoutEmAndamento.current = null;
    });

    logoutEmAndamento.current = logout;
    return logout;
  }, [descartarCache]);

  const sessao = verificacao.tipo === 'autenticado' ? verificacao.sessao : null;
  const cacheAbas = verificacao.tipo === 'autenticado' && cacheSessao.current?.id === verificacao.idCache
    ? cacheSessao.current.cache
    : null;

  return (
    <AuthContext.Provider value={{ sessao, verificacao, iniciarSessao, recuperarSessao,
      obterTokenValido, invalidarToken, encerrarSessao, api, cacheAbas }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useCacheAbas(): CacheAbas {
  const { cacheAbas } = useAuth();
  if (cacheAbas === null) throw new Error('O cache exige uma sessão autenticada.');
  return cacheAbas;
}

export function useAuth(): EstadoAuth {
  const auth = useContext(AuthContext);
  if (auth === null) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return auth;
}
