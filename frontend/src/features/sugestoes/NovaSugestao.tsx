import { useCallback } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { useAuth } from '../auth/AuthProvider';
import { FormularioSugestao } from './FormularioSugestao';
import { lerVersaoProposta } from './sugestoes.api';
import type { DadosSugestao } from './sugestoes.api';

export function NovaSugestao({ idPullRequest, enviando, aoCriar }: {
  idPullRequest: string;
  enviando: boolean;
  aoCriar: (dados: DadosSugestao, limpar: () => void) => void;
}) {
  const { api } = useAuth();
  const carregar = useCallback((signal: AbortSignal) =>
    lerVersaoProposta(api, idPullRequest, signal), [api, idPullRequest]);
  const { estado, repetir } = useConsulta(carregar, 'Não foi possível carregar o texto proposto.');
  if (estado.tipo === 'carregando') return <p role="status">Carregando texto proposto…</p>;
  if (estado.tipo === 'erro') {
    return <>
      <p role="alert">{estado.mensagem}</p>
      <button type="button" onClick={repetir}>Recarregar texto proposto</button>
    </>;
  }

  const capitulos = estado.dados.capitulos.filter((capitulo) => capitulo.conteudo.trim());
  if (!capitulos.length) return <p role="status">A proposta não tem capítulos com texto para sugerir alterações.</p>;
  return <FormularioSugestao capitulos={capitulos} enviando={enviando} aoCriar={aoCriar} />;
}
