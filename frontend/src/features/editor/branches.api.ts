import type { ClienteApi } from '../../shared/api/http';

export type Branch = {
  idBranch: string;
  idLivro: string;
  idAutor: string;
  nome: string;
  main: boolean;
  idCommitAtual: string | null;
  idCommitOrigem: string | null;
  dataCriacao: string;
};

export type ConteudoCapitulo = {
  idVersao: string;
  idCommit: string;
  idCapitulo: string;
  titulo: string | null;
  ordem: number | null;
  conteudo: string | null;
  excluido: boolean;
};

export type VersaoLivro = {
  idLivro: string;
  idCommit: string | null;
  capitulos: ConteudoCapitulo[];
};

export type StatusPullRequest = 'ABERTA' | 'REJEITADA' | 'MERGEADA';

export type PullRequestResumo = {
  idPullRequest: string;
  idSolicitante: string;
  idBranchOrigem: string;
  idBranchDestino: string;
  idCommitOrigem: string;
  idCommitDestinoNaAbertura: string | null;
  idCommitMerge: string | null;
  idAutorDecisao: string | null;
  titulo: string;
  descricao: string | null;
  status: StatusPullRequest;
  dataAbertura: string;
  justificativaRejeicao: string | null;
  dataFechamento: string | null;
};

export type CriarBranchInput = {
  nome: string;
  idCommitOrigem?: string | null;
};

export function listarBranches(api: ClienteApi, idLivro: string, signal?: AbortSignal): Promise<Branch[]> {
  return api.requisitar<Branch[]>(`/api/books/${encodeURIComponent(idLivro)}/branches`, { signal });
}

export function criarBranch(api: ClienteApi, idLivro: string, dados: CriarBranchInput): Promise<Branch> {
  return api.requisitar<Branch>(`/api/books/${encodeURIComponent(idLivro)}/branches`, {
    method: 'POST',
    body: {
      nome: dados.nome,
      idCommitOrigem: dados.idCommitOrigem ?? null,
    },
  });
}

export function consultarConteudoBranch(
  api: ClienteApi,
  idBranch: string,
  signal?: AbortSignal,
): Promise<VersaoLivro> {
  return api.requisitar<VersaoLivro>(`/api/branches/${encodeURIComponent(idBranch)}/content`, { signal });
}

export function listarPullRequestsDaBranch(
  api: ClienteApi,
  idBranch: string,
  status?: StatusPullRequest,
  signal?: AbortSignal,
): Promise<PullRequestResumo[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return api.requisitar<PullRequestResumo[]>(
    `/api/branches/${encodeURIComponent(idBranch)}/pull-requests${query}`,
    { signal },
  );
}
