import { useCallback } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { useAuth } from '../auth/AuthProvider';
import { ComparacaoCapitulos } from './ComparacaoCapitulos';
import { consultarAlteracoesPullRequest } from './pullRequests.api';

export function ComparacaoPullRequest({ idPullRequest }: { idPullRequest: string }) {
  const { api } = useAuth();
  const carregar = useCallback((signal: AbortSignal) =>
    consultarAlteracoesPullRequest(api, idPullRequest, signal), [api, idPullRequest]);
  const { estado, repetir } = useConsulta(carregar, 'Não foi possível carregar as alterações.');

  return (
    <section aria-labelledby="pr-alteracoes">
      <h3 id="pr-alteracoes">Alterações por capítulo</h3>
      {estado.tipo === 'carregando' && <p role="status">Carregando alterações…</p>}
      {estado.tipo === 'erro' && <>
        <p role="alert">{estado.mensagem}</p>
        <button type="button" onClick={repetir}>Tentar novamente</button>
      </>}
      {estado.tipo === 'pronto' && (
        <>
          <dl className="pr-metadados">
            <dt>Versão base</dt>
            <dd><code>{estado.dados.idCommitBase ?? 'Sem commit'}</code></dd>
            <dt>Origem na abertura</dt>
            <dd><code>{estado.dados.idCommitOrigem}</code></dd>
            <dt>Main na abertura</dt>
            <dd><code>{estado.dados.idCommitDestinoNaAbertura ?? 'Sem commit'}</code></dd>
          </dl>
          <ComparacaoCapitulos alteracoes={estado.dados.alteracoes} />
        </>
      )}
    </section>
  );
}
