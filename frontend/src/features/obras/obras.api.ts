import type { ApiAutenticada } from '../../api/apiAutenticada';

export type Obra = {
  idLivro: string;
  idDono: string;
  versao?: string;
} & DadosObra;

export type DadosObra = { nomeLivro: string; descricao: string | null };
export type CargoColaborador = 'ESCRITOR' | 'REVISOR';
export type Colaboracao = {
  idColaboracao: string;
  idUsuario: string;
  idLivro: string;
  cargo: CargoColaborador | 'GESTOR';
};
export type PapelObra = Colaboracao['cargo'] | 'COLABORADOR';
export type AreaObra = { obra: Obra; papel: PapelObra };

export function listarObras(api: ApiAutenticada, signal: AbortSignal) {
  return api<Obra[]>('/api/books', { signal });
}

export function listarColaboracoesDaObra(api: ApiAutenticada, idLivro: string, signal: AbortSignal) {
  return api<Colaboracao[]>(`/api/colaboracoes?idLivro=${encodeURIComponent(idLivro)}`, { signal });
}

function salvarObra(api: ApiAutenticada, caminho: string, method: 'POST' | 'PUT',
  dados: DadosObra, signal: AbortSignal) {
  return api<Obra>(caminho, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados), signal,
  });
}

export function criarObra(api: ApiAutenticada, dados: DadosObra, signal: AbortSignal) {
  return salvarObra(api, '/api/books', 'POST', dados, signal);
}

export function atualizarObra(api: ApiAutenticada, idLivro: string, dados: DadosObra, signal: AbortSignal) {
  return salvarObra(api, `/api/books/${encodeURIComponent(idLivro)}`, 'PUT', dados, signal);
}

export async function carregarAreaDaObra(
  api: ApiAutenticada, idLivro: string, idUsuario: string, signal: AbortSignal,
): Promise<AreaObra | null> {
  const id = encodeURIComponent(idLivro);
  const obra = await api<Obra>(`/api/books/${id}`, { signal });
  if (obra.idDono === idUsuario) return { obra, papel: 'GESTOR' };

  const vinculos = await listarColaboracoesDaObra(api, idLivro, signal);
  const papel = vinculos.find((vinculo) => vinculo.idUsuario === idUsuario)?.cargo;
  return papel ? { obra, papel: papel === 'GESTOR' ? 'COLABORADOR' : papel } : null;
}
