export type BranchComCommits = {
  idBranch: string;
  idLivro: string;
  idAutor: string;
  nome: string;
  main: boolean;
  idCommitAtual: string | null;
  idCommitOrigem?: string | null;
};

export type PullRequestMinimo = {
  idPullRequest: string;
  idBranchOrigem: string;
  idCommitOrigem?: string;
  titulo: string;
  status: 'ABERTA' | 'REJEITADA' | 'MERGEADA';
};

export type EstadoPrBranch =
  | { tipo: 'main' }
  | { tipo: 'sem-commits' }
  | { tipo: 'pr-aberto'; idPullRequest: string; titulo: string }
  | { tipo: 'integrada' }
  | { tipo: 'pronta-para-pr'; hashCurto: string };

export function avaliarEstadoBranchPr(
  branch: BranchComCommits | null | undefined,
  pullRequests: PullRequestMinimo[],
): EstadoPrBranch {
  if (!branch || branch.main) {
    return { tipo: 'main' };
  }

  if (!branch.idCommitAtual) {
    return { tipo: 'sem-commits' };
  }

  if (branch.idCommitOrigem && branch.idCommitAtual === branch.idCommitOrigem) {
    return { tipo: 'sem-commits' };
  }

  const prsDaBranch = pullRequests.filter((pr) => pr.idBranchOrigem === branch.idBranch);

  const prAberta = prsDaBranch.find((pr) => pr.status === 'ABERTA');
  if (prAberta) {
    return {
      tipo: 'pr-aberto',
      idPullRequest: prAberta.idPullRequest,
      titulo: prAberta.titulo,
    };
  }

  const jaIntegrada = prsDaBranch.some(
    (pr) => pr.status === 'MERGEADA' && pr.idCommitOrigem === branch.idCommitAtual,
  );
  if (jaIntegrada) {
    return { tipo: 'integrada' };
  }

  return {
    tipo: 'pronta-para-pr',
    hashCurto: branch.idCommitAtual.slice(0, 7),
  };
}
