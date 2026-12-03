import { useCallback } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth } from '../auth/AuthProvider';
import { ComparacaoCapitulos } from './ComparacaoCapitulos';
import { consultarAlteracoesPullRequest } from './pullRequests.api';

export function ComparacaoPullRequest({ idPullRequest }: { idPullRequest: string }) {
  const { api } = useAuth();
  const carregar = useCallback((signal: AbortSignal) =>
    consultarAlteracoesPullRequest(api, idPullRequest, signal), [api, idPullRequest]);
  const { estado, repetir } = useConsulta(carregar, 'Não foi possível carregar as alterações.');

  return (
    <section className="panel" aria-labelledby="pr-alteracoes">
      <div className="card-head">
        <h2 id="pr-alteracoes" className="section-title">Alterações por capítulo</h2>
        {estado.tipo === 'pronto' && (
          <span className="badge badge-info">{estado.dados.alteracoes.length} capítulo(s)</span>
        )}
      </div>

      {estado.tipo === 'carregando' && (
        <StatePanel tipo="loading" compacto mensagem="Carregando comparação de capítulos…" />
      )}

      {estado.tipo === 'erro' && (
        <StatePanel
          tipo="error"
          compacto
          mensagem={estado.mensagem}
          acao={(
            <button type="button" className="btn btn-primary btn-sm" onClick={repetir}>
              Tentar novamente
            </button>
          )}
        />
      )}

      {estado.tipo === 'pronto' && (
        <>
          <dl className="pr-meta-grid">
            <div className="pr-meta-cell">
              <dt>Versão base</dt>
              <dd><code>{estado.dados.idCommitBase ? estado.dados.idCommitBase.slice(0, 8) : 'Sem commit'}</code></dd>
            </div>
            <div className="pr-meta-cell">
              <dt>Origem na abertura</dt>
              <dd><code>{estado.dados.idCommitOrigem.slice(0, 8)}</code></dd>
            </div>
            <div className="pr-meta-cell">
              <dt>Main na abertura</dt>
              <dd><code>{estado.dados.idCommitDestinoNaAbertura ? estado.dados.idCommitDestinoNaAbertura.slice(0, 8) : 'Sem commit'}</code></dd>
            </div>
          </dl>
          <ComparacaoCapitulos alteracoes={estado.dados.alteracoes} />
        </>
      )}
    </section>
  );
}
