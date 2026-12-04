import { useCallback, useState } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth } from '../auth/AuthProvider';
import type { ContextoObra } from '../books/useBookContext';
import type { PapelObra } from '../obras/obras.api';
import { RevisaoEditorial } from '../sugestoes/RevisaoEditorial';
import { ComparacaoPullRequest } from './ComparacaoPullRequest';
import { formatarDataAbertura, rotulosSituacao } from './apresentacaoPullRequest';
import type { ResultadoDaDecisao } from './decisaoPullRequest.api';
import { consultarDetalhePullRequest } from './pullRequests.api';
import type { PullRequest } from './pullRequests.api';

function classeSituacaoPr(status: PullRequest['status']): string {
  switch (status) {
    case 'MERGEADA':
      return 'badge badge-success';
    case 'REJEITADA':
      return 'badge badge-error';
    case 'ABERTA':
      return 'badge badge-warning';
  }
}

export function DetalhePullRequest({ idLivro, idPullRequest, idUsuario, papel, contexto }: {
  idLivro: string;
  idPullRequest: string;
  idUsuario: string;
  papel: PapelObra;
  contexto: ContextoObra;
}) {
  const { api } = useAuth();
  const [decisao, definirDecisao] = useState<ResultadoDaDecisao | null>(null);
  const carregar = useCallback((signal: AbortSignal) =>
    consultarDetalhePullRequest(api, idLivro, idPullRequest, signal), [api, idLivro, idPullRequest]);
  const { estado, repetir } = useConsulta(carregar, 'Não foi possível carregar o pull request.');

  if (estado.tipo === 'carregando') {
    return <StatePanel tipo="loading" mensagem="Carregando detalhes do Pull Request…" />;
  }

  if (estado.tipo === 'erro') {
    return (
      <StatePanel
        tipo="error"
        titulo="Não foi possível carregar o Pull Request"
        mensagem={estado.mensagem}
        acao={(
          <button type="button" className="btn btn-primary btn-sm" onClick={repetir}>
            Tentar novamente
          </button>
        )}
      />
    );
  }

  if (!estado.dados) {
    return (
      <StatePanel
        tipo="error"
        titulo="Pull Request não encontrado"
        mensagem="Este pull request não pertence a esta obra."
      />
    );
  }

  const { origem, destino } = estado.dados;
  const proposta = decisao?.proposta ?? estado.dados.proposta;
  const nomeSolicitante = contexto.obterNomeUsuario(proposta.idSolicitante);

  return (
    <div className="obra-conteudo">
      <section className="panel">
        <div className="page-header">
          <div>
            <div className="page-header-meta">
              <span className={classeSituacaoPr(proposta.status)}>
                {rotulosSituacao[proposta.status]}
              </span>
              <span className="muted-text">
                <code>{origem.nome}</code> → <code>{destino.nome}</code>
              </span>
            </div>
            <h1 className="page-title" style={{ marginTop: '0.35rem' }}>{proposta.titulo}</h1>
          </div>
        </div>

        {decisao && (
          <div
            className={
              !decisao.registrada
                ? 'alert alert-warning'
                : proposta.status === 'MERGEADA'
                  ? 'alert alert-success'
                  : 'alert alert-info'
            }
            role="status"
          >
            {!decisao.registrada
              ? 'A proposta já foi encerrada.'
              : proposta.status === 'MERGEADA'
                ? 'Proposta aprovada e integrada à branch main.'
                : 'Proposta rejeitada. Os commits do escritor continuam preservados na branch de origem.'}
          </div>
        )}

        <dl className="pr-meta-grid">
          <div className="pr-meta-cell">
            <dt>Solicitante</dt>
            <dd>{nomeSolicitante}</dd>
          </div>
          <div className="pr-meta-cell">
            <dt>Abertura</dt>
            <dd>
              <time dateTime={proposta.dataAbertura}>{formatarDataAbertura(proposta.dataAbertura)}</time>
            </dd>
          </div>
          <div className="pr-meta-cell">
            <dt>Branch de origem</dt>
            <dd><code>{origem.nome}</code></dd>
          </div>
          <div className="pr-meta-cell">
            <dt>Branch de destino</dt>
            <dd><code>{destino.nome}</code></dd>
          </div>
          {proposta.idCommitMerge && (
            <div className="pr-meta-cell">
              <dt>Commit de integração</dt>
              <dd><code>{proposta.idCommitMerge.slice(0, 8)}</code></dd>
            </div>
          )}
        </dl>

        {proposta.descricao?.trim() && (
          <div>
            <h2 className="section-title" style={{ marginBottom: '0.35rem' }}>Descrição</h2>
            <p className="overview-synopsis">{proposta.descricao}</p>
          </div>
        )}

        {proposta.justificativaRejeicao?.trim() && (
          <div className="alert alert-error" role="note">
            <strong>Motivo da rejeição:</strong> {proposta.justificativaRejeicao}
          </div>
        )}
      </section>

      <ComparacaoPullRequest idPullRequest={idPullRequest} />

      <RevisaoEditorial
        idLivro={idLivro}
        idUsuario={idUsuario}
        papel={papel}
        proposta={proposta}
        nomeOrigem={origem.nome}
        nomeDestino={destino.nome}
        contexto={contexto}
        aoDecidir={definirDecisao}
      />
    </div>
  );
}
