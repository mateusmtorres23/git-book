import type { ClienteApi } from '../../shared/api/http';
import type { ConteudoCapitulo, VersaoLivro } from './branches.api';

export type AlteracaoCapituloInput = {
  idCapitulo: string | null;
  titulo: string | null;
  ordem: number | null;
  conteudo: string | null;
  excluido: boolean;
};

export type CriarCommitInput = {
  mensagem: string;
  idCommitBase: string | null;
  alteracoes: AlteracaoCapituloInput[];
};

export type CommitResumo = {
  idCommit: string;
  idLivro: string;
  idAutor: string;
  idBranch: string;
  mensagem: string;
  dataCriacao: string;
};

export type CommitPai = {
  idPaternidade: string;
  idCommitFilho: string;
  idCommitPai: string;
  ordemPai: number;
};

export type CommitDetalhe = {
  commit: CommitResumo;
  pais: CommitPai[];
  alteracoes: ConteudoCapitulo[];
};

export function criarCommit(
  api: ClienteApi,
  idBranch: string,
  dados: CriarCommitInput,
): Promise<CommitDetalhe> {
  return api.requisitar<CommitDetalhe>(`/api/branches/${encodeURIComponent(idBranch)}/commits`, {
    method: 'POST',
    body: dados,
  });
}

export function listarCommitsDoLivro(
  api: ClienteApi,
  idLivro: string,
  signal?: AbortSignal,
): Promise<CommitResumo[]> {
  return api.requisitar<CommitResumo[]>(`/api/books/${encodeURIComponent(idLivro)}/commits`, { signal });
}

export function listarCommitsDaBranch(
  api: ClienteApi,
  idBranch: string,
  signal?: AbortSignal,
): Promise<CommitResumo[]> {
  return api.requisitar<CommitResumo[]>(`/api/branches/${encodeURIComponent(idBranch)}/commits`, { signal });
}

export function buscarCommitDetalhe(
  api: ClienteApi,
  idCommit: string,
  signal?: AbortSignal,
): Promise<CommitDetalhe> {
  return api.requisitar<CommitDetalhe>(`/api/commits/${encodeURIComponent(idCommit)}`, { signal });
}

export function consultarVersaoDoCommit(
  api: ClienteApi,
  idCommit: string,
  signal?: AbortSignal,
): Promise<VersaoLivro> {
  return api.requisitar<VersaoLivro>(`/api/commits/${encodeURIComponent(idCommit)}/content`, { signal });
}
