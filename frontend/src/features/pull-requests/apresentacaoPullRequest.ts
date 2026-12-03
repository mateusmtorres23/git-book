import type { AlteracaoCapitulo, PullRequest } from './pullRequests.api';
import type { PapelObra } from '../obras/obras.api';

export const rotulosSituacao: Record<PullRequest['status'], string> = {
  ABERTA: 'Aberta', REJEITADA: 'Rejeitada', MERGEADA: 'Integrada',
};

export function podeDecidirPullRequest(papel: PapelObra, status: PullRequest['status']) {
  return status === 'ABERTA' && (papel === 'GESTOR' || papel === 'REVISOR');
}

const formatadorData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function formatarDataAbertura(data: string) {
  const instante = new Date(data);
  return Number.isNaN(instante.getTime()) ? data : formatadorData.format(instante);
}

export function tipoDaAlteracao({ antes, depois }: Pick<AlteracaoCapitulo, 'antes' | 'depois'>) {
  if (!antes) return 'Adicionado';
  if (!depois) return 'Removido';
  return 'Editado';
}
