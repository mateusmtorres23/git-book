import type { ApiAutenticada } from '../../api/apiAutenticada';
import type { CargoColaborador, Colaboracao } from '../obras/obras.api';

const caminho = '/api/colaboracoes';

function gravar(api: ApiAutenticada, rota: string, method: 'POST' | 'PATCH',
  dados: { cargo: CargoColaborador; idLivro?: string; email?: string }, signal: AbortSignal) {
  return api<Colaboracao>(rota, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados), signal,
  });
}

export function adicionarColaborador(api: ApiAutenticada, idLivro: string, email: string,
  cargo: CargoColaborador, signal: AbortSignal) {
  return gravar(api, caminho, 'POST', { idLivro, email, cargo }, signal);
}

export function alterarCargo(api: ApiAutenticada, idColaboracao: string, cargo: CargoColaborador, signal: AbortSignal) {
  return gravar(api, `${caminho}/${encodeURIComponent(idColaboracao)}`, 'PATCH', { cargo }, signal);
}

export function removerColaborador(api: ApiAutenticada, idColaboracao: string, signal: AbortSignal) {
  return api<null>(`${caminho}/${encodeURIComponent(idColaboracao)}`, { method: 'DELETE', signal });
}
