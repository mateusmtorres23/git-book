import type { Colaboracao, PapelObra } from '../obras/obras.api';
import type { PullRequest } from '../pull-requests/pullRequests.api';
import type { Sugestao, TrechoSelecionado } from './sugestoes.api';

function indiceOriginal(conteudo: string, indice: number) {
  let original = 0;
  for (let visivel = 0; visivel < indice && original < conteudo.length; visivel++) {
    // O textarea exibe uma quebra LF para cada par CRLF do conteúdo salvo.
    original += conteudo.startsWith('\r\n', original) ? 2 : 1;
  }
  return original;
}

export function trechoDaSelecao(conteudo: string, inicio: number, fim: number): TrechoSelecionado | null {
  const posicaoInicial = indiceOriginal(conteudo, inicio);
  const posicaoFim = indiceOriginal(conteudo, fim);
  const trechoOriginal = conteudo.slice(posicaoInicial, posicaoFim);
  return trechoOriginal.trim() ? { posicaoInicial, posicaoFim, trechoOriginal } : null;
}

export function podeRetirarSugestao(sugestao: Pick<Sugestao, 'idUsuario' | 'status'>, status: PullRequest['status'],
  papel: PapelObra, idUsuario: string, equipe: Pick<Colaboracao, 'idUsuario' | 'cargo'>[] | null) {
  if (status !== 'ABERTA' || sugestao.status !== 'PENDENTE') return false;
  if (papel === 'REVISOR') return sugestao.idUsuario === idUsuario;
  return papel === 'GESTOR' && (sugestao.idUsuario === idUsuario || (equipe !== null
    && !equipe.some((vinculo) => vinculo.idUsuario === sugestao.idUsuario && vinculo.cargo === 'REVISOR')));
}
