import type { AlteracaoCapitulo, PullRequest } from './pullRequests.api';

export const rotulosSituacao: Record<PullRequest['status'], string> = {
  ABERTA: 'Aberta', REJEITADA: 'Rejeitada', MERGEADA: 'Integrada',
};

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
