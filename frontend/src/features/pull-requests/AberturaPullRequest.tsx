import { useCallback } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { useAuth } from '../auth/AuthProvider';
import type { PapelObra } from '../obras/obras.api';
import { FormularioPullRequest } from './FormularioPullRequest';
import { listarBranchesDaObra, opcoesDeAbertura } from './pullRequests.api';

export function AberturaPullRequest({ idLivro, idUsuario, papel, idBranchOrigem, aoAbrir }: {
  idLivro: string;
  idUsuario: string;
  papel: PapelObra;
  idBranchOrigem: string | null;
  aoAbrir: (idPullRequest: string) => void;
}) {
  const { api } = useAuth();
  const carregar = useCallback((signal: AbortSignal) =>
    listarBranchesDaObra(api, idLivro, signal), [api, idLivro]);
  const { estado, repetir } = useConsulta(carregar, 'Não foi possível carregar as branches.');
  if (estado.tipo === 'carregando') return <p role="status">Carregando branches…</p>;
  if (estado.tipo === 'erro') {
    return <>
      <p role="alert">{estado.mensagem}</p>
      <button type="button" onClick={repetir}>Tentar novamente</button>
    </>;
  }

  const { origens, destino, indicadaSemCommitProprio } =
    opcoesDeAbertura(estado.dados, idLivro, idUsuario, papel, idBranchOrigem);
  if (!destino) return <p role="alert">A obra não tem uma branch main disponível.</p>;
  const aviso = indicadaSemCommitProprio
    ? 'Salve um commit com alterações nesta branch antes de abrir o pull request.' : null;
  if (!origens.length) {
    return <p role="status">{aviso ?? 'Salve um commit com alterações em uma branch de trabalho para abrir um pull request.'}</p>;
  }

  return <>
    {aviso && <p role="status">{aviso}</p>}
    <FormularioPullRequest origens={origens} destino={destino}
      idBranchOrigem={indicadaSemCommitProprio ? null : idBranchOrigem} aoAbrir={aoAbrir} />
  </>;
}
