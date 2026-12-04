import { useCallback } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { StatePanel } from '../../shared/components/StatePanel';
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

  if (estado.tipo === 'carregando') {
    return <StatePanel tipo="loading" mensagem="Carregando branches disponíveis…" />;
  }

  if (estado.tipo === 'erro') {
    return (
      <StatePanel
        tipo="error"
        titulo="Não foi possível carregar as branches"
        mensagem={estado.mensagem}
        acao={(
          <button type="button" className="btn btn-primary btn-sm" onClick={repetir}>
            Tentar novamente
          </button>
        )}
      />
    );
  }

  const { origens, destino, indicadaSemCommitProprio } =
    opcoesDeAbertura(estado.dados, idLivro, idUsuario, papel, idBranchOrigem);
  if (!destino) {
    return (
      <div className="alert alert-error" role="alert">
        A obra não tem uma branch <code>main</code> disponível.
      </div>
    );
  }

  const aviso = indicadaSemCommitProprio
    ? 'Salve um commit com alterações nesta branch antes de abrir o pull request.'
    : null;

  if (!origens.length) {
    return (
      <StatePanel
        tipo="empty"
        titulo="Nenhuma branch pronta para Pull Request"
        mensagem={aviso ?? 'Salve um commit com alterações em uma branch de trabalho autorizada antes de abrir um pull request.'}
      />
    );
  }

  return (
    <section className="panel narrow-form-panel">
      {aviso && <div className="alert alert-warning" role="status">{aviso}</div>}
      <FormularioPullRequest
        origens={origens}
        destino={destino}
        idBranchOrigem={indicadaSemCommitProprio ? null : idBranchOrigem}
        aoAbrir={aoAbrir}
      />
    </section>
  );
}
