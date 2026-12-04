import { useEffect, useState } from 'react';
import { useAuth } from '../features/auth/AuthProvider';
import { ErroApi } from './apiAutenticada';

type Consulta<T> =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; dados: T }
  | { tipo: 'erro'; mensagem: string };

export function useConsulta<T>(
  carregar: (signal: AbortSignal) => Promise<T>,
  mensagemPadrao: string,
  chaveCache?: string,
) {
  const { cacheAbas } = useAuth();
  const [tentativa, definirTentativa] = useState(0);
  const [resultado, definirResultado] = useState<{
    carregar: typeof carregar;
    tentativa: number;
    estado: Consulta<T>;
  }>(() => {
    if (chaveCache) {
      const emCache = cacheAbas?.lerCacheAba<T>(chaveCache);
      if (emCache !== undefined) {
        return { carregar, tentativa: 0, estado: { tipo: 'pronto', dados: emCache } };
      }
    }
    return { carregar, tentativa: -1, estado: { tipo: 'carregando' } };
  });

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;
    function concluir(estado: Consulta<T>) {
      if (!signal.aborted) definirResultado({ carregar, tentativa, estado });
    }
    void carregar(signal).then(
      (dados) => {
        if (signal.aborted) return;
        if (chaveCache && !cacheAbas?.salvarCacheAba(chaveCache, dados)) return;
        concluir({ tipo: 'pronto', dados });
      },
      (erro: unknown) => concluir({ tipo: 'erro', mensagem: erro instanceof ErroApi ? erro.message : mensagemPadrao }),
    );
    return () => controlador.abort();
  }, [carregar, mensagemPadrao, tentativa, chaveCache, cacheAbas]);

  const dadosCache = chaveCache ? cacheAbas?.lerCacheAba<T>(chaveCache) : undefined;
  const resultadoAtual = resultado.carregar === carregar && resultado.tentativa === tentativa
    ? resultado.estado
    : undefined;

  const estado: Consulta<T> = resultadoAtual
    ?? (dadosCache !== undefined ? { tipo: 'pronto', dados: dadosCache } : { tipo: 'carregando' });

  function atualizarDados(atualizar: (dados: T) => T) {
    definirResultado((atual) => {
      const base = atual.estado.tipo === 'pronto'
        ? atual.estado.dados
        : chaveCache
          ? cacheAbas?.lerCacheAba<T>(chaveCache)
          : undefined;
      if (base === undefined) return atual;
      const proximo = atualizar(base);
      if (chaveCache && !cacheAbas?.salvarCacheAba(chaveCache, proximo)) return atual;
      return { carregar, tentativa, estado: { tipo: 'pronto', dados: proximo } };
    });
  }

  return { estado, atualizarDados, repetir: () => definirTentativa((atual) => atual + 1) };
}
