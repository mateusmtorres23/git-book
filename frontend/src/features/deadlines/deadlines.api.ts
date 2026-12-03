import type { ClienteApi } from '../../shared/api/http';

export type StatusTask = 'PENDENTE' | 'EM_ANDAMENTO' | 'CONCLUIDA';

export type Deadline = {
  idDeadline: string;
  idUsuario: string;
  idLivro: string;
  titulo: string;
  descricao: string | null;
  status: StatusTask;
  dataLimite: string;
  dataCriacao: string;
  atrasada: boolean;
};

export type CriarDeadlineInput = {
  idUsuario: string;
  idLivro: string;
  titulo: string;
  descricao: string | null;
  dataLimite: string;
};

export type AtualizarDeadlineInput = {
  idUsuario: string;
  titulo: string;
  descricao: string | null;
  dataLimite: string;
};

export function listarDeadlinesPorLivro(
  api: ClienteApi,
  idLivro: string,
  signal?: AbortSignal,
): Promise<Deadline[]> {
  return api.requisitar<Deadline[]>(`/api/deadlines?idLivro=${encodeURIComponent(idLivro)}`, { signal });
}

export function criarDeadline(api: ClienteApi, dados: CriarDeadlineInput): Promise<Deadline> {
  return api.requisitar<Deadline>('/api/deadlines', {
    method: 'POST',
    body: dados,
  });
}

export function atualizarDeadline(
  api: ClienteApi,
  idDeadline: string,
  dados: AtualizarDeadlineInput,
): Promise<Deadline> {
  return api.requisitar<Deadline>(`/api/deadlines/${encodeURIComponent(idDeadline)}`, {
    method: 'PUT',
    body: dados,
  });
}

export function atualizarStatusDeadline(
  api: ClienteApi,
  idDeadline: string,
  status: StatusTask,
): Promise<Deadline> {
  return api.requisitar<Deadline>(`/api/deadlines/${encodeURIComponent(idDeadline)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function removerDeadline(api: ClienteApi, idDeadline: string): Promise<void> {
  return api.requisitar<void>(`/api/deadlines/${encodeURIComponent(idDeadline)}`, {
    method: 'DELETE',
  });
}
