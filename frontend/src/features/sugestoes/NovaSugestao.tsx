import { useCallback } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { StatePanel } from '../../shared/components/StatePanel';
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

  if (estado.tipo === 'carregando') {
    return <StatePanel tipo="loading" compacto mensagem="Carregando texto proposto para revisão…" />;
  }

  if (estado.tipo === 'erro') {
    return (
      <StatePanel
        tipo="error"
        compacto
        mensagem={estado.mensagem}
        acao={(
          <button type="button" className="btn btn-primary btn-sm" onClick={repetir}>
            Recarregar texto proposto
          </button>
        )}
      />
    );
  }

  const capitulos = estado.dados.capitulos.filter((capitulo) => capitulo.conteudo.trim());
  if (!capitulos.length) {
    return (
      <StatePanel
        tipo="empty"
        compacto
        mensagem="A proposta não tem capítulos com texto para sugerir alterações."
      />
    );
  }

  return <FormularioSugestao capitulos={capitulos} enviando={enviando} aoCriar={aoCriar} />;
}
