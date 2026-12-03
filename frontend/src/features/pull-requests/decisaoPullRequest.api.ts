import { ErroApi } from '../../api/apiAutenticada';
import type { ApiAutenticada } from '../../api/apiAutenticada';
import { aprovarPullRequest, consultarPullRequest, rejeitarPullRequest } from './pullRequests.api';
import type { PullRequest } from './pullRequests.api';

export type PedidoDeDecisao = { tipo: 'aprovar' } | { tipo: 'rejeitar'; justificativa: string };
export type ResultadoDaDecisao = { proposta: PullRequest; registrada: boolean };

export async function executarDecisao(api: ApiAutenticada, idPullRequest: string,
  pedido: PedidoDeDecisao, signal: AbortSignal): Promise<ResultadoDaDecisao> {
  try {
    const proposta = pedido.tipo === 'aprovar'
      ? await aprovarPullRequest(api, idPullRequest, signal)
      : await rejeitarPullRequest(api, idPullRequest, pedido.justificativa, signal);
    return { proposta, registrada: true };
  } catch (falha) {
    if (!(falha instanceof ErroApi) || falha.status !== 409 || signal.aborted) throw falha;

    const proposta = await consultarPullRequest(api, idPullRequest, signal).catch(() => null);
    if (proposta && proposta.status !== 'ABERTA') return { proposta, registrada: false };
    throw falha;
  }
}
