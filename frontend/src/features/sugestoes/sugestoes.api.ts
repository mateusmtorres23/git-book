import type { ApiAutenticada } from '../../api/apiAutenticada';

export type TrechoSelecionado = { posicaoInicial: number; posicaoFim: number; trechoOriginal: string };
export type DadosSugestao = TrechoSelecionado & {
  idCapitulo: string;
  categoria: string;
  trechoSugerido: string;
  justificativa: string;
};
export type Sugestao = DadosSugestao & {
  idSugestao: string;
  idUsuario: string;
  status: 'PENDENTE' | 'RETIRADA';
  idUsuarioRetirada: string | null;
};
export type CapituloProposto = { idCapitulo: string; titulo: string; ordem: number; conteudo: string };
type VersaoProposta = { idCommit: string; capitulos: CapituloProposto[] };

function caminhoDaProposta(idPullRequest: string) {
  return `/api/pull-requests/${encodeURIComponent(idPullRequest)}`;
}

export function lerVersaoProposta(api: ApiAutenticada, idPullRequest: string, signal: AbortSignal) {
  return api<VersaoProposta>(`${caminhoDaProposta(idPullRequest)}/content`, { signal });
}

export function listarSugestoes(api: ApiAutenticada, idPullRequest: string, signal: AbortSignal) {
  return api<Sugestao[]>(`${caminhoDaProposta(idPullRequest)}/suggestions`, { signal });
}

export function criarSugestao(api: ApiAutenticada, idPullRequest: string, dados: DadosSugestao, signal: AbortSignal) {
  return api<Sugestao>(`${caminhoDaProposta(idPullRequest)}/suggestions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados), signal,
  });
}

export function retirarSugestao(api: ApiAutenticada, idSugestao: string, signal: AbortSignal) {
  return api<Sugestao>(`/api/suggestions/${encodeURIComponent(idSugestao)}/withdraw`, { method: 'PATCH', signal });
}
