import { useCallback, useState } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { useAuth } from '../auth/AuthProvider';
import type { PapelObra } from '../obras/obras.api';
import { ComparacaoPullRequest } from './ComparacaoPullRequest';
import { DecisaoPullRequest } from './DecisaoPullRequest';
import { formatarDataAbertura, podeDecidirPullRequest, rotulosSituacao } from './apresentacaoPullRequest';
import type { ResultadoDaDecisao } from './decisaoPullRequest.api';
import { consultarDetalhePullRequest } from './pullRequests.api';

export function DetalhePullRequest({ idLivro, idPullRequest, papel }: {
  idLivro: string;
  idPullRequest: string;
  papel: PapelObra;
}) {
  const { api } = useAuth();
  const [decisao, definirDecisao] = useState<ResultadoDaDecisao | null>(null);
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

  const { origem, destino } = estado.dados;
  const proposta = decisao?.proposta ?? estado.dados.proposta;
  return (
    <section>
      <h2>{proposta.titulo}</h2>
      <p>Situação: <strong className="pr-situacao">{rotulosSituacao[proposta.status]}</strong></p>
      <p className="pr-resultado" role="status">
        {decisao && !decisao.registrada && 'A proposta já foi encerrada.'}
        {decisao?.registrada && (proposta.status === 'MERGEADA'
          ? 'Proposta aprovada e integrada à main.' : 'Proposta rejeitada.')}
      </p>
      <dl className="pr-metadados">
        <dt>Solicitante</dt><dd><code>{proposta.idSolicitante}</code></dd>
        <dt>Abertura</dt>
        <dd><time dateTime={proposta.dataAbertura}>{formatarDataAbertura(proposta.dataAbertura)}</time></dd>
        <dt>Branch de origem</dt><dd>{origem.nome}</dd>
        <dt>Branch de destino</dt><dd>{destino.nome}</dd>
        {proposta.idCommitMerge && <>
          <dt>Commit de integração</dt><dd><code>{proposta.idCommitMerge}</code></dd>
        </>}
      </dl>
      {proposta.descricao?.trim() && <p className="obra-descricao">{proposta.descricao}</p>}
      {proposta.justificativaRejeicao?.trim() && (
        <section>
          <h3>Motivo da rejeição</h3>
          <p className="obra-descricao">{proposta.justificativaRejeicao}</p>
        </section>
      )}
      <ComparacaoPullRequest idPullRequest={idPullRequest} />
      {podeDecidirPullRequest(papel, proposta.status) && (
        <DecisaoPullRequest idPullRequest={idPullRequest} aoDecidir={definirDecisao} />
      )}
    </section>
  );
}
