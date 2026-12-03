import { useEffect, useState } from 'react';
import { ErroApi } from './apiAutenticada';

type Consulta<T> =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; dados: T }
  | { tipo: 'erro'; mensagem: string };

export function useConsulta<T>(carregar: (signal: AbortSignal) => Promise<T>, mensagemPadrao: string) {
  const [tentativa, definirTentativa] = useState(0);
  const [resultado, definirResultado] = useState<{
    carregar: typeof carregar;
    tentativa: number;
    estado: Consulta<T>;
  }>();

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;
    function concluir(estado: Consulta<T>) {
      if (!signal.aborted) definirResultado({ carregar, tentativa, estado });
    }
    void carregar(signal).then(
      (dados) => concluir({ tipo: 'pronto', dados }),
      (erro: unknown) => concluir({ tipo: 'erro', mensagem: erro instanceof ErroApi ? erro.message : mensagemPadrao }),
    );
    return () => controlador.abort();
  }, [carregar, mensagemPadrao, tentativa]);

  const estado: Consulta<T> = resultado?.carregar === carregar && resultado.tentativa === tentativa
    ? resultado.estado : { tipo: 'carregando' };

  function atualizarDados(atualizar: (dados: T) => T) {
    definirResultado((atual) => {
      if (atual?.carregar !== carregar || atual.tentativa !== tentativa || atual.estado.tipo !== 'pronto') return atual;
      return { ...atual, estado: { tipo: 'pronto', dados: atualizar(atual.estado.dados) } };
    });
  }

  return { estado, atualizarDados, repetir: () => definirTentativa((atual) => atual + 1) };
}
