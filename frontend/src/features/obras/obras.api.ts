import type { ApiAutenticada } from '../../api/apiAutenticada';

export type Obra = {
  idLivro: string;
  nomeLivro: string;
  descricao: string | null;
};

export function listarObras(api: ApiAutenticada, signal: AbortSignal) {
  return api<Obra[]>('/api/books', { signal });
}
