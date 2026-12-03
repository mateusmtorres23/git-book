import type { ClienteApi } from '../../shared/api/http';

export type CargoColab = 'GESTOR' | 'ESCRITOR' | 'REVISOR';

export type Usuario = {
  idUsuario: string;
  nomeUsuario: string;
  email: string;
  dataCriacao: string;
};

export type Livro = {
  idLivro: string;
  nomeLivro: string;
  descricao: string | null;
  versao: string;
  idDono: string;
  dataCriacao: string;
};

export type ParticipanteLivro = {
  idUsuario: string;
  nomeUsuario: string;
  email: string;
  papel: CargoColab;
};

export function buscarUsuarioAtual(api: ClienteApi, signal?: AbortSignal): Promise<Usuario> {
  return api.requisitar<Usuario>('/api/users/me', { signal });
}

export function listarLivros(api: ClienteApi, signal?: AbortSignal): Promise<Livro[]> {
  return api.requisitar<Livro[]>('/api/books', { signal });
}

export function buscarLivro(api: ClienteApi, idLivro: string, signal?: AbortSignal): Promise<Livro> {
  return api.requisitar<Livro>(`/api/books/${encodeURIComponent(idLivro)}`, { signal });
}

export function listarParticipantesLivro(
  api: ClienteApi,
  idLivro: string,
  signal?: AbortSignal,
): Promise<ParticipanteLivro[]> {
  return api.requisitar<ParticipanteLivro[]>(`/api/books/${encodeURIComponent(idLivro)}/participants`, { signal });
}
