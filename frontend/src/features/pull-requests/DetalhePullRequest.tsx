import { useCallback } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { useAuth } from '../auth/AuthProvider';
import { consultarDetalhePullRequest } from './pullRequests.api';
import type { PullRequest } from './pullRequests.api';

const rotulos: Record<PullRequest['status'], string> = {
  ABERTA: 'Aberta', REJEITADA: 'Rejeitada', MERGEADA: 'Integrada',
};

export function DetalhePullRequest({ idLivro, idPullRequest }: { idLivro: string; idPullRequest: string }) {
  const { api } = useAuth();
  const carregar = useCallback((signal: AbortSignal) =>
    consultarDetalhePullRequest(api, idLivro, idPullRequest, signal), [api, idLivro, idPullRequest]);
  const { estado, repetir } = useConsulta(carregar, 'Não foi possível carregar o pull request.');
  if (estado.tipo === 'carregando') return <p role="status">Carregando pull request…</p>;
  if (estado.tipo === 'erro') {
    return <>
      <p role="alert">{estado.mensagem}</p>
      <button type="button" onClick={repetir}>Tentar novamente</button>
    </>;
  }
  if (!estado.dados) return <p role="alert">Este pull request não pertence à obra.</p>;

  const { proposta, origem, destino } = estado.dados;
  return (
    <section>
      <h2>{proposta.titulo}</h2>
      <p>Situação: <strong>{rotulos[proposta.status]}</strong></p>
      <dl>
        <dt>Branch de origem</dt><dd>{origem.nome}</dd>
        <dt>Branch de destino</dt><dd>{destino.nome}</dd>
      </dl>
      {proposta.descricao?.trim() && <p className="obra-descricao">{proposta.descricao}</p>}
    </section>
  );
}
