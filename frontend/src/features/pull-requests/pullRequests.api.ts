import type { ApiAutenticada } from '../../api/apiAutenticada';
import type { PapelObra } from '../obras/obras.api';

export type Branch = {
  idBranch: string;
  idLivro: string;
  idAutor: string;
  nome: string;
  main: boolean;
  idCommitAtual: string | null;
  idCommitOrigem?: string | null;
};

export type DadosPullRequest = {
  idBranchOrigem: string;
  idBranchDestino: string;
  titulo: string;
  descricao: string | null;
};

export type PullRequest = DadosPullRequest & {
  idPullRequest: string;
  idSolicitante: string;
  idCommitOrigem?: string;
  status: 'ABERTA' | 'REJEITADA' | 'MERGEADA';
  dataAbertura: string;
  justificativaRejeicao: string | null;
  idCommitMerge: string | null;
};

export type VersaoDeCapitulo = { titulo: string; ordem: number; conteudo: string };
export type AlteracaoCapitulo = {
  idCapitulo: string;
  antes: VersaoDeCapitulo | null;
  depois: VersaoDeCapitulo | null;
};

export type AlteracoesPullRequest = {
  idPullRequest: string;
  idCommitBase: string | null;
  idCommitOrigem: string;
  idCommitDestinoNaAbertura: string | null;
  alteracoes: AlteracaoCapitulo[];
};

export function listarBranchesDaObra(api: ApiAutenticada, idLivro: string, signal: AbortSignal) {
  return api<Branch[]>(`/api/books/${encodeURIComponent(idLivro)}/branches`, { signal });
}

function temCommitProprio(branch: Branch) {
  return branch.idCommitAtual !== null && branch.idCommitAtual !== branch.idCommitOrigem;
}

export function opcoesDeAbertura(
  branches: Branch[], idLivro: string, idUsuario: string, papel: PapelObra, idBranchOrigem?: string | null,
) {
  const daObra = branches.filter((branch) => branch.idLivro === idLivro);
  const destino = daObra.find((branch) => branch.main) ?? null;
  const autorizadas = daObra.filter((branch) => !branch.main
    && (papel === 'GESTOR' || (papel === 'ESCRITOR' && branch.idAutor === idUsuario)));
  const indicada = autorizadas.find((branch) => branch.idBranch === idBranchOrigem);
  return {
    destino,
    origens: autorizadas.filter(temCommitProprio),
    indicadaSemCommitProprio: indicada !== undefined && !temCommitProprio(indicada),
  };
}

export function criarPullRequest(api: ApiAutenticada, dados: DadosPullRequest, signal: AbortSignal) {
  return api<PullRequest>('/api/pull-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
    signal,
  });
}

export function listarPullRequests(api: ApiAutenticada, idLivro: string, signal: AbortSignal) {
  return api<PullRequest[]>(`/api/books/${encodeURIComponent(idLivro)}/pull-requests`, { signal });
}

export function consultarAlteracoesPullRequest(api: ApiAutenticada, idPullRequest: string, signal: AbortSignal) {
  return api<AlteracoesPullRequest>(`/api/pull-requests/${encodeURIComponent(idPullRequest)}/changes`, { signal });
}

export function aprovarPullRequest(api: ApiAutenticada, idPullRequest: string, signal: AbortSignal) {
  return api<PullRequest>(`/api/pull-requests/${encodeURIComponent(idPullRequest)}/approve`, { method: 'PATCH', signal });
}

export function rejeitarPullRequest(api: ApiAutenticada, idPullRequest: string, justificativa: string,
  signal: AbortSignal) {
  return api<PullRequest>(`/api/pull-requests/${encodeURIComponent(idPullRequest)}/reject`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ justificativa }),
    signal,
  });
}

export function consultarPullRequest(api: ApiAutenticada, idPullRequest: string, signal: AbortSignal) {
  return api<PullRequest>(`/api/pull-requests/${encodeURIComponent(idPullRequest)}`, { signal });
}

export async function consultarDetalhePullRequest(
  api: ApiAutenticada, idLivro: string, idPullRequest: string, signal: AbortSignal,
) {
  const [proposta, branches] = await Promise.all([
    consultarPullRequest(api, idPullRequest, signal),
    listarBranchesDaObra(api, idLivro, signal),
  ]);
  const origem = branches.find((branch) => branch.idLivro === idLivro && branch.idBranch === proposta.idBranchOrigem);
  const destino = branches.find((branch) => branch.idLivro === idLivro && branch.idBranch === proposta.idBranchDestino);
  return origem && destino ? { proposta, origem, destino } : null;
}
