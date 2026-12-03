import { useEffect, useRef, useState } from 'react';
import { ErroApi } from '../../api/apiAutenticada';

export function useMutacaoColaborador() {
  const requisicao = useRef<AbortController | null>(null);
  const [emAndamento, definirAndamento] = useState(false);
  const [erro, definirErro] = useState<string | null>(null);
  useEffect(() => () => requisicao.current?.abort(), []);

  async function executar<T>(acao: (signal: AbortSignal) => Promise<T>, aoConcluir: (resultado: T) => void) {
    if (requisicao.current) return;

    const controlador = new AbortController();
    const { signal } = controlador;
    requisicao.current = controlador;
    definirAndamento(true);
    definirErro(null);
    try {
      const resultado = await acao(signal);
      if (!signal.aborted) aoConcluir(resultado);
    } catch (falha) {
      if (!signal.aborted) {
        definirErro(falha instanceof ErroApi ? falha.message : 'Não foi possível atualizar os colaboradores.');
      }
    } finally {
      requisicao.current = null;
      if (!signal.aborted) definirAndamento(false);
    }
  }

  return { executar, emAndamento, erro };
}
